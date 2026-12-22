'use strict';
/* Slanje emailova preko Brevo (brevo.com, besplatno do 300 emailova dnevno).
   Na Renderu postaviti: BREVO_API_KEY, EMAIL_FROM (potvrđena adresa u Brevu), EMAIL_FROM_NAME.
   Bez ključa se emailovi jednostavno ne šalju (narudžba svejedno prolazi). */
const { query } = require('./db');

const TOKENS = ['firstName', 'customerName', 'customerEmail', 'phone', 'orderId', 'items', 'shipping', 'total', 'deliveryMethod',
  'address', 'weight', 'note', 'deliveryInfo', 'estimatedDeliveryDate', 'trackingNumber', 'shopName', 'customerNote', 'adminLink'];

function emailSettings() {
  return {
    senderName: process.env.EMAIL_FROM_NAME || 'Butteria',
    senderEmail: process.env.EMAIL_FROM || '',
    replyToEmail: process.env.EMAIL_REPLY_TO || 'butteriabih@gmail.com',
    isEnabled: !!(/^xkeysib-/.test(process.env.BREVO_API_KEY || '') && process.env.EMAIL_FROM) // Brevo ključ počinje sa xkeysib-; npr. "-" znači isključeno
  };
}

const km = n => Number(n).toFixed(2).replace('.', ',') + ' KM';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = d => d ? String(d).slice(0, 10).split('-').reverse().join('.') + '.' : '';

const ADMIN_URL = 'https://www.butteria.ba/#admin';
/** Samo ono što je kupac napisao (stranica ispred toga dopisuje način, težinu i iznos). */
function customerNote(note) {
  const t = String(note || '').trim(), m = /Napomena kupca:\s*([\s\S]*)$/.exec(t);
  return m ? m[1].trim() || '—' : /^NAČIN:/.test(t) || !t ? '—' : t;
}
function values(o, settings) {
  const pickup = o.deliveryMethod === 'pickup';
  return {
    firstName: String(o.customerName || '').trim().split(/\s+/)[0], customerName: o.customerName, customerEmail: o.customerEmail || '—', phone: o.customerPhone,
    orderId: o.id, shopName: settings.shopName || 'Butteria',
    items: o.items.map(i => `• ${i.quantity} × ${i.productName}${i.weightGrams ? ' ' + i.weightGrams + ' g' : ''} – ${km(i.unitPrice * i.quantity)}`).join('\n'),
    shipping: pickup ? 'besplatno (lično preuzimanje)' : km(o.shippingPrice), total: km(o.total),
    deliveryMethod: pickup ? 'Lično preuzimanje – Huseina Đoze 130, 71210 Ilidža' : 'Brza pošta',
    address: pickup ? 'Lično preuzimanje' : `${o.address}, ${o.postalCode} ${o.city}`,
    weight: (o.weightGrams / 1000).toFixed(2).replace('.', ',') + ' kg', note: o.note || '—',
    deliveryInfo: pickup ? `Javit ćemo ti se telefonom, WhatsAppom ili Viberom kad narudžba bude spremna za preuzimanje (${settings.deliveryDaysMin}–${settings.deliveryDaysMax} dana).`
      : `Očekivana dostava: ${settings.deliveryDaysMin}–${settings.deliveryDaysMax} dana (uračunata izrada svježeg putera).`,
    estimatedDeliveryDate: fmtDate(o.estimatedDeliveryDate), trackingNumber: o.trackingNumber || '—',
    customerNote: customerNote(o.note), adminLink: ADMIN_URL
  };
}
const fill = (text, v) => text.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in v ? String(v[k]) : m));

/** Tabela naručenih putera za HTML email: naziv, gramaža, količina i cijena. */
const ITEMS_MARK = '\u0000';
function itemsTable(items) {
  const cell = 'padding:10px 0;border-bottom:1px solid #eee3d8;vertical-align:top';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:15px;line-height:1.4">${items.map(i =>
    `<tr><td style="${cell}"><b>${esc(i.productName)}</b>${i.weightGrams ? `<br><span style="color:#8a7a6e;font-size:13px">tegla ${i.weightGrams} g</span>` : ''}</td><td style="${cell};padding-left:10px;padding-right:10px;text-align:center;white-space:nowrap">${i.quantity} kom</td><td style="${cell};text-align:right;white-space:nowrap">${km(i.unitPrice * i.quantity)}</td></tr>`).join('')}</table>`;
}
/** {{adminLink}}: u HTML emailu je dugme, u običnom tekstu link. */
const LINK_MARK = '\u0001';
const adminButton = color => `<a href="${ADMIN_URL}" style="display:inline-block;background:${color};color:#fff;font-weight:700;text-decoration:none;padding:14px 26px;border-radius:12px">Otvori narudžbe</a>`;
const LOGO = 'https://www.butteria.ba/img/logo.png';

function html(body, tpl, items) {
  const color = /^#[0-9a-f]{3,8}$/i.test(tpl.primary_color || '') ? tpl.primary_color : '#84461f';
  const logo = `<img src="${esc(/^https:\/\//.test(tpl.logo_url || '') ? tpl.logo_url : LOGO)}" alt="Butteria" height="48" style="height:48px;width:auto;margin-bottom:16px;font:700 26px Georgia,serif;color:${color}">`;
  const content = esc(body).replace(/\n/g, '<br>').replace(ITEMS_MARK, () => itemsTable(items || [])).replace(LINK_MARK, () => adminButton(color));
  return `<!doctype html><html><body style="margin:0;background:#f7f2ec;padding:24px;font-family:Arial,sans-serif;color:#2c2420">
<div style="max-width:560px;margin:auto;background:#fff;border-radius:14px;padding:28px;border-top:6px solid ${color}">${logo}
<div style="font-size:15px;line-height:1.6">${content}</div></div>
<p style="text-align:center;font-size:12px;color:#8a7a6e">Butteria · butteria.ba · +387 62 550 007</p></body></html>`;
}

let lastError = '';
const getLastError = () => lastError;
async function send(to, subject, text, tpl, htmlContent = html(text, tpl)) {
  const s = emailSettings();
  if (!s.isEnabled || !to) return false;
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: { name: s.senderName, email: s.senderEmail }, to: [{ email: to }], replyTo: s.replyToEmail ? { email: s.replyToEmail } : undefined, subject, textContent: text, htmlContent }),
    signal: AbortSignal.timeout(15000)
  });
  if (!r.ok) { const t = (await r.text()).slice(0, 300); lastError = `Brevo ${r.status}: ${t}`; console.error(lastError); return false; }
  lastError = '';
  return true;
}

/** Pošalji email iz predloška. to = null → na email radnje. Greške ne ruše narudžbu. */
async function sendTemplate(type, order, settings, to) {
  try {
    const { rows } = await query('select * from email_templates where template_type = $1', [type]);
    if (!rows[0]) return false;
    const v = values(order, settings);
    return await send(to, fill(rows[0].subject, v), fill(rows[0].body_text, v), rows[0], html(fill(rows[0].body_text, { ...v, items: ITEMS_MARK, adminLink: LINK_MARK }), rows[0], order.items));
  } catch (e) { lastError = 'Greška: ' + e.message; console.error('email', type, e.message); return false; }
}

const SAMPLE = {
  id: '1001', customerName: 'Amra Hodžić', customerEmail: 'amra@example.com', customerPhone: '061 234 567', deliveryMethod: 'post',
  address: 'Zmaja od Bosne 12', city: 'Sarajevo – Novo Sarajevo', postalCode: '71000', note: 'Zvono 3', weightGrams: 1700,
  items: [{ productName: 'Badem puter', weightGrams: 650, quantity: 1, unitPrice: 27.5 }, { productName: 'Kikiriki puter', weightGrams: 200, quantity: 2, unitPrice: 5.5 }],
  shippingPrice: 10, total: 48.5, estimatedDeliveryDate: null, trackingNumber: 'RR123456789BA'
};
module.exports = { TOKENS, emailSettings, sendTemplate, values, SAMPLE, send, getLastError, html, fill, ITEMS_MARK };
