'use strict';
/* =====================================================================
   UVOZ PODATAKA (jednom, pri prelasku na vlastiti server)
   Prima JSON fajl koji napravi dugme "Izvezi sve podatke" u adminu na
   starom serveru: proizvodi, narudžbe, postavke, email šabloni, te fakture,
   kupci, dobavljači, cjenovnik, ulazne fakture, narudžbe radnji i recepture.
   - Proizvodi: ažurira postojeće (isti naziv + gramaža) ili dodaje nove.
   - Narudžbe: dodaje samo one kojih još nema (po starom broju).
   - Fakture i ostalo iz Faktura/Proizvodnje: zamjenjuje sve (zadržava brojeve).
   ===================================================================== */
const crypto = require('node:crypto');
const { query, tx } = require('./db');

async function migrateUvoz() {
  await query(`alter table orders add column if not exists legacy_id text;
    create unique index if not exists orders_legacy on orders(legacy_id);`);
}

function registerUvoz(route, h) {
  const { readBody, bad, getSettings } = h;
  const s = (v, max = 2000) => (v === null || v === undefined ? '' : String(v)).slice(0, max);
  const n = v => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
  const d = v => (v ? String(v).slice(0, 10) : null);
  const plain = t => s(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'dj').trim();
  const gramsFromName = name => { const m = /(\d+(?:[.,]\d+)?)\s*(kg|g)\b/i.exec(name || ''); if (!m) return null; const x = Number(m[1].replace(',', '.')); return m[2].toLowerCase() === 'kg' ? Math.round(x * 1000) : Math.round(x); };

  route('POST', '/api/admin/import', async req => {
    const buf = await readBody(req, 80 * 1024 * 1024);
    let data;
    try { data = JSON.parse(buf.toString('utf8')); } catch { throw bad('Fajl nije ispravan JSON izvoz.'); }
    if (!data || data.format !== 'butteria-izvoz') throw bad('Ovo nije Butteria izvoz.');
    const out = { products: 0, productsNew: 0, orders: 0, ordersSkipped: 0, templates: 0, fin: {} };

    /* ---------- proizvodi ---------- */
    const products = Array.isArray(data.products) ? data.products : [];
    // Gramaža: iz podatka, iz naziva, ili po cijeni (jeftiniji istog naziva = 200 g, skuplji = 650 g).
    const groups = {};
    for (const p of products) (groups[plain(p.name)] = groups[plain(p.name)] || []).push(p);
    for (const g of Object.values(groups)) {
      g.sort((a, b) => n(a.price) - n(b.price));
      g.forEach((p, i) => { p._grams = Number(p.weightGrams) > 0 ? Number(p.weightGrams) : (gramsFromName(p.name) || (g.length > 1 && i === g.length - 1 ? 650 : 200)); });
    }
    const productGrams = {};
    for (const p of products) {
      const name = s(p.name, 200).trim();
      if (!name) continue;
      productGrams[s(p.id)] = p._grams;
      let image = p.imageUrl ? s(p.imageUrl, 1000) : null;
      const m = image && /\/img\/[^?#]+/.exec(image);
      if (m) image = m[0];
      if (p.imageData && p.imageType && /^image\/(jpeg|png|webp|gif)$/.test(p.imageType)) {
        const id = crypto.randomUUID();
        await query('insert into images (id, content_type, data) values ($1,$2,$3)', [id, p.imageType, Buffer.from(String(p.imageData), 'base64')]);
        image = '/api/images/' + id;
      }
      const cur = await query('select id from products where lower(name) = lower($1) and weight_grams = $2 limit 1', [name, p._grams]);
      if (cur.rows[0]) {
        await query(`update products set price=$2, description=$3, is_active=$4, image_url=coalesce($5, image_url),
            ingredients=coalesce(nullif($6,''), ingredients), allergens=coalesce(nullif($7,''), allergens) where id=$1`,
          [cur.rows[0].id, n(p.price), s(p.description), p.isActive !== false, image, s(p.ingredients), s(p.allergens)]);
      } else {
        await query(`insert into products (id, name, description, price, image_url, is_active, weight_grams, ingredients, allergens) values ($1,$2,$3,$4,$5,$6,$7,nullif($8,''),nullif($9,''))`,
          [crypto.randomUUID(), name, s(p.description), n(p.price), image, p.isActive !== false, p._grams, s(p.ingredients), s(p.allergens)]);
        out.productsNew++;
      }
      out.products++;
    }

    /* ---------- postavke shopa ---------- */
    if (data.settings && typeof data.settings === 'object') {
      const cur = await getSettings();
      const keep = ['shopName', 'shopEmail', 'currency', 'shippingPrice', 'shippingPriceHeavy', 'heavyFromKg', 'freeShippingFrom', 'minimumOrderAmount', 'deliveryDaysMin', 'deliveryDaysMax', 'cashOnDelivery', 'isActive'];
      const next = { ...cur };
      for (const k of keep) if (data.settings[k] !== undefined && data.settings[k] !== null) next[k] = data.settings[k];
      await query('update settings set data = $1::jsonb where id = 1', [JSON.stringify(next)]);
    }

    /* ---------- email šabloni ---------- */
    for (const t of Array.isArray(data.emailTemplates) ? data.emailTemplates : []) {
      if (!t || !/^\w{1,40}$/.test(t.templateType || '')) continue;
      await query(`insert into email_templates (template_type, subject, body_text, logo_url, primary_color) values ($1,$2,$3,$4,$5)
        on conflict (template_type) do update set subject=excluded.subject, body_text=excluded.body_text, logo_url=excluded.logo_url, primary_color=excluded.primary_color`,
        [t.templateType, s(t.subject, 300), s(t.bodyText, 20000), t.logoUrl ? s(t.logoUrl, 1000) : null, s(t.primaryColor, 20) || '#84461f']);
      out.templates++;
    }

    /* ---------- web narudžbe (stari broj čuva se u legacy_id) ---------- */
    for (const o of Array.isArray(data.orders) ? data.orders : []) {
      const legacy = s(o.id, 100);
      if (!legacy) continue;
      const exists = await query('select 1 from orders where legacy_id = $1', [legacy]);
      if (exists.rows[0]) { out.ordersSkipped++; continue; }
      const items = Array.isArray(o.items) ? o.items : [];
      const pickup = /LIČNO PREUZIMANJE|LICNO PREUZIMANJE/i.test(s(o.address) + ' ' + s(o.note)) || o.deliveryMethod === 'pickup';
      const subtotal = o.subtotal !== undefined ? n(o.subtotal) : items.reduce((a, i) => a + n(i.unitPrice) * n(i.quantity), 0);
      await tx(async c => {
        const r = await c.query(`insert into orders (customer_name, customer_phone, customer_email, delivery_method, address, city, postal_code, note, weight_grams,
            subtotal, shipping_price, total, status, estimated_delivery_date, tracking_number, created_at, legacy_id)
          values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) returning id`,
          [s(o.customerName, 200) || '-', s(o.customerPhone, 60) || '-', s(o.customerEmail, 254) || null, pickup ? 'pickup' : 'post', s(o.address), s(o.city, 100), s(o.postalCode, 20),
            s(o.note, 4000), n(o.weightGrams), subtotal, n(o.shippingPrice), o.total !== undefined ? n(o.total) : subtotal + n(o.shippingPrice),
            s(o.status, 30) || 'New', d(o.estimatedDeliveryDate), s(o.trackingNumber, 100) || null, o.createdAtUtc ? new Date(o.createdAtUtc) : new Date(), legacy]);
        for (const i of items) {
          const q = Math.max(1, Math.round(n(i.quantity)));
          await c.query('insert into order_items (order_id, product_id, product_name, weight_grams, quantity, unit_price) values ($1, null, $2, $3, $4, $5)',
            [r.rows[0].id, s(i.productName, 200) || '-', Number(i.weightGrams) > 0 ? Number(i.weightGrams) : (productGrams[s(i.productId)] || gramsFromName(i.productName) || null), q, n(i.unitPrice)]);
        }
      });
      out.orders++;
    }

    /* ---------- fakture, kupci, dobavljači, cjenovnik, ulazne, radnje, recepture ---------- */
    const f = data.fin;
    if (f && typeof f === 'object' && !f.error) {
      await tx(async c => {
        // Stare fakture iz Excela (legacy) ostaju; zamjenjuju se samo nove fakture i ostali podaci.
        await c.query(`delete from invoice_items where invoice_id in (select id from invoices where not legacy); delete from invoices where not legacy;
          update invoices set customer_id = null where legacy;
          delete from purchases; delete from store_orders; delete from recipes; delete from price_list; delete from customers; delete from suppliers;`);
        for (const r of f.customers || []) await c.query(`insert into customers (id, name, store_name, address, city, id_number, phone, email, delivery_method, payment_method, payment_days, discounts, note, is_active)
          values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14)`, [r.id, s(r.name, 200), s(r.storeName, 120), s(r.address, 200), s(r.city, 100), s(r.idNumber, 30), s(r.phone, 60), s(r.email, 254),
          s(r.deliveryMethod, 60), s(r.paymentMethod, 60), Math.round(n(r.paymentDays)), JSON.stringify(r.discounts || {}), s(r.note), r.isActive !== false]);
        for (const r of f.suppliers || []) await c.query(`insert into suppliers (id, name, address, city, id_number, phone, email, bank_account, category, note, is_active) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [r.id, s(r.name, 200), s(r.address, 200), s(r.city, 100), s(r.idNumber, 30), s(r.phone, 60), s(r.email, 254), s(r.bankAccount, 60), s(r.category, 60), s(r.note), r.isActive !== false]);
        for (const r of f.prices || []) await c.query('insert into price_list (id, name, code, unit, price, sort, is_active) values ($1,$2,$3,$4,$5,$6,$7)',
          [r.id, s(r.name, 150), s(r.code, 40), s(r.unit, 10) || 'kom', n(r.price), Math.round(n(r.sort)), r.isActive !== false]);
        for (const r of f.invoices || []) {
          // Bez starog id-a: stare fakture iz Excela već zauzimaju neke brojeve redova.
          const ins = await c.query(`insert into invoices (seq, number, customer_id, buyer_name, buyer_address, buyer_id_number, buyer_phone, issue_date, delivery_date, ship_method, ship_date,
              payment_method, payment_days, due_date, delivery_terms, place, issued_by, note, status, paid_date, total)
            values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21) returning id`,
            [r.seq, s(r.number, 40), r.customerId || null, s(r.buyerName, 200), s(r.buyerAddress, 300), s(r.buyerIdNumber, 30), s(r.buyerPhone, 60), d(r.issueDate), d(r.deliveryDate),
              s(r.shipMethod, 60), d(r.shipDate), s(r.paymentMethod, 60), r.paymentDays ?? null, d(r.dueDate), s(r.deliveryTerms, 200), s(r.place, 100), s(r.issuedBy, 100), s(r.note),
              ['unpaid', 'paid', 'cancelled'].includes(r.status) ? r.status : 'unpaid', d(r.paidDate), n(r.total)]);
          let pos = 0;
          for (const i of r.items || []) await c.query(`insert into invoice_items (invoice_id, pos, price_item_id, code, barcode, name, unit, quantity, price, discount1, discount2, net)
            values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`, [ins.rows[0].id, ++pos, i.priceItemId || null, s(i.code, 40), s(i.barcode, 40), s(i.name, 200), s(i.unit, 10) || 'kom',
            n(i.quantity), n(i.price), n(i.discount1), n(i.discount2), n(i.net)]);
        }
        for (const r of f.purchases || []) {
          let fileId = null;
          if (r.fileData && r.fileType) {
            fileId = crypto.randomUUID();
            await c.query('insert into images (id, content_type, data) values ($1,$2,$3)', [fileId, s(r.fileType, 100), Buffer.from(String(r.fileData), 'base64')]);
          }
          await c.query(`insert into purchases (id, supplier_id, supplier_name, number, issue_date, due_date, amount, category, description, payment_method, status, paid_date, file_id, file_name)
            values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`, [r.id, r.supplierId || null, s(r.supplierName, 200), s(r.number, 60), d(r.issueDate), d(r.dueDate), n(r.amount),
            s(r.category, 60) || 'Ostalo', s(r.description), s(r.paymentMethod, 60), r.status === 'paid' ? 'paid' : 'unpaid', d(r.paidDate), fileId, fileId ? s(r.fileName, 200) : null]);
        }
        for (const r of f.storeOrders || []) await c.query(`insert into store_orders (id, customer_id, customer_name, due_date, note, items, status, done_at) values ($1,$2,$3,$4,$5,$6::jsonb,$7,$8)`,
          [r.id, r.customerId || null, s(r.customerName, 200), d(r.dueDate), s(r.note), JSON.stringify(r.items || []), r.status === 'done' ? 'done' : 'open', r.doneAt ? new Date(String(r.doneAt).replace(' ', 'T') + (String(r.doneAt).includes('Z') ? '' : 'Z')) : null]);
        for (const r of f.recipes || []) await c.query('insert into recipes (id, name, keys, parts, note) values ($1,$2,$3,$4::jsonb,$5)',
          [r.id, s(r.name, 120), s(r.keys, 200), JSON.stringify(r.parts || []), s(r.note)]);
        await c.query(`update invoices i set customer_id = c.id from customers c where i.legacy and i.customer_id is null and lower(regexp_replace(i.buyer_name, '\\W', '', 'g')) = lower(regexp_replace(c.name, '\\W', '', 'g'))`);
        for (const t of ['customers', 'suppliers', 'price_list', 'invoices', 'invoice_items', 'purchases', 'store_orders', 'recipes']) {
          await c.query(`select setval(pg_get_serial_sequence('${t}', 'id'), coalesce((select max(id) from ${t}), 1), (select max(id) from ${t}) is not null)`);
        }
        if (f.settings && typeof f.settings === 'object') {
          const inv = { ...f.settings }; delete inv.categories;
          await c.query(`update settings set data = jsonb_set(data, '{invoice}', $1::jsonb) where id = 1`, [JSON.stringify(inv)]);
        }
      });
      out.fin = { customers: (f.customers || []).length, suppliers: (f.suppliers || []).length, prices: (f.prices || []).length, invoices: (f.invoices || []).length,
        purchases: (f.purchases || []).length, storeOrders: (f.storeOrders || []).length, recipes: (f.recipes || []).length };
    }
    return out;
  }, true);

  /* Stare fakture iz Excela: samo se dodaju (ponovni uvoz ih ne duplira), ništa se ne briše. */
  route('POST', '/api/admin/import-history', async req => {
    const buf = await readBody(req, 20 * 1024 * 1024);
    let data;
    try { data = JSON.parse(buf.toString('utf8')); } catch { throw bad('Fajl nije ispravan JSON.'); }
    if (!data || data.format !== 'butteria-stare-fakture' || !Array.isArray(data.invoices)) throw bad('Ovo nije fajl sa starim fakturama.');
    let added = 0, skipped = 0;
    for (const r of data.invoices) {
      const key = s(r.legacyKey, 300);
      if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(r.issueDate || '')) { skipped++; continue; }
      const ex = await query('select 1 from invoices where legacy_key = $1', [key]);
      if (ex.rows[0]) { skipped++; continue; }
      await tx(async c => {
        const cust = await c.query(`select id from customers where lower(regexp_replace(name, '\\W', '', 'g')) = lower(regexp_replace($1, '\\W', '', 'g')) limit 1`, [s(r.buyerName, 200)]);
        const ins = await c.query(`insert into invoices (seq, number, customer_id, buyer_name, buyer_address, buyer_id_number, buyer_phone, issue_date, delivery_date, ship_method,
            payment_method, payment_days, due_date, issued_by, note, status, paid_date, total, legacy, legacy_key)
          values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,true,$19) returning id`,
          [Math.round(n(r.seq)), s(r.number, 40), cust.rows[0] ? cust.rows[0].id : null, s(r.buyerName, 200) || '-', s(r.buyerAddress, 300), s(r.buyerIdNumber, 30), s(r.buyerPhone, 60),
            r.issueDate, d(r.deliveryDate), s(r.shipMethod, 60), s(r.paymentMethod, 60), r.paymentDays ?? null, d(r.dueDate), s(r.issuedBy, 100), s(r.note),
            r.status === 'unpaid' ? 'unpaid' : 'paid', r.status === 'unpaid' ? null : (d(r.dueDate) || r.issueDate), n(r.total), key]);
        let pos = 0;
        for (const i of r.items || []) await c.query(`insert into invoice_items (invoice_id, pos, name, unit, quantity, price, discount1, discount2, net) values ($1,$2,$3,'kom',$4,$5,$6,$7,$8)`,
          [ins.rows[0].id, ++pos, s(i.name, 200) || '-', n(i.quantity), n(i.price), n(i.discount1), n(i.discount2), n(i.net)]);
      });
      added++;
    }
    return { added, skipped };
  }, true);
}

module.exports = { migrateUvoz, registerUvoz };
