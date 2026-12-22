'use strict';
/* =====================================================================
   BUTTERIA SERVER
   Jedan servis: poslužuje stranicu (Angular build) i API.
   Varijable okruženja (Render → Environment):
     DATABASE_URL     – Postgres (Render ga upiše sam)
     JWT_SECRET       – tajni ključ za prijavu (Render ga napravi sam)
     ADMIN_EMAIL      – email za prijavu u admin
     ADMIN_PASSWORD   – lozinka za admin (upisuje vlasnik, nikad u kod!)
     BREVO_API_KEY, EMAIL_FROM, EMAIL_FROM_NAME – slanje emailova (nije obavezno)
   ===================================================================== */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { query, tx } = require('./db');
const { migrate } = require('./schema');
const email = require('./email');
const { rejectReason } = require('./filter');
const { migrateFin, registerFin } = require('./fin');
const { migrateProd, registerProd } = require('./proizvodnja');
const { migrateUvoz, registerUvoz } = require('./uvoz');

const PORT = Number(process.env.PORT || 10000);
const WEB_ROOT = path.resolve(process.env.WEB_ROOT || path.join(__dirname, '..', 'dist', 'butteria-web', 'browser'));
const SECRET = process.env.JWT_SECRET || '';
const STATUSES = ['New', 'Shipped', 'Completed', 'Cancelled'];
const SHOP_SLUG = 'butteria';

/* ---------- pomoćne ---------- */
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const bad = m => new HttpError(400, m);
const num = v => (v === null || v === undefined ? null : Number(v));
const iso = v => (v ? new Date(v).toISOString() : null);
const day = v => (v ? String(v).slice(0, 10) : null);
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isUuid = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s || '');
const todaySarajevo = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' });
const addDays = (ymd, n) => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

function send(res, status, body, headers = {}) {
  const data = body === undefined ? '' : JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  res.end(data);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > limit) { reject(new HttpError(413, 'Prevelik zahtjev.')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
async function json(req) {
  const buf = await readBody(req, 200 * 1024);
  if (!buf.length) return {};
  try { const v = JSON.parse(buf.toString('utf8')); if (v && typeof v === 'object') return v; } catch { /* ispod */ }
  throw bad('Neispravan JSON.');
}
/** Jedan fajl iz multipart/form-data (polje "file"). */
async function uploadedFile(req) {
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(req.headers['content-type'] || '');
  if (!m) throw bad('Očekivan je fajl.');
  const boundary = Buffer.from('--' + (m[1] || m[2]));
  const buf = await readBody(req, 6 * 1024 * 1024);
  let pos = buf.indexOf(boundary);
  while (pos !== -1) {
    const next = buf.indexOf(boundary, pos + boundary.length);
    if (next === -1) break;
    const part = buf.subarray(pos + boundary.length + 2, next - 2);
    const sep = part.indexOf('\r\n\r\n');
    if (sep !== -1) {
      const head = part.subarray(0, sep).toString('utf8');
      if (/name="file"/i.test(head)) {
        const type = (/content-type:\s*([^\r\n;]+)/i.exec(head) || [])[1] || '';
        return { type: type.trim().toLowerCase(), data: part.subarray(sep + 4) };
      }
    }
    pos = next;
  }
  throw bad('Fajl nije pronađen.');
}

/* ---------- ograničenje broja pokušaja (zaštita od zloupotrebe) ---------- */
const hits = new Map();
/* IP posjetioca: Render dodaje stvarnu adresu NA KRAJ x-forwarded-for, pa uzimamo zadnju (prvu može izmisliti bilo ko). */
function clientIp(req) {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map(x => x.trim()).filter(Boolean);
  return xff.length ? xff[xff.length - 1] : String(req.socket.remoteAddress || '');
}
function limit(req, key, max, windowMs) {
  const ip = clientIp(req);
  const k = key + ':' + ip, now = Date.now();
  const list = (hits.get(k) || []).filter(t => now - t < windowMs);
  if (list.length >= max) throw new HttpError(429, 'Previše pokušaja. Pokušajte ponovo za nekoliko minuta.');
  list.push(now); hits.set(k, list);
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some(t => now - t < 3600e3)) hits.delete(k); }, 600e3).unref();

/* Opća zaštita od zasipanja zahtjevima (npr. bot koji stalno osvježava stranicu):
   po jednoj IP adresi najviše 300 zahtjeva u minuti za cijelu stranicu i 120 za /api.
   Običan posjetilac napravi par desetina zahtjeva pri otvaranju stranice. */
const flood = new Map();
function tooMany(req, isApi) {
  const ip = clientIp(req), minute = Math.floor(Date.now() / 60e3);
  let e = flood.get(ip);
  if (!e || e.m !== minute) { e = { m: minute, all: 0, api: 0 }; flood.set(ip, e); }
  e.all++; if (isApi) e.api++;
  return e.all > 300 || (isApi && e.api > 120);
}
setInterval(() => { const m = Math.floor(Date.now() / 60e3); for (const [k, v] of flood) if (v.m < m) flood.delete(k); }, 60e3).unref();

/* ---------- prijava (admin) ---------- */
const b64u = b => Buffer.from(b).toString('base64url');
const sign = data => crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
const sameText = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y); };
function makeToken(emailAddr) {
  const payload = b64u(JSON.stringify({ sub: emailAddr, role: 'admin', exp: Date.now() + 12 * 3600e3 }));
  return payload + '.' + sign(payload);
}
function requireAdmin(req) {
  const t = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '');
  if (!t || !SECRET) throw new HttpError(401, 'Prijavite se ponovo.');
  const [payload, sig] = t[1].split('.');
  if (!payload || !sig || !sameText(sig, sign(payload))) throw new HttpError(401, 'Prijavite se ponovo.');
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  if (data.role !== 'admin' || data.exp < Date.now()) throw new HttpError(401, 'Sesija je istekla. Prijavite se ponovo.');
  return data;
}

/* ---------- podaci ---------- */
const productOut = r => ({
  id: r.id, name: r.name, description: r.description || '', price: num(r.price), imageUrl: r.image_url, isActive: r.is_active,
  weightGrams: r.weight_grams, ingredients: r.ingredients, allergens: r.allergens
});
async function getSettings() { const { rows } = await query('select data from settings where id = 1'); return typeof rows[0].data === 'string' ? JSON.parse(rows[0].data) : rows[0].data; }
const publicSettings = s => ({
  shopName: s.shopName, currency: s.currency, shippingPrice: s.shippingPrice, shippingPriceHeavy: s.shippingPriceHeavy, heavyFromKg: s.heavyFromKg,
  freeShippingFrom: s.freeShippingFrom, minimumOrderAmount: s.minimumOrderAmount, deliveryDaysMin: s.deliveryDaysMin, deliveryDaysMax: s.deliveryDaysMax,
  cashOnDelivery: s.cashOnDelivery, isActive: s.isActive
});
const ORDER_COLS = `id::text as id, customer_name, customer_phone, customer_email, delivery_method, address, city, postal_code, note, weight_grams,
  subtotal, shipping_price, total, status, estimated_delivery_date::text as estimated_delivery_date, tracking_number, created_at`;
function orderOut(r, items) {
  return {
    id: String(r.id), customerName: r.customer_name, customerPhone: r.customer_phone, customerEmail: r.customer_email || '',
    deliveryMethod: r.delivery_method, address: r.address, city: r.city, postalCode: r.postal_code, note: r.note,
    weightGrams: r.weight_grams, subtotal: num(r.subtotal), shippingPrice: num(r.shipping_price), total: num(r.total), status: r.status,
    createdAtUtc: iso(r.created_at), estimatedDeliveryDate: day(r.estimated_delivery_date), trackingNumber: r.tracking_number || '',
    items: (items || []).map(i => ({ productId: i.product_id, productName: i.product_name, weightGrams: i.weight_grams, quantity: i.quantity, unitPrice: num(i.unit_price) }))
  };
}
async function loadOrders(where = '', params = []) {
  const { rows } = await query(`select ${ORDER_COLS} from orders ${where} order by created_at desc, id desc`, params);
  if (!rows.length) return [];
  const ids = rows.map(r => String(r.id));
  const { rows: items } = await query(`select order_id::text as order_id, product_id, product_name, weight_grams, quantity, unit_price from order_items where order_id::text = any(string_to_array($1, ',')) order by id`, [ids.join(',')]);
  const by = {}; for (const i of items) (by[i.order_id] = by[i.order_id] || []).push(i);
  return rows.map(r => orderOut(r, by[String(r.id)]));
}

/** Dostava: lično 0 KM; brza pošta po težini (mala tegla 350 g, velika 1000 g, ambalaža 350 g). */
function shippingFor(method, weightGrams, s) {
  if (method === 'pickup') return 0;
  return weightGrams <= Number(s.heavyFromKg ?? 10) * 1000 ? Number(s.shippingPrice ?? 10) : Number(s.shippingPriceHeavy ?? 15);
}
const jarWeight = g => (Number(g || 200) > 400 ? 1000 : 350);

async function createOrder(req) {
  limit(req, 'order', 8, 10 * 60e3);
  const b = await json(req);
  const s = await getSettings();
  if (!s.isActive) throw bad('Naručivanje trenutno nije aktivno.');
  const legacyPickup = /^LIČNO PREUZIMANJE/i.test(String(b.address || ''));
  const method = b.deliveryMethod === 'pickup' || legacyPickup ? 'pickup' : 'post';
  const o = {
    name: str(b.customerName, 150), phone: str(b.customerPhone, 40).replace(/[\s\-\/.()]/g,'').replace(/^(\+|00)387/,'0'), email: str(b.customerEmail, 254).toLowerCase(),
    address: method === 'pickup' ? '' : str(b.address, 500), city: method === 'pickup' ? '' : str(b.city, 100),
    postal: method === 'pickup' ? '' : str(b.postalCode, 10), note: str(b.note, 2000)
  };
  if (o.name.length < 3) throw bad('Upišite ime i prezime.');
  if (!/^06\d{7,8}$/.test(o.phone)) throw bad('Broj telefona mora početi sa 06 i imati 9 ili 10 cifara.');
  if (o.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email)) throw bad('Email nije ispravan.');
  if (method === 'post') {
    if (o.address.length < 3) throw bad('Upišite adresu.');
    if (o.city.length < 2) throw bad('Odaberite općinu.');
    if (!/^\d{5}$/.test(o.postal)) throw bad('Poštanski broj ima 5 cifara.');
  }
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 50) throw bad('Korpa je prazna.');
  const want = new Map();
  for (const it of b.items) {
    const q = Number(it && it.quantity);
    if (!isUuid(it && it.productId) || !Number.isInteger(q) || q < 1 || q > 99) throw bad('Neispravna stavka u korpi.');
    const pid = it.productId.toLowerCase(); want.set(pid, (want.get(pid) || 0) + q);
  }
  const { rows: prods } = await query(`select * from products where is_active and id::text = any(string_to_array($1, ','))`, [[...want.keys()].join(',')]);
  if (prods.length !== want.size) throw bad('Neki proizvod iz korpe više nije dostupan. Osvježite stranicu.');
  const lines = prods.map(p => ({ p, q: want.get(p.id) }));
  const subtotal = Math.round(lines.reduce((a, l) => a + Number(l.p.price) * l.q, 0) * 100) / 100;
  if (s.minimumOrderAmount && subtotal < Number(s.minimumOrderAmount)) throw bad('Narudžba je ispod minimalnog iznosa.');
  const weight = lines.reduce((a, l) => a + jarWeight(l.p.weight_grams) * l.q, 0) + 350;
  const shipping = shippingFor(method, weight, s);
  const total = Math.round((subtotal + shipping) * 100) / 100;
  const eta = addDays(todaySarajevo(), Number(s.deliveryDaysMax || 7));

  const id = await tx(async c => {
    const { rows } = await c.query(`insert into orders (customer_name, customer_phone, customer_email, delivery_method, address, city, postal_code, note, weight_grams, subtotal, shipping_price, total, estimated_delivery_date)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id::text as id`,
      [o.name, o.phone, o.email || null, method, o.address, o.city, o.postal, o.note, weight, subtotal, shipping, total, eta]);
    for (const l of lines) {
      await c.query(`insert into order_items (order_id, product_id, product_name, weight_grams, quantity, unit_price) values ($1,$2,$3,$4,$5,$6)`,
        [Number(rows[0].id), l.p.id, l.p.name, l.p.weight_grams, l.q, Number(l.p.price)]);
    }
    return rows[0].id;
  });
  const [order] = await loadOrders('where id = $1', [Number(id)]);
  const emailSent = order.customerEmail ? await email.sendTemplate('OrderConfirmed', order, s, order.customerEmail) : false;
  email.sendTemplate('OrderAdmin', order, s, s.shopEmail || OWNER_EMAIL).catch(() => {});
  return { id: order.id, total: order.total, shippingPrice: order.shippingPrice, weightGrams: order.weightGrams, estimatedDeliveryDate: order.estimatedDeliveryDate, emailSent };
}

function productIn(b, partial) {
  const name = str(b.name, 150);
  if (!partial || b.name !== undefined) if (name.length < 2) throw bad('Upišite naziv proizvoda.');
  const price = Number(b.price);
  if (!Number.isFinite(price) || price < 0 || price > 100000) throw bad('Neispravna cijena.');
  const w = b.weightGrams === null || b.weightGrams === undefined || b.weightGrams === '' ? null : Number(b.weightGrams);
  if (w !== null && (!Number.isInteger(w) || w < 1 || w > 100000)) throw bad('Neispravna težina.');
  const img = str(b.imageUrl, 1000) || null;
  if (img && !/^(https:\/\/|\/)/.test(img)) throw bad('Link slike mora počinjati sa https:// ili /.');
  return { name, description: str(b.description, 2000), price: Math.round(price * 100) / 100, imageUrl: img, isActive: b.isActive !== false, weightGrams: w,
    ingredients: str(b.ingredients, 2000) || null, allergens: str(b.allergens, 1000) || null };
}

const REPORT_FMT = { week: `'IYYY-"W"IW'`, month: `'YYYY-MM'`, year: `'YYYY'` };

/* ---------- rute ---------- */
const routes = [];
const route = (method, pattern, handler, admin = false) => routes.push({ method, re: new RegExp('^' + pattern + '$'), handler, admin });
const PUB = '/api/public/' + SHOP_SLUG + '/shop';
/** Kad u Postavkama nije upisan email radnje, obavijesti idu ovdje. */
const OWNER_EMAIL = process.env.OWNER_EMAIL || 'butteriabih@gmail.com';

route('GET', PUB + '/products', async () => (await query('select * from products where is_active order by name, weight_grams')).rows.map(productOut));
route('GET', PUB + '/settings', async () => publicSettings(await getSettings()));
route('POST', PUB + '/orders', async req => createOrder(req));

/* Komentar kupca s naslovne ("Napiši svoj komentar"): čuva se u bazi i šalje vlasniku na email radnje.
   Na stranici se ne pojavljuje sam – vlasnik ga pregleda i doda. */
route('POST', PUB + '/reviews', async req => {
  limit(req, 'review', 5, 60 * 60e3);
  const b = await json(req);
  if (b.website) return { ok: true }; // skriveno polje: popunjavaju ga samo botovi
  const product = str(b.product, 80), text = str(b.text, 220), name = str(b.name, 60), about = str(b.about, 40) || '';
  if (!product || !text || !name) throw bad('Popunite puter, komentar i ime.');
  if (b.consent !== true) throw bad('Potrebna je saglasnost za objavu.');
  const blocked = rejectReason(text, name, about);
  await query(`insert into site_reviews (product, text, name, about, blocked) values ($1, $2, $3, $4, $5)`, [product, text, name, about, blocked]);
  if (blocked) return { ok: true }; // psovke, uvrede ili linkovi: sačuvano, ali ne ide na email (kupac ne vidi razliku)
  const s = await getSettings();
  const p = name.trim().split(/\s+/), short = p.length > 1 ? `${p[0]} ${p[p.length - 1].charAt(0).toUpperCase()}.` : p[0];
  const body = ['Novi komentar sa butteria.ba', '', `Puter: ${product}`, `Komentar: ${text}`, '', `Ime i prezime: ${name} (na stranici: ${short})`, `O sebi: ${about || '-'}`, '', 'Kupac se slaže da se komentar objavi na stranici sa skraćenim imenom.'].join('\n');
  email.send(s.shopEmail || OWNER_EMAIL, `Novi komentar: ${product} – ${short}`, body, {}).catch(() => {});
  return { ok: true };
});

const shortName = full => { const p = String(full || '').trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1].charAt(0).toUpperCase()}.` : (p[0] || ''); };
const reviewOut = r => ({ id: Number(r.id), product: r.product, text: r.text, name: r.name, shortName: shortName(r.name), about: r.about, blocked: r.blocked || null, status: r.status, createdAt: r.created_at, decidedAt: r.decided_at });
// Objavljeni komentari za kartice "Rekli su uz kašiku" (samo skraćeno ime).
route('GET', PUB + '/reviews', async () => (await query(`select * from site_reviews where status = 'published' order by decided_at desc nulls last, id desc limit 30`)).rows
  .map(r => ({ product: r.product, name: shortName(r.name), role: r.about || undefined, text: r.text })));
// Admin: pregled, objava, odbacivanje, brisanje.
route('GET', '/api/admin/reviews', async () => (await query('select * from site_reviews order by id desc limit 500')).rows.map(reviewOut), true);
route('PUT', '/api/admin/reviews/(\\d+)', async (req, [id]) => {
  const b = await json(req);
  const status = ['new', 'published', 'rejected'].includes(b.status) ? b.status : null;
  if (!status) throw bad('Nepoznat status.');
  const text = str(b.text, 220), name = str(b.name, 60), product = str(b.product, 80), about = typeof b.about === 'string' ? str(b.about, 40) : null;
  const r = await query(`update site_reviews set status = $2, decided_at = case when $2 = 'new' then null else now() end,
      text = coalesce(nullif($3, ''), text), name = coalesce(nullif($4, ''), name), product = coalesce(nullif($5, ''), product), about = coalesce($6, about)
    where id = $1 returning *`, [Number(id), status, text, name, product, about]);
  if (!r.rows[0]) throw new HttpError(404, 'Komentar nije pronađen.');
  return reviewOut(r.rows[0]);
}, true);
route('DELETE', '/api/admin/reviews/(\\d+)', async (req, [id]) => { await query('delete from site_reviews where id = $1', [Number(id)]); return null; }, true);

route('POST', '/api/auth/login', async req => {
  limit(req, 'login', 8, 15 * 60e3);
  const b = await json(req);
  const okEmail = process.env.ADMIN_EMAIL && sameText(str(b.email, 254).toLowerCase(), process.env.ADMIN_EMAIL.trim().toLowerCase());
  const okPass = process.env.ADMIN_PASSWORD && sameText(String(b.password || ''), process.env.ADMIN_PASSWORD);
  if (!SECRET || !okEmail || !okPass) throw new HttpError(401, 'Pogrešan email ili lozinka.');
  return { token: makeToken(process.env.ADMIN_EMAIL), role: 'CompanyAdmin', companyId: null, email: process.env.ADMIN_EMAIL };
});

const ADM = '/api/admin/shop';
route('GET', ADM + '/identity', async () => ({ slug: SHOP_SLUG }), true);
route('GET', ADM + '/products', async () => (await query('select * from products order by name, weight_grams')).rows.map(productOut), true);
route('POST', ADM + '/products', async req => {
  const p = productIn(await json(req));
  const { rows } = await query(`insert into products (id, name, description, price, image_url, is_active, weight_grams, ingredients, allergens) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *`,
    [crypto.randomUUID(), p.name, p.description, p.price, p.imageUrl, p.isActive, p.weightGrams, p.ingredients, p.allergens]);
  return productOut(rows[0]);
}, true);
route('PUT', ADM + '/products/([0-9a-f-]{36})', async (req, [id]) => {
  const p = productIn(await json(req));
  const { rows } = await query(`update products set name=$2, description=$3, price=$4, image_url=$5, is_active=$6, weight_grams=$7, ingredients=$8, allergens=$9 where id=$1 returning *`,
    [id, p.name, p.description, p.price, p.imageUrl, p.isActive, p.weightGrams, p.ingredients, p.allergens]);
  if (!rows[0]) throw new HttpError(404, 'Proizvod nije pronađen.');
  return productOut(rows[0]);
}, true);
route('DELETE', ADM + '/products/([0-9a-f-]{36})', async (req, [id]) => { await query('update products set is_active = false where id = $1', [id]); return null; }, true);
route('POST', ADM + '/products/([0-9a-f-]{36})/image', async (req, [id]) => {
  const f = await uploadedFile(req);
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) throw bad('Slika mora biti JPG, PNG ili WEBP.');
  if (!f.data.length) throw bad('Fajl je prazan.');
  const imgId = crypto.randomUUID();
  await query('insert into images (id, content_type, data) values ($1,$2,$3)', [imgId, f.type, f.data]);
  const { rows } = await query('update products set image_url = $2 where id = $1 returning *', [id, '/api/images/' + imgId]);
  if (!rows[0]) throw new HttpError(404, 'Proizvod nije pronađen.');
  return productOut(rows[0]);
}, true);
route('GET', ADM + '/settings', async () => getSettings(), true);
route('PUT', ADM + '/settings', async req => {
  const b = await json(req), cur = await getSettings();
  const n = (v, min, max, def) => { if (v === null || v === undefined || v === '') return def; const x = Number(v); if (!Number.isFinite(x) || x < min || x > max) throw bad('Neispravna vrijednost u postavkama.'); return x; };
  const next = { ...cur,
    shopName: str(b.shopName, 100) || cur.shopName,
    shopEmail: b.shopEmail !== undefined ? (str(b.shopEmail, 254) || null) : cur.shopEmail,
    shippingPrice: n(b.shippingPrice, 0, 1000, cur.shippingPrice),
    shippingPriceHeavy: n(b.shippingPriceHeavy, 0, 1000, cur.shippingPriceHeavy),
    heavyFromKg: n(b.heavyFromKg, 1, 1000, cur.heavyFromKg),
    freeShippingFrom: null, minimumOrderAmount: 0,
    deliveryDaysMin: n(b.deliveryDaysMin, 0, 90, cur.deliveryDaysMin),
    deliveryDaysMax: n(b.deliveryDaysMax, 0, 90, cur.deliveryDaysMax),
    cashOnDelivery: b.cashOnDelivery !== undefined ? !!b.cashOnDelivery : cur.cashOnDelivery,
    isActive: b.isActive !== undefined ? !!b.isActive : cur.isActive };
  if (next.deliveryDaysMin > next.deliveryDaysMax) throw bad('Min. dana ne može biti veći od max. dana.');
  await query('update settings set data = $1::jsonb where id = 1', [JSON.stringify(next)]);
  return next;
}, true);
route('GET', ADM + '/orders', async () => loadOrders(), true);
route('GET', ADM + '/orders/(\\d+)', async (req, [id]) => {
  const [o] = await loadOrders('where id = $1', [Number(id)]);
  if (!o) throw new HttpError(404, 'Narudžba nije pronađena.');
  return o;
}, true);
route('PATCH', ADM + '/orders/(\\d+)/status', async (req, [id]) => {
  const b = await json(req);
  if (!STATUSES.includes(b.status)) throw bad('Neispravan status.');
  const eta = b.estimatedDeliveryDate ? String(b.estimatedDeliveryDate).slice(0, 10) : null;
  if (eta && !/^\d{4}-\d{2}-\d{2}$/.test(eta)) throw bad('Neispravan datum.');
  const [before] = await loadOrders('where id = $1', [Number(id)]);
  if (!before) throw new HttpError(404, 'Narudžba nije pronađena.');
  await query('update orders set status=$2, estimated_delivery_date=coalesce($3::date, estimated_delivery_date), tracking_number=$4 where id=$1',
    [Number(id), b.status, eta, str(b.trackingNumber, 100) || null]);
  const [o] = await loadOrders('where id = $1', [Number(id)]);
  let emailSent = false;
  if (o.customerEmail && before.status !== o.status && o.status !== 'New') emailSent = await email.sendTemplate('Order' + o.status, o, await getSettings(), o.customerEmail);
  return { ...o, emailSent };
}, true);
route('POST', ADM + '/orders/(\\d+)/resend-email', async (req, [id]) => {
  const [o] = await loadOrders('where id = $1', [Number(id)]);
  if (!o) throw new HttpError(404, 'Narudžba nije pronađena.');
  if (!o.customerEmail) throw bad('Kupac nije ostavio email.');
  const type = o.status === 'New' ? 'OrderConfirmed' : 'Order' + o.status;
  const sent = await email.sendTemplate(type, o, await getSettings(), o.customerEmail);
  if (!sent) throw bad(email.emailSettings().isEnabled ? 'Email nije poslan. Pokušajte ponovo.' : 'Slanje emailova nije podešeno (BREVO_API_KEY).');
  return { sent };
}, true);
route('GET', ADM + '/sales-report', async (req, m, url) => {
  const from = url.searchParams.get('from'), to = url.searchParams.get('to'), group = url.searchParams.get('group') || 'month';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(to || '') || from > to || !REPORT_FMT[group]) throw bad('Provjerite datume.');
  const { rows } = await query(`select to_char(created_at at time zone 'Europe/Sarajevo', ${REPORT_FMT[group]}) as period,
      count(*)::int as orders,
      count(*) filter (where status='Completed')::int as completed,
      count(*) filter (where status='Cancelled')::int as cancelled,
      count(*) filter (where status in ('New','Shipped'))::int as pending,
      coalesce(sum(subtotal) filter (where status='Completed'),0) as revenue,
      coalesce(sum(shipping_price) filter (where status='Completed'),0) as shipping,
      coalesce(sum(total) filter (where status in ('New','Shipped')),0) as pending_value
    from orders where (created_at at time zone 'Europe/Sarajevo')::date between $1::date and $2::date
    group by 1 order by 1`, [from, to]);
  return rows.map(r => ({ period: r.period, orders: Number(r.orders), completed: Number(r.completed), cancelled: Number(r.cancelled), pending: Number(r.pending),
    revenue: num(r.revenue), shipping: num(r.shipping), pendingValue: num(r.pending_value) }));
}, true);

route('GET', '/api/admin/email/settings', async () => email.emailSettings(), true);
route('GET', '/api/admin/email/templates', async () => {
  const { rows } = await query('select * from email_templates order by template_type');
  const sample = email.values(email.SAMPLE, await getSettings());
  return { tokens: email.TOKENS, templates: rows.map(r => ({ templateType: r.template_type, subject: r.subject, bodyText: r.body_text, logoUrl: r.logo_url, primaryColor: r.primary_color })),
    sample, details: {} };
}, true);
route('PUT', '/api/admin/email/templates/(\\w+)', async (req, [type]) => {
  const b = await json(req);
  const subject = str(b.subject, 300), body = typeof b.bodyText === 'string' ? b.bodyText.slice(0, 10000) : '';
  if (!subject || !body.trim()) throw bad('Upišite naslov i tekst emaila.');
  const color = /^#[0-9a-f]{3,8}$/i.test(b.primaryColor || '') ? b.primaryColor : '#84461f';
  const logo = str(b.logoUrl, 1000) || null;
  if (logo && !/^https:\/\//.test(logo)) throw bad('Link logotipa mora počinjati sa https://');
  const { rows } = await query(`update email_templates set subject=$2, body_text=$3, logo_url=$4, primary_color=$5 where template_type=$1 returning *`, [type, subject, body, logo, color]);
  if (!rows[0]) throw new HttpError(404, 'Predložak nije pronađen.');
  return { templateType: rows[0].template_type, subject: rows[0].subject, bodyText: rows[0].body_text, logoUrl: rows[0].logo_url, primaryColor: rows[0].primary_color };
}, true);
route('POST', '/api/admin/email/test', async req => {
  const b = await json(req), s = await getSettings();
  if (!email.emailSettings().isEnabled) throw bad('Slanje emailova nije podešeno: na Renderu BREVO_API_KEY mora počinjati sa xkeysib- i EMAIL_FROM mora biti upisan.');
  const to = s.shopEmail || OWNER_EMAIL;
  const ok = await email.sendTemplate(String(b.templateType || 'OrderConfirmed'), email.SAMPLE, s, to);
  if (!ok) throw bad('Testni email nije poslan na ' + to + '. ' + (email.getLastError() || 'Provjerite da predložak postoji.'));
  return { sent: true, to };
}, true);

route('GET', '/api/images/([0-9a-f-]{36})', async (req, [id], url, res) => {
  const { rows } = await query('select content_type, data from images where id = $1', [id]);
  if (!rows[0]) throw new HttpError(404, 'Slika nije pronađena.');
  const d = rows[0].data, buf = Buffer.isBuffer(d) ? d : Buffer.from(String(d).replace(/^\\x/, ''), 'hex');
  res.writeHead(200, { 'content-type': rows[0].content_type, 'cache-control': 'public, max-age=31536000, immutable', 'content-length': buf.length });
  res.end(buf);
  return undefined;
});

/* Fakture, kupci, dobavljači, ulazne fakture (server/fin.js). */
registerFin(route, { json, bad, HttpError, str, num, uploadedFile, getSettings });
/* Proizvodnja: narudžbe radnji (server/proizvodnja.js). */
registerProd(route, { json, bad, HttpError, str });
/* Jednokratni uvoz podataka sa starog servera (server/uvoz.js). */
registerUvoz(route, { readBody, bad, getSettings });

/* ---------- stranica (statički fajlovi) ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };
function serveStatic(req, res, pathname) {
  let rel; try { rel = decodeURIComponent(pathname); } catch { rel = '/'; }
  let file = path.join(WEB_ROOT, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(WEB_ROOT)) file = path.join(WEB_ROOT, 'index.html');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      if (path.extname(rel) && rel !== '/') { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
      file = path.join(WEB_ROOT, 'index.html');
    }
    const ext = path.extname(file).toLowerCase();
    const cache = ext === '.html' ? 'no-cache, must-revalidate' : /-[A-Z0-9]{8}\.(js|css)$/.test(file) ? 'public, max-age=31536000, immutable' : 'public, max-age=86400';
    res.writeHead(200, { 'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': cache });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).on('error', () => res.end()).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
  res.setHeader('x-frame-options', 'SAMEORIGIN');
  res.setHeader('content-security-policy', "frame-ancestors 'self'; base-uri 'self'; object-src 'none'");
  res.setHeader('strict-transport-security', 'max-age=31536000');
  res.setHeader('permissions-policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  let url;
  try { url = new URL(req.url, 'http://local'); } catch { res.writeHead(400); return res.end(); }
  const p = url.pathname;
  if (p === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
  if (tooMany(req, p.startsWith('/api/'))) {
    res.writeHead(429, { 'content-type': 'application/json; charset=utf-8', 'retry-after': '60' });
    return res.end(JSON.stringify({ error: 'Previše zahtjeva. Sačekajte minutu pa pokušajte ponovo.' }));
  }
  if (!p.startsWith('/api/')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    return serveStatic(req, res, p);
  }
  try {
    const r = routes.find(x => x.method === req.method && x.re.test(p));
    if (!r) throw new HttpError(404, 'Nije pronađeno.');
    if (r.admin) requireAdmin(req);
    const out = await r.handler(req, r.re.exec(p).slice(1), url, res);
    if (!res.headersSent) out === null ? (res.writeHead(204), res.end()) : send(res, 200, out);
  } catch (e) {
    const status = e.status || 500;
    if (status >= 500) console.error(req.method, p, e);
    if (!res.headersSent) send(res, status, { error: status >= 500 ? 'Greška na serveru. Pokušajte ponovo.' : e.message });
  }
});

(async () => {
  if (!process.env.DATABASE_URL) { console.error('DATABASE_URL nije postavljen.'); process.exit(1); }
  if (!SECRET) console.warn('UPOZORENJE: JWT_SECRET nije postavljen – prijava u admin neće raditi.');
  await migrate();
  await migrateFin();
  await migrateProd();
  await migrateUvoz();
  // Spore ili beskonačno otvorene veze (napad koji drži konekcije otvorenim) se prekidaju.
  server.headersTimeout = 15000; server.requestTimeout = 60000; server.keepAliveTimeout = 10000; server.maxHeadersCount = 100;
  server.listen(PORT, () => console.log('Butteria server radi na portu ' + PORT));
})().catch(e => { console.error(e); process.exit(1); });
