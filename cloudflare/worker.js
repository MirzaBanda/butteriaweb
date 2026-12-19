/* =====================================================================
   BUTTERIA – PODACI ZA ADMIN (Cloudflare Worker + D1)
   Fakture, kupci, dobavljači, cjenovnik za radnje, ulazne fakture,
   narudžbe radnji i recepture. Shop i web narudžbe ostaju na postojećem
   serveru; prijava se provjerava kod njega (isti admin token).

   Postavljanje (Cloudflare dashboard):
   - Worker "butteria-podaci", ovaj fajl kao kod.
   - D1 baza "butteria-podaci", povezana kao binding DB.
   - Varijabla SHOP_ORIGIN = https://www.butteria.ba (adresa shopa; preusmjeravanja se prate same).
   - Adresa: https://butteria-podaci.mirza-banda.workers.dev (workers.dev; može i custom domain).
   Tabele se prave same pri prvom pozivu. Nema ličnih podataka u ovom fajlu.
   ===================================================================== */

const SCHEMA = [
  `create table if not exists kv (key text primary key, value text not null)`,
  `create table if not exists customers (id integer primary key autoincrement, name text not null, store_name text not null default '', address text not null default '',
    city text not null default '', id_number text not null default '', phone text not null default '', email text not null default '',
    delivery_method text not null default 'Brza pošta', payment_method text not null default 'Žiralno', payment_days integer not null default 15,
    discounts text not null default '{}', note text not null default '', is_active integer not null default 1, created_at text not null default (datetime('now')))`,
  `create table if not exists suppliers (id integer primary key autoincrement, name text not null, address text not null default '', city text not null default '',
    id_number text not null default '', phone text not null default '', email text not null default '', bank_account text not null default '',
    category text not null default '', note text not null default '', is_active integer not null default 1, created_at text not null default (datetime('now')))`,
  `create table if not exists price_list (id integer primary key autoincrement, name text not null, code text not null default '', unit text not null default 'kom',
    price real not null default 0, sort integer not null default 0, is_active integer not null default 1)`,
  `create table if not exists invoices (id integer primary key autoincrement, seq integer not null unique, number text not null unique, customer_id integer,
    buyer_name text not null, buyer_address text not null default '', buyer_id_number text not null default '', buyer_phone text not null default '',
    issue_date text not null, delivery_date text, ship_method text not null default '', ship_date text, payment_method text not null default '',
    payment_days integer, due_date text, delivery_terms text not null default '', place text not null default '', issued_by text not null default '',
    note text not null default '', status text not null default 'unpaid', paid_date text, total real not null default 0, created_at text not null default (datetime('now')))`,
  `create table if not exists invoice_items (id integer primary key autoincrement, invoice_id integer not null, pos integer not null, price_item_id integer,
    code text not null default '', barcode text not null default '', name text not null, unit text not null default 'kom', quantity real not null,
    price real not null, discount1 real not null default 0, discount2 real not null default 0, net real not null)`,
  `create index if not exists invoice_items_invoice on invoice_items(invoice_id)`,
  `create table if not exists purchases (id integer primary key autoincrement, supplier_id integer, supplier_name text not null, number text not null default '',
    issue_date text not null, due_date text, amount real not null, category text not null default 'Ostalo', description text not null default '',
    payment_method text not null default '', status text not null default 'unpaid', paid_date text, file_id text, file_name text, file_type text,
    created_at text not null default (datetime('now')))`,
  `create table if not exists files (id text not null, chunk integer not null, data blob not null, primary key (id, chunk))`,
  `create table if not exists store_orders (id integer primary key autoincrement, customer_id integer, customer_name text not null, due_date text,
    note text not null default '', items text not null default '[]', status text not null default 'open', done_at text, created_at text not null default (datetime('now')))`,
  `create table if not exists recipes (id integer primary key autoincrement, name text not null, keys text not null default '', parts text not null default '[]',
    note text not null default '', updated_at text not null default (datetime('now')))`
];

/* Podaci izdavaoca se upisuju u adminu (Fakture → Podaci na fakturi). */
const DEFAULT_INVOICE_SETTINGS = {
  issuerName: '', issuerAddress: '', issuerPhone: '', issuerIdNumber: '', issuerEmail: '', issuerBank: '', issuerAccount: '',
  place: 'Sarajevo', issuedBy: '', firstNumber: 1, vatNote: ''
};
const CATEGORIES = ['Sirovine', 'Ambalaža', 'Etikete i štampa', 'Dostava i pošta', 'Režije', 'Oprema', 'Marketing', 'Takse i porezi', 'Ostalo'];
const FILE_CHUNK = 900000;
const MAX_FILE = 6 * 1024 * 1024;

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const bad = m => new HttpError(400, m);

/* ---------- pomoćne ---------- */
const r2 = x => Math.round(Number(x) * 100) / 100;
const str = (v, max) => (v === null || v === undefined ? '' : String(v)).trim().slice(0, max);
const isYmd = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
const todayYmd = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' });
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const numberFor = (seq, d) => `${seq}-${d.slice(8, 10)}${d.slice(5, 7)}${d.slice(2, 4)}`;
const idOf = s => { const n = Number(s); if (!Number.isSafeInteger(n) || n < 1) throw bad('Neispravan broj.'); return n; };
function dateIn(v, label, required) {
  const s = v ? String(v).slice(0, 10) : '';
  if (!s) { if (required) throw bad('Upišite ' + label + '.'); return null; }
  if (!isYmd(s)) throw bad('Neispravan datum: ' + label + '.');
  return s;
}
function intIn(v, min, max, label) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw bad('Neispravna vrijednost: ' + label + '.');
  return n;
}
function moneyIn(v, label) {
  const n = Number(typeof v === 'string' ? v.replace(',', '.') : v);
  if (v === '' || v === null || v === undefined || !Number.isFinite(n) || n < 0 || n > 10000000) throw bad('Neispravan iznos: ' + label + '.');
  return r2(n);
}
const parse = (t, d) => { try { return typeof t === 'string' ? JSON.parse(t) : (t ?? d); } catch { return d; } };

/* ---------- baza ---------- */
let migrated = false;
async function migrate(db) {
  if (migrated) return;
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  migrated = true;
}
const all = async (db, sql, ...a) => (await db.prepare(sql).bind(...a).all()).results || [];
const one = async (db, sql, ...a) => (await db.prepare(sql).bind(...a).first()) || null;
const run = (db, sql, ...a) => db.prepare(sql).bind(...a).run();

async function invoiceSettings(db) {
  const row = await one(db, `select value from kv where key = 'invoice'`);
  return { ...DEFAULT_INVOICE_SETTINGS, ...parse(row && row.value, {}) };
}

/* ---------- prijava: isti token kao za shop ---------- */
const tokenCache = new Map();
async function requireAdmin(req, env) {
  const auth = req.headers.get('authorization') || '';
  if (!/^Bearer\s+\S+/.test(auth)) throw new HttpError(401, 'Prijavite se ponovo.');
  const hit = tokenCache.get(auth);
  if (hit && hit > Date.now()) return;
  const origin = (env.SHOP_ORIGIN || 'https://www.butteria.ba').replace(/\/$/, '');
  let status = 0, where = '', url = origin + '/api/admin/shop/identity';
  try {
    // Preusmjeravanja (npr. butteria.ba → www.butteria.ba) pratimo sami, da prijava ostane u zahtjevu.
    for (let hop = 0; hop < 4; hop++) {
      const r = await fetch(url, { redirect: 'manual',
        headers: { authorization: auth, accept: 'application/json', origin, referer: origin + '/', 'user-agent': 'Mozilla/5.0 (compatible; ButteriaPodaci/1.0)' } });
      status = r.status; where = r.headers.get('location') || '';
      if (status >= 300 && status < 400 && where) {
        const next = new URL(where, url);
        if (!/(^|\.)butteria\.ba$/.test(next.hostname) || next.protocol !== 'https:') break; // samo unutar butteria.ba
        url = next.toString(); continue;
      }
      break;
    }
  } catch (e) { status = 0; where = String(e && e.message || e); }
  if (status < 200 || status >= 300) {
    console.error('Provjera prijave nije uspjela', status, origin, where);
    // 401/403 od shopa = token nije dobar; ostalo = shop nije dostupan ili preusmjerava.
    const detail = status === 401 ? '' : ` (shop: ${status || 'nedostupan'}${where ? ' → ' + where.slice(0, 80) : ''})`;
    throw new HttpError(401, 'Prijava je istekla. Odjavite se i prijavite ponovo.' + detail);
  }
  if (tokenCache.size > 200) tokenCache.clear();
  tokenCache.set(auth, Date.now() + 10 * 60 * 1000);
}

/* ---------- rute ---------- */
const routes = [];
const route = (method, path, fn) => routes.push({ method, re: new RegExp('^' + path + '$'), fn });
const FIN = '/api/admin/fin', P = '/api/admin/prod';

/* postavke fakture */
route('GET', FIN + '/settings', async ({ db }) => ({ ...(await invoiceSettings(db)), categories: CATEGORIES }));
route('PUT', FIN + '/settings', async ({ db, body }) => {
  const cur = await invoiceSettings(db), next = {};
  for (const k of Object.keys(DEFAULT_INVOICE_SETTINGS)) {
    if (k === 'firstNumber') next[k] = intIn(body[k], 1, 999999, 'prvi broj fakture') ?? cur[k];
    else next[k] = body[k] !== undefined ? str(body[k], 300) : cur[k];
  }
  if (!next.issuerName) throw bad('Upišite naziv izdavaoca.');
  await run(db, `insert into kv (key, value) values ('invoice', ?) on conflict(key) do update set value = excluded.value`, JSON.stringify(next));
  return { ...next, categories: CATEGORIES };
});

/* kupci */
const customerOut = r => ({
  id: r.id, name: r.name, storeName: r.store_name, address: r.address, city: r.city, idNumber: r.id_number, phone: r.phone, email: r.email,
  deliveryMethod: r.delivery_method, paymentMethod: r.payment_method, paymentDays: r.payment_days, discounts: parse(r.discounts, {}), note: r.note,
  isActive: !!r.is_active, invoiceCount: r.invoice_count ?? undefined, unpaid: r.unpaid ?? undefined
});
function customerIn(b) {
  const c = {
    name: str(b.name, 200), storeName: str(b.storeName, 120), address: str(b.address, 200), city: str(b.city, 100), idNumber: str(b.idNumber, 30),
    phone: str(b.phone, 60), email: str(b.email, 254), deliveryMethod: str(b.deliveryMethod, 60), paymentMethod: str(b.paymentMethod, 60),
    paymentDays: intIn(b.paymentDays, 0, 365, 'dani odgode') ?? 0, note: str(b.note, 2000), isActive: b.isActive !== false ? 1 : 0, discounts: {}
  };
  if (c.name.length < 2) throw bad('Upišite naziv kupca.');
  if (b.discounts && typeof b.discounts === 'object') {
    for (const [k, v] of Object.entries(b.discounts)) {
      if (!/^\d{1,12}$/.test(k) || v === null || v === '' || v === undefined) continue;
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw bad('Rabat mora biti između 0 i 100 %.');
      if (n > 0) c.discounts[k] = r2(n);
    }
  }
  return c;
}
const CUSTOMER_SELECT = `select c.*, (select count(*) from invoices i where i.customer_id = c.id) as invoice_count,
  (select coalesce(sum(total), 0) from invoices i where i.customer_id = c.id and i.status = 'unpaid') as unpaid from customers c`;
route('GET', FIN + '/customers', async ({ db }) =>
  (await all(db, CUSTOMER_SELECT + ` order by c.is_active desc, lower(coalesce(nullif(c.store_name, ''), c.name))`)).map(customerOut));
route('POST', FIN + '/customers', async ({ db, body }) => {
  const c = customerIn(body);
  const r = await one(db, `insert into customers (name, store_name, address, city, id_number, phone, email, delivery_method, payment_method, payment_days, discounts, note, is_active)
    values (?,?,?,?,?,?,?,?,?,?,?,?,?) returning *`, c.name, c.storeName, c.address, c.city, c.idNumber, c.phone, c.email, c.deliveryMethod, c.paymentMethod, c.paymentDays, JSON.stringify(c.discounts), c.note, c.isActive);
  return customerOut(r);
});
route('PUT', FIN + '/customers/(\\d+)', async ({ db, body, m }) => {
  const c = customerIn(body);
  const r = await one(db, `update customers set name=?, store_name=?, address=?, city=?, id_number=?, phone=?, email=?, delivery_method=?, payment_method=?, payment_days=?,
    discounts=?, note=?, is_active=? where id=? returning *`, c.name, c.storeName, c.address, c.city, c.idNumber, c.phone, c.email, c.deliveryMethod, c.paymentMethod, c.paymentDays,
    JSON.stringify(c.discounts), c.note, c.isActive, idOf(m[1]));
  if (!r) throw new HttpError(404, 'Kupac nije pronađen.');
  return customerOut(r);
});
route('DELETE', FIN + '/customers/(\\d+)', async ({ db, m }) => {
  const id = idOf(m[1]);
  const used = await one(db, 'select count(*) as n from invoices where customer_id = ?', id);
  if (used && used.n > 0) await run(db, 'update customers set is_active = 0 where id = ?', id);
  else await run(db, 'delete from customers where id = ?', id);
  return null;
});

/* dobavljači */
const supplierOut = r => ({
  id: r.id, name: r.name, address: r.address, city: r.city, idNumber: r.id_number, phone: r.phone, email: r.email, bankAccount: r.bank_account,
  category: r.category, note: r.note, isActive: !!r.is_active, purchaseCount: r.purchase_count ?? undefined, unpaid: r.unpaid ?? undefined
});
function supplierIn(b) {
  const s = { name: str(b.name, 200), address: str(b.address, 200), city: str(b.city, 100), idNumber: str(b.idNumber, 30), phone: str(b.phone, 60),
    email: str(b.email, 254), bankAccount: str(b.bankAccount, 60), category: str(b.category, 60), note: str(b.note, 2000), isActive: b.isActive !== false ? 1 : 0 };
  if (s.name.length < 2) throw bad('Upišite naziv dobavljača.');
  return s;
}
route('GET', FIN + '/suppliers', async ({ db }) => (await all(db, `select s.*, (select count(*) from purchases p where p.supplier_id = s.id) as purchase_count,
  (select coalesce(sum(amount), 0) from purchases p where p.supplier_id = s.id and p.status = 'unpaid') as unpaid from suppliers s order by s.is_active desc, lower(s.name)`)).map(supplierOut));
route('POST', FIN + '/suppliers', async ({ db, body }) => {
  const s = supplierIn(body);
  return supplierOut(await one(db, `insert into suppliers (name, address, city, id_number, phone, email, bank_account, category, note, is_active) values (?,?,?,?,?,?,?,?,?,?) returning *`,
    s.name, s.address, s.city, s.idNumber, s.phone, s.email, s.bankAccount, s.category, s.note, s.isActive));
});
route('PUT', FIN + '/suppliers/(\\d+)', async ({ db, body, m }) => {
  const s = supplierIn(body);
  const r = await one(db, `update suppliers set name=?, address=?, city=?, id_number=?, phone=?, email=?, bank_account=?, category=?, note=?, is_active=? where id=? returning *`,
    s.name, s.address, s.city, s.idNumber, s.phone, s.email, s.bankAccount, s.category, s.note, s.isActive, idOf(m[1]));
  if (!r) throw new HttpError(404, 'Dobavljač nije pronađen.');
  return supplierOut(r);
});
route('DELETE', FIN + '/suppliers/(\\d+)', async ({ db, m }) => {
  const id = idOf(m[1]);
  const used = await one(db, 'select count(*) as n from purchases where supplier_id = ?', id);
  if (used && used.n > 0) await run(db, 'update suppliers set is_active = 0 where id = ?', id);
  else await run(db, 'delete from suppliers where id = ?', id);
  return null;
});

/* cjenovnik za radnje */
const priceOut = r => ({ id: r.id, name: r.name, code: r.code, unit: r.unit, price: r.price, sort: r.sort, isActive: !!r.is_active });
const pricesAll = async db => (await all(db, 'select * from price_list order by is_active desc, sort, id')).map(priceOut);
route('GET', FIN + '/prices', async ({ db }) => pricesAll(db));
route('PUT', FIN + '/prices', async ({ db, body }) => {
  if (!Array.isArray(body.items) || body.items.length > 300) throw bad('Neispravan cjenovnik.');
  const items = body.items.map((it, i) => {
    const name = str(it && it.name, 150);
    if (name.length < 2) throw bad('Svaka stavka cjenovnika treba naziv.');
    return { id: it.id ? idOf(it.id) : null, name, code: str(it.code, 40), unit: str(it.unit, 10) || 'kom', price: moneyIn(it.price, name), sort: i + 1, isActive: it.isActive !== false ? 1 : 0 };
  });
  const keep = [];
  for (const it of items) {
    if (it.id) {
      const r = await one(db, 'update price_list set name=?, code=?, unit=?, price=?, sort=?, is_active=? where id=? returning id', it.name, it.code, it.unit, it.price, it.sort, it.isActive, it.id);
      if (r) { keep.push(r.id); continue; }
    }
    const r = await one(db, 'insert into price_list (name, code, unit, price, sort, is_active) values (?,?,?,?,?,?) returning id', it.name, it.code, it.unit, it.price, it.sort, it.isActive);
    keep.push(r.id);
  }
  if (keep.length) await run(db, `update price_list set is_active = 0 where id not in (${keep.map(() => '?').join(',')})`, ...keep);
  else await run(db, 'update price_list set is_active = 0');
  return pricesAll(db);
});

/* prodajne fakture */
const invoiceOut = (r, items) => ({
  id: r.id, seq: r.seq, number: r.number, customerId: r.customer_id ?? null, buyerName: r.buyer_name, buyerAddress: r.buyer_address,
  buyerIdNumber: r.buyer_id_number, buyerPhone: r.buyer_phone, issueDate: r.issue_date, deliveryDate: r.delivery_date, shipMethod: r.ship_method,
  shipDate: r.ship_date, paymentMethod: r.payment_method, paymentDays: r.payment_days, dueDate: r.due_date, deliveryTerms: r.delivery_terms,
  place: r.place, issuedBy: r.issued_by, note: r.note, status: r.status, paidDate: r.paid_date, total: r.total,
  items: items ? items.map(i => ({ priceItemId: i.price_item_id ?? null, code: i.code, barcode: i.barcode, name: i.name, unit: i.unit,
    quantity: i.quantity, price: i.price, discount1: i.discount1, discount2: i.discount2, net: i.net })) : undefined
});
async function loadInvoice(db, id) {
  const r = await one(db, 'select * from invoices where id = ?', id);
  if (!r) throw new HttpError(404, 'Faktura nije pronađena.');
  return invoiceOut(r, await all(db, 'select * from invoice_items where invoice_id = ? order by pos, id', id));
}
async function nextSeq(db) {
  const s = await invoiceSettings(db);
  const r = await one(db, 'select coalesce(max(seq), 0) as m from invoices');
  return Math.max(Number(r ? r.m : 0) + 1, Number(s.firstNumber) || 1);
}
function invoiceIn(b) {
  const issueDate = dateIn(b.issueDate, 'datum dokumenta', true);
  const paymentDays = intIn(b.paymentDays, 0, 365, 'dani odgode plaćanja');
  let dueDate = dateIn(b.dueDate, 'datum plaćanja');
  if (!dueDate && paymentDays !== null) dueDate = addDays(issueDate, paymentDays);
  const v = {
    seq: intIn(b.seq, 1, 999999, 'broj fakture'), customerId: b.customerId ? idOf(b.customerId) : null,
    buyerName: str(b.buyerName, 200), buyerAddress: str(b.buyerAddress, 300), buyerIdNumber: str(b.buyerIdNumber, 30), buyerPhone: str(b.buyerPhone, 60),
    issueDate, deliveryDate: dateIn(b.deliveryDate, 'datum isporuke'), shipMethod: str(b.shipMethod, 60), shipDate: dateIn(b.shipDate, 'datum slanja'),
    paymentMethod: str(b.paymentMethod, 60), paymentDays, dueDate, deliveryTerms: str(b.deliveryTerms, 200), place: str(b.place, 100),
    issuedBy: str(b.issuedBy, 100), note: str(b.note, 2000)
  };
  if (v.buyerName.length < 2) throw bad('Odaberite kupca ili upišite naziv kupca.');
  if (!Array.isArray(b.items) || !b.items.length) throw bad('Dodajte barem jednu stavku.');
  if (b.items.length > 100) throw bad('Previše stavki.');
  v.items = b.items.map((it, i) => {
    const name = str(it && it.name, 200);
    if (name.length < 2) throw bad('Stavka ' + (i + 1) + ': upišite naziv.');
    const q = Number(typeof it.quantity === 'string' ? it.quantity.replace(',', '.') : it.quantity);
    if (!Number.isFinite(q) || q <= 0 || q > 100000) throw bad('Stavka ' + (i + 1) + ': neispravna količina.');
    const price = moneyIn(it.price, 'cijena u stavci ' + (i + 1));
    const pct = (x, label) => { if (x === '' || x === null || x === undefined) return 0; const n = Number(x); if (!Number.isFinite(n) || n < 0 || n > 100) throw bad('Stavka ' + (i + 1) + ': ' + label + ' mora biti 0–100 %.'); return r2(n); };
    const d1 = pct(it.discount1, 'ugovoreni rabat'), d2 = pct(it.discount2, 'akcijski rabat');
    if (d1 + d2 > 100) throw bad('Stavka ' + (i + 1) + ': ukupan rabat je veći od 100 %.');
    // Kao u Excel fakturi: ukupni rabat = ugovoreni + akcijski.
    const net = r2(q * price * (1 - (d1 + d2) / 100));
    return { pos: i + 1, priceItemId: it.priceItemId ? idOf(it.priceItemId) : null, code: str(it.code, 40), barcode: str(it.barcode, 40), name,
      unit: str(it.unit, 10) || 'kom', quantity: Math.round(q * 1000) / 1000, price, discount1: d1, discount2: d2, net };
  });
  v.total = r2(v.items.reduce((a, it) => a + it.net, 0));
  return v;
}
const itemStmts = (db, invoiceId, items) => [db.prepare('delete from invoice_items where invoice_id = ?').bind(invoiceId),
  ...items.map(it => db.prepare(`insert into invoice_items (invoice_id, pos, price_item_id, code, barcode, name, unit, quantity, price, discount1, discount2, net)
    values (?,?,?,?,?,?,?,?,?,?,?,?)`).bind(invoiceId, it.pos, it.priceItemId, it.code, it.barcode, it.name, it.unit, it.quantity, it.price, it.discount1, it.discount2, it.net))];
const uniqueNumber = e => { if (/UNIQUE/i.test(String(e && e.message))) throw bad('Faktura sa tim brojem već postoji. Promijenite broj.'); throw e; };

route('GET', FIN + '/invoices/next-number', async ({ db, url }) => {
  const d = isYmd(url.searchParams.get('date')) ? url.searchParams.get('date') : todayYmd();
  const seq = await nextSeq(db);
  return { seq, number: numberFor(seq, d) };
});
route('GET', FIN + '/invoices', async ({ db, url }) => {
  const [from, to] = range(url);
  return (await all(db, 'select * from invoices where issue_date between ? and ? order by issue_date desc, seq desc', from, to)).map(r => invoiceOut(r));
});
route('GET', FIN + '/invoices/(\\d+)', async ({ db, m }) => loadInvoice(db, idOf(m[1])));
route('POST', FIN + '/invoices', async ({ db, body }) => {
  const v = invoiceIn(body);
  const seq = v.seq ?? await nextSeq(db);
  const r = await one(db, `insert into invoices (seq, number, customer_id, buyer_name, buyer_address, buyer_id_number, buyer_phone, issue_date, delivery_date, ship_method, ship_date,
      payment_method, payment_days, due_date, delivery_terms, place, issued_by, note, total) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) returning id`,
    seq, numberFor(seq, v.issueDate), v.customerId, v.buyerName, v.buyerAddress, v.buyerIdNumber, v.buyerPhone, v.issueDate, v.deliveryDate, v.shipMethod, v.shipDate,
    v.paymentMethod, v.paymentDays, v.dueDate, v.deliveryTerms, v.place, v.issuedBy, v.note, v.total).catch(uniqueNumber);
  try { await db.batch(itemStmts(db, r.id, v.items)); } catch (e) { await run(db, 'delete from invoices where id = ?', r.id); throw e; }
  return loadInvoice(db, r.id);
});
route('PUT', FIN + '/invoices/(\\d+)', async ({ db, body, m }) => {
  const id = idOf(m[1]), v = invoiceIn(body);
  const cur = await one(db, 'select seq from invoices where id = ?', id);
  if (!cur) throw new HttpError(404, 'Faktura nije pronađena.');
  const seq = v.seq ?? cur.seq;
  await db.batch([db.prepare(`update invoices set seq=?, number=?, customer_id=?, buyer_name=?, buyer_address=?, buyer_id_number=?, buyer_phone=?, issue_date=?, delivery_date=?,
      ship_method=?, ship_date=?, payment_method=?, payment_days=?, due_date=?, delivery_terms=?, place=?, issued_by=?, note=?, total=? where id=?`)
    .bind(seq, numberFor(seq, v.issueDate), v.customerId, v.buyerName, v.buyerAddress, v.buyerIdNumber, v.buyerPhone, v.issueDate, v.deliveryDate,
      v.shipMethod, v.shipDate, v.paymentMethod, v.paymentDays, v.dueDate, v.deliveryTerms, v.place, v.issuedBy, v.note, v.total, id),
    ...itemStmts(db, id, v.items)]).catch(uniqueNumber);
  return loadInvoice(db, id);
});
route('PATCH', FIN + '/invoices/(\\d+)/status', async ({ db, body, m }) => {
  const id = idOf(m[1]);
  if (!['unpaid', 'paid', 'cancelled'].includes(body.status)) throw bad('Neispravan status.');
  const paid = body.status === 'paid' ? (dateIn(body.paidDate, 'datum plaćanja') || todayYmd()) : null;
  const r = await one(db, 'update invoices set status=?, paid_date=? where id=? returning id', body.status, paid, id);
  if (!r) throw new HttpError(404, 'Faktura nije pronađena.');
  return loadInvoice(db, id);
});
route('DELETE', FIN + '/invoices/(\\d+)', async ({ db, m }) => {
  const id = idOf(m[1]);
  await db.batch([db.prepare('delete from invoice_items where invoice_id = ?').bind(id), db.prepare('delete from invoices where id = ?').bind(id)]);
  return null;
});

/* ulazne fakture */
const purchaseOut = r => ({
  id: r.id, supplierId: r.supplier_id ?? null, supplierName: r.supplier_name, number: r.number, issueDate: r.issue_date, dueDate: r.due_date,
  amount: r.amount, category: r.category, description: r.description, paymentMethod: r.payment_method, status: r.status, paidDate: r.paid_date,
  hasFile: !!r.file_id, fileName: r.file_name || ''
});
function purchaseIn(b) {
  const v = {
    supplierId: b.supplierId ? idOf(b.supplierId) : null, supplierName: str(b.supplierName, 200), number: str(b.number, 60),
    issueDate: dateIn(b.issueDate, 'datum fakture', true), dueDate: dateIn(b.dueDate, 'rok plaćanja'), amount: moneyIn(b.amount, 'iznos'),
    category: CATEGORIES.includes(b.category) ? b.category : 'Ostalo', description: str(b.description, 2000), paymentMethod: str(b.paymentMethod, 60),
    status: b.status === 'paid' ? 'paid' : 'unpaid', paidDate: dateIn(b.paidDate, 'datum plaćanja')
  };
  if (v.supplierName.length < 2) throw bad('Odaberite dobavljača ili upišite naziv.');
  if (v.status === 'paid' && !v.paidDate) v.paidDate = todayYmd();
  if (v.status !== 'paid') v.paidDate = null;
  return v;
}
async function loadPurchase(db, id) {
  const r = await one(db, 'select * from purchases where id = ?', id);
  if (!r) throw new HttpError(404, 'Ulazna faktura nije pronađena.');
  return purchaseOut(r);
}
route('GET', FIN + '/purchases', async ({ db, url }) => {
  const [from, to] = range(url);
  return (await all(db, 'select * from purchases where issue_date between ? and ? order by issue_date desc, id desc', from, to)).map(purchaseOut);
});
route('POST', FIN + '/purchases', async ({ db, body }) => {
  const v = purchaseIn(body);
  const r = await one(db, `insert into purchases (supplier_id, supplier_name, number, issue_date, due_date, amount, category, description, payment_method, status, paid_date)
    values (?,?,?,?,?,?,?,?,?,?,?) returning id`, v.supplierId, v.supplierName, v.number, v.issueDate, v.dueDate, v.amount, v.category, v.description, v.paymentMethod, v.status, v.paidDate);
  return loadPurchase(db, r.id);
});
route('PUT', FIN + '/purchases/(\\d+)', async ({ db, body, m }) => {
  const id = idOf(m[1]), v = purchaseIn(body);
  const r = await one(db, `update purchases set supplier_id=?, supplier_name=?, number=?, issue_date=?, due_date=?, amount=?, category=?, description=?, payment_method=?,
    status=?, paid_date=? where id=? returning id`, v.supplierId, v.supplierName, v.number, v.issueDate, v.dueDate, v.amount, v.category, v.description, v.paymentMethod, v.status, v.paidDate, id);
  if (!r) throw new HttpError(404, 'Ulazna faktura nije pronađena.');
  return loadPurchase(db, id);
});
route('PATCH', FIN + '/purchases/(\\d+)/status', async ({ db, body, m }) => {
  const id = idOf(m[1]), paid = body.status === 'paid';
  const date = paid ? (dateIn(body.paidDate, 'datum plaćanja') || todayYmd()) : null;
  const r = await one(db, 'update purchases set status=?, paid_date=? where id=? returning id', paid ? 'paid' : 'unpaid', date, id);
  if (!r) throw new HttpError(404, 'Ulazna faktura nije pronađena.');
  return loadPurchase(db, id);
});
route('DELETE', FIN + '/purchases/(\\d+)', async ({ db, m }) => {
  const id = idOf(m[1]);
  const r = await one(db, 'select file_id from purchases where id = ?', id);
  const stmts = [db.prepare('delete from purchases where id = ?').bind(id)];
  if (r && r.file_id) stmts.push(db.prepare('delete from files where id = ?').bind(r.file_id));
  await db.batch(stmts);
  return null;
});
/* Prilog (PDF ili slika, do 6 MB) se čuva u bazi u dijelovima. */
route('POST', FIN + '/purchases/(\\d+)/file', async ({ db, req, m }) => {
  const id = idOf(m[1]);
  const cur = await one(db, 'select file_id from purchases where id = ?', id);
  if (!cur) throw new HttpError(404, 'Ulazna faktura nije pronađena.');
  const form = await req.formData().catch(() => null);
  const f = form && form.get('file');
  if (!f || typeof f === 'string') throw bad('Odaberite fajl.');
  const type = f.type || '';
  if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(type)) throw bad('Prilog mora biti PDF, JPG, PNG ili WEBP.');
  const buf = new Uint8Array(await f.arrayBuffer());
  if (!buf.length) throw bad('Fajl je prazan.');
  if (buf.length > MAX_FILE) throw bad('Prilog je veći od 6 MB.');
  let name = '';
  try { name = decodeURIComponent(req.headers.get('x-file-name') || ''); } catch { name = ''; }
  name = str(name || f.name, 200) || (type === 'application/pdf' ? 'faktura.pdf' : 'faktura.jpg');
  const fileId = crypto.randomUUID();
  const stmts = [];
  for (let i = 0, c = 0; i < buf.length; i += FILE_CHUNK, c++) stmts.push(db.prepare('insert into files (id, chunk, data) values (?,?,?)').bind(fileId, c, buf.slice(i, i + FILE_CHUNK).buffer));
  stmts.push(db.prepare('update purchases set file_id=?, file_name=?, file_type=? where id=?').bind(fileId, name, type, id));
  if (cur.file_id) stmts.push(db.prepare('delete from files where id = ?').bind(cur.file_id));
  await db.batch(stmts);
  return loadPurchase(db, id);
});
route('GET', FIN + '/purchases/(\\d+)/file', async ({ db, m, cors }) => {
  const p = await one(db, 'select file_id, file_type from purchases where id = ?', idOf(m[1]));
  if (!p || !p.file_id) throw new HttpError(404, 'Prilog nije pronađen.');
  const parts = await all(db, 'select data from files where id = ? order by chunk', p.file_id);
  // D1 vraća BLOB kao ArrayBuffer ili kao niz brojeva, zavisno od verzije.
  const chunks = parts.map(x => Array.isArray(x.data) ? Uint8Array.from(x.data) : new Uint8Array(x.data));
  const size = chunks.reduce((a, c) => a + c.length, 0), out = new Uint8Array(size);
  let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
  return new Response(out, { headers: { ...cors, 'content-type': p.file_type || 'application/octet-stream', 'cache-control': 'private, no-store' } });
});

/* pregled (web prodaju dodaje stranica iz narudžbi shopa) */
route('GET', FIN + '/summary', async ({ db, url }) => {
  const [from, to] = range(url);
  const b2b = await all(db, `select substr(issue_date,1,7) as period, sum(total) as amount from invoices where status <> 'cancelled' and issue_date between ? and ? group by 1`, from, to);
  const costs = await all(db, `select substr(issue_date,1,7) as period, sum(amount) as amount from purchases where issue_date between ? and ? group by 1`, from, to);
  const months = new Map();
  for (const r of b2b) months.set(r.period, { period: r.period, b2b: r2(r.amount), web: 0, costs: 0 });
  for (const r of costs) { const x = months.get(r.period) || { period: r.period, b2b: 0, web: 0, costs: 0 }; x.costs = r2(r.amount); months.set(r.period, x); }
  const categories = await all(db, `select category, sum(amount) as amount, count(*) as n from purchases where issue_date between ? and ? group by 1 order by 2 desc`, from, to);
  const top = await all(db, `select ii.name, sum(ii.quantity) as quantity, sum(ii.net) as amount from invoice_items ii join invoices i on i.id = ii.invoice_id
    where i.status <> 'cancelled' and i.issue_date between ? and ? group by 1 order by 3 desc limit 20`, from, to);
  const byCustomer = await all(db, `select buyer_name as name, count(*) as n, sum(total) as amount from invoices where status <> 'cancelled' and issue_date between ? and ? group by 1 order by 3 desc`, from, to);
  const receivables = await all(db, `select * from invoices where status = 'unpaid' order by coalesce(due_date, issue_date), seq`);
  const payables = await all(db, `select * from purchases where status = 'unpaid' order by coalesce(due_date, issue_date), id`);
  return {
    months: [...months.values()].sort((a, b) => a.period.localeCompare(b.period)),
    categories: categories.map(r => ({ category: r.category, amount: r2(r.amount), count: r.n })),
    topProducts: top.map(r => ({ name: r.name, quantity: r.quantity, amount: r2(r.amount) })),
    byCustomer: byCustomer.map(r => ({ name: r.name, count: r.n, amount: r2(r.amount) })),
    receivables: receivables.map(r => invoiceOut(r)), payables: payables.map(purchaseOut)
  };
});

/* narudžbe radnji */
const storeOut = r => ({ id: r.id, customerId: r.customer_id ?? null, customerName: r.customer_name, dueDate: r.due_date, note: r.note,
  items: parse(r.items, []), status: r.status, doneAt: r.done_at, createdAt: r.created_at });
function storeIn(b) {
  const v = { customerId: b.customerId ? idOf(b.customerId) : null, customerName: str(b.customerName, 200), note: str(b.note, 2000), dueDate: dateIn(b.dueDate, 'rok'), items: [] };
  if (v.customerName.length < 2) throw bad('Odaberite radnju ili upišite naziv.');
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 100) throw bad('Dodajte barem jednu stavku.');
  for (const [i, it] of b.items.entries()) {
    const name = str(it && it.name, 200), q = Number(it && it.quantity);
    if (name.length < 2) throw bad('Stavka ' + (i + 1) + ': odaberite puter.');
    if (!Number.isInteger(q) || q < 1 || q > 100000) throw bad('Stavka ' + (i + 1) + ': količina mora biti cijeli broj.');
    v.items.push({ priceItemId: it.priceItemId ? idOf(it.priceItemId) : null, name, quantity: q });
  }
  return v;
}
async function loadStore(db, id) { const r = await one(db, 'select * from store_orders where id = ?', id); if (!r) throw new HttpError(404, 'Narudžba radnje nije pronađena.'); return storeOut(r); }
route('GET', P + '/store-orders', async ({ db, url }) => {
  const allRows = url.searchParams.get('all') === '1';
  return (await all(db, `select * from store_orders ${allRows ? '' : "where status = 'open'"} order by status, due_date is null, due_date, id desc limit 300`)).map(storeOut);
});
route('POST', P + '/store-orders', async ({ db, body }) => {
  const v = storeIn(body);
  const r = await one(db, 'insert into store_orders (customer_id, customer_name, due_date, note, items) values (?,?,?,?,?) returning id', v.customerId, v.customerName, v.dueDate, v.note, JSON.stringify(v.items));
  return loadStore(db, r.id);
});
route('PUT', P + '/store-orders/(\\d+)', async ({ db, body, m }) => {
  const v = storeIn(body), id = idOf(m[1]);
  const r = await one(db, 'update store_orders set customer_id=?, customer_name=?, due_date=?, note=?, items=? where id=? returning id', v.customerId, v.customerName, v.dueDate, v.note, JSON.stringify(v.items), id);
  if (!r) throw new HttpError(404, 'Narudžba radnje nije pronađena.');
  return loadStore(db, id);
});
route('PATCH', P + '/store-orders/(\\d+)/status', async ({ db, body, m }) => {
  const id = idOf(m[1]), done = body.status === 'done';
  const r = await one(db, `update store_orders set status=?, done_at=${done ? "datetime('now')" : 'null'} where id=? returning id`, done ? 'done' : 'open', id);
  if (!r) throw new HttpError(404, 'Narudžba radnje nije pronađena.');
  return loadStore(db, id);
});
route('DELETE', P + '/store-orders/(\\d+)', async ({ db, m }) => { await run(db, 'delete from store_orders where id = ?', idOf(m[1])); return null; });

/* recepture (povjerljivo: samo u bazi) */
const recipeOut = r => ({ id: r.id, name: r.name, keys: r.keys, parts: parse(r.parts, []), note: r.note });
function recipeIn(b) {
  const v = { name: str(b.name, 120), keys: str(b.keys, 200).toLowerCase(), note: str(b.note, 2000), parts: [] };
  if (v.name.length < 2) throw bad('Upišite naziv putera.');
  if (!v.keys) throw bad('Upišite riječi iz naziva proizvoda (npr. badem, bijela).');
  if (!Array.isArray(b.parts) || !b.parts.length || b.parts.length > 30) throw bad('Dodajte barem jednu sirovinu.');
  for (const [i, p] of b.parts.entries()) {
    const name = str(p && p.name, 100), g = Number(typeof (p && p.grams) === 'string' ? p.grams.replace(',', '.') : p && p.grams);
    if (name.length < 2) throw bad('Sirovina ' + (i + 1) + ': upišite naziv.');
    if (!Number.isFinite(g) || g <= 0 || g > 1000000) throw bad('Sirovina ' + (i + 1) + ': upišite grame.');
    v.parts.push({ name, grams: r2(g) });
  }
  return v;
}
route('GET', P + '/recipes', async ({ db }) => (await all(db, 'select * from recipes order by lower(name)')).map(recipeOut));
route('POST', P + '/recipes', async ({ db, body }) => {
  const v = recipeIn(body);
  return recipeOut(await one(db, 'insert into recipes (name, keys, parts, note) values (?,?,?,?) returning *', v.name, v.keys, JSON.stringify(v.parts), v.note));
});
route('PUT', P + '/recipes/(\\d+)', async ({ db, body, m }) => {
  const v = recipeIn(body);
  const r = await one(db, `update recipes set name=?, keys=?, parts=?, note=?, updated_at=datetime('now') where id=? returning *`, v.name, v.keys, JSON.stringify(v.parts), v.note, idOf(m[1]));
  if (!r) throw new HttpError(404, 'Receptura nije pronađena.');
  return recipeOut(r);
});
route('DELETE', P + '/recipes/(\\d+)', async ({ db, m }) => { await run(db, 'delete from recipes where id = ?', idOf(m[1])); return null; });

function range(url) {
  const from = url.searchParams.get('from'), to = url.searchParams.get('to');
  if (!isYmd(from) || !isYmd(to) || from > to) throw bad('Provjerite datume.');
  return [from, to];
}

/* ---------- CORS: samo stranice Butterie ---------- */
function corsFor(req, env) {
  const origin = req.headers.get('origin') || '';
  const extra = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const ok = ['https://www.butteria.ba', 'https://butteria.ba', ...extra].includes(origin) || /^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin);
  return ok ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'access-control-allow-headers': 'authorization,content-type,x-file-name', 'access-control-max-age': '86400', vary: 'origin' } : { vary: 'origin' };
}
const json = (data, status, cors) => new Response(data === null ? null : JSON.stringify(data), { status: data === null ? 204 : status,
  headers: { ...cors, ...(data === null ? {} : { 'content-type': 'application/json; charset=utf-8' }), 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

export default {
  async fetch(req, env) {
    const cors = corsFor(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    try {
      if (url.pathname === '/' || url.pathname === '/health') return json({ ok: true, service: 'butteria-podaci' }, 200, cors);
      const hit = routes.map(r => ({ r, m: r.method === req.method ? url.pathname.match(r.re) : null })).find(x => x.m);
      if (!hit) throw new HttpError(404, 'Nije pronađeno.');
      if (!env.DB) throw new HttpError(500, 'Baza nije povezana (binding DB).');
      await requireAdmin(req, env);
      await migrate(env.DB);
      let body = {};
      if (['POST', 'PUT', 'PATCH'].includes(req.method) && !/multipart\/form-data/i.test(req.headers.get('content-type') || '')) {
        const text = await req.text();
        if (text.length > 1000000) throw new HttpError(413, 'Zahtjev je prevelik.');
        try { body = text ? JSON.parse(text) : {}; } catch { throw bad('Neispravan JSON.'); }
        if (!body || typeof body !== 'object') body = {};
      }
      const out = await hit.r.fn({ db: env.DB, req, url, m: hit.m, body, cors, env });
      return out instanceof Response ? out : json(out ?? null, 200, cors);
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      if (status === 500) console.error(e && e.stack || e);
      return json({ error: status === 500 ? 'Greška na serveru podataka.' : e.message }, status, cors);
    }
  }
};
