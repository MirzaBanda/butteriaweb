import { Component, OnInit, inject } from '@angular/core';
import { DatumComponent } from './datum.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorText } from './api';
import { urlFor } from './config';
import {
  Customer, Invoice, InvoiceItem, InvoiceSettings, PriceItem, Purchase, Summary, Supplier,
  addDays, amountInWords, dmy, km, lineNet, numberFor, r2, today
} from './fakture';

type Sub = 'pregled'|'prodajne'|'ulazne'|'kupci'|'dobavljaci'|'cjenovnik'|'postavke';
interface InvoiceDraft { id:number|null; seq:number|null; customerId:number|null; buyerName:string; buyerAddress:string; buyerIdNumber:string; buyerPhone:string; issueDate:string; deliveryDate:string; shipMethod:string; shipDate:string; paymentMethod:string; paymentDays:number|null; dueDate:string; deliveryTerms:string; place:string; issuedBy:string; note:string; items:InvoiceItem[]; }
interface PurchaseDraft { id:number|null; supplierId:number|null; supplierName:string; number:string; issueDate:string; dueDate:string; amount:number|null; category:string; description:string; paymentMethod:string; status:'unpaid'|'paid'; paidDate:string; }

const FIN = '/api/admin/fin';
const yearStart = () => today().slice(0, 4) + '-01-01';
const blankItem = ():InvoiceItem => ({ priceItemId: null, code: '', barcode: '', name: '', unit: 'kom', quantity: 1, price: null, discount1: 0, discount2: 0 });
const blankCustomer = ():Customer => ({ id: 0, name: '', storeName: '', address: '', city: '', idNumber: '', phone: '', email: '', deliveryMethod: 'Brza pošta', paymentMethod: 'Žiralno', paymentDays: 15, discounts: {}, note: '', isActive: true });
const blankSupplier = ():Supplier => ({ id: 0, name: '', address: '', city: '', idNumber: '', phone: '', email: '', bankAccount: '', category: '', note: '', isActive: true });
const blankPurchase = ():PurchaseDraft => ({ id: null, supplierId: null, supplierName: '', number: '', issueDate: today(), dueDate: '', amount: null, category: 'Sirovine', description: '', paymentMethod: 'Žiralno', status: 'unpaid', paidDate: '' });

@Component({
  selector: 'app-fakture', standalone: true, imports: [CommonModule, FormsModule, DatumComponent],
  templateUrl: './fakture.component.html',
  styles: [`
:host{display:block;margin-top:18px}
.fk-sub{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}
.fk-sub button{padding:9px 14px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--ink);font-weight:600}
.fk-sub button.on{background:var(--brand,#84461f);border-color:var(--brand,#84461f);color:#fff}
.fk-row{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin-bottom:12px}
.fk-row label{display:grid;gap:4px;font-size:.85rem;color:var(--muted,#7a6a5c)}
.fk-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px 14px;margin-bottom:14px}
.fk-grid label{display:grid;gap:4px;font-size:.85rem;color:var(--muted,#7a6a5c)}
.fk-grid .wide{grid-column:1/-1}
input,select,textarea{padding:9px 10px;border:1px solid var(--line);border-radius:9px;background:#fff;color:var(--ink);width:100%}
textarea{min-height:70px}
.fk-btn{padding:9px 14px;border:1px solid var(--brand,#84461f);border-radius:10px;background:var(--brand,#84461f);color:#fff;font-weight:700}
.fk-btn.sec{background:#fff;color:var(--brand,#84461f)}
.fk-btn.sm{padding:5px 9px;font-size:.8rem;font-weight:600}
.fk-btn.danger{background:#fff;color:#a02424;border-color:#d8a5a5}
.fk-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
table{width:100%;border-collapse:collapse;font-size:.9rem}
th,td{padding:8px 6px;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle}
th{font-size:.75rem;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#7a6a5c)}
td.n,th.n{text-align:right;white-space:nowrap}
.fk-wrap{overflow-x:auto}
.fk-items input{padding:6px 7px}
.fk-items td{padding:4px}
.fk-items .q{width:80px}.fk-items .p{width:90px}.fk-items .d{width:70px}
.badge{display:inline-block;padding:3px 9px;border-radius:999px;font-size:.75rem;font-weight:700;background:#f3e6d6;color:#84461f}
.badge.paid{background:#dff0e4;color:#1f6b3a}.badge.late{background:#fbe1e1;color:#a02424}.badge.cancelled{background:#eee;color:#777;text-decoration:line-through}
.fk-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:18px}
.fk-card{padding:14px;border:1px solid var(--line);border-radius:14px;background:#fff}
.fk-card small{display:block;color:var(--muted,#7a6a5c);font-size:.78rem;text-transform:uppercase;letter-spacing:.05em}
.fk-sub{display:block;margin-top:4px;color:var(--muted,#7a6a5c);font-size:.78rem}
.fk-card b{display:block;font-size:1.45rem;margin-top:4px}
.fk-card.pos b{color:#1f6b3a}.fk-card.neg b{color:#a02424}
.fk-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px}
.fk-bar{height:8px;border-radius:4px;background:#c98b5a;min-width:2px}
.fk-bar.cost{background:#b9a99a}
.err{color:#a02424;margin:8px 0}.ok{color:#1f6b3a;margin:8px 0}.muted{color:var(--muted,#7a6a5c)}
.fk-total{display:flex;justify-content:flex-end;gap:16px;font-size:1.05rem;margin-top:8px}
h3{margin:18px 0 10px;font-size:1.2rem}
.late-text{color:#a02424;font-weight:600}
.disc{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px 14px}
.disc label{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:.85rem}
.disc input{width:80px}
.fk-ac{position:relative}
.fk-ac-list{position:absolute;left:0;right:0;top:100%;z-index:20;margin:4px 0 0;padding:6px;list-style:none;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 30px rgba(53,38,28,.14);max-height:280px;overflow:auto}
.fk-ac-list button{display:block;width:100%;text-align:left;border:0;background:transparent;padding:9px 10px;border-radius:8px;font-weight:600;color:var(--ink);cursor:pointer}
.fk-ac-list button.on,.fk-ac-list button:hover{background:#f3ece3}
.fk-ac-list small{font-weight:400;color:var(--muted,#7a6a5c)}
.fk-ac-hint{font-weight:600;color:#2f6b3a}.fk-ac-hint.new{color:#84461f}
/* ---------- faktura (A4) ---------- */
.inv{background:#fff;color:#111;font-family:Arial,Helvetica,sans-serif;font-size:11.5px;line-height:1.35;max-width:800px;margin:16px auto;padding:34px 38px;border:1px solid var(--line);box-shadow:0 4px 18px rgba(0,0,0,.06)}
.inv .iss{text-align:center;margin-bottom:22px}
.inv .iss b{font-size:14px}
.inv .top{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-bottom:14px}
.inv .kv{display:grid;grid-template-columns:auto 1fr;gap:2px 10px}
.inv .kv span:nth-child(odd){color:#444}
.inv .kv b{font-weight:700}
.inv h4{margin:0 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;border-bottom:1px solid #111;padding-bottom:3px}
.inv .ship{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin:10px 0 14px;padding:8px 0;border-top:1px solid #ccc;border-bottom:1px solid #ccc}
.inv table{font-size:11px}
.inv th{color:#111;font-size:10px;border-bottom:1.5px solid #111;padding:5px 4px;vertical-align:bottom}
.inv td{padding:5px 4px;border-bottom:1px solid #ddd}
.inv .sum{margin-left:auto;width:58%;margin-top:10px}
.inv .sum div{display:flex;justify-content:space-between;padding:3px 0}
.inv .sum .grand{border-top:1.5px solid #111;font-weight:700;font-size:13px;padding-top:5px}
.inv .words{margin-top:12px}
.inv .sign{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:46px}
.inv .sign div{border-top:1px solid #111;padding-top:4px;text-align:center}
.inv .note{margin-top:14px;white-space:pre-wrap}
.inv .mp{text-align:center;margin-top:8px;color:#444}
@media print{.inv{border:0;box-shadow:none;margin:0;padding:0;max-width:none}}
`]
})
export class FaktureComponent implements OnInit {
  private api = inject(ApiService);
  private http = inject(HttpClient);
  readonly dmy = dmy; readonly km = km; readonly lineNet = lineNet; readonly words = amountInWords;
  readonly shipMethods = ['Brza pošta', 'Lična isporuka', 'Pošta', 'Dostava našim vozilom'];
  readonly payMethods = ['Žiralno', 'Gotovinski', 'Kartica'];
  readonly todayStr = today();

  sub:Sub = 'pregled';
  busy = false; error = ''; notice = '';
  from = yearStart(); to = today();

  settings:InvoiceSettings|null = null;
  categories:string[] = [];
  customers:Customer[] = []; suppliers:Supplier[] = []; prices:PriceItem[] = [];
  invoices:Invoice[] = []; purchases:Purchase[] = []; summary:Summary|null = null;

  /* faktura u izradi / pregled za štampu */
  draft:InvoiceDraft|null = null;
  printInvoice:Invoice|null = null;
  invoiceFilter = '';
  /* ostale forme */
  customerDraft:Customer|null = null;
  supplierDraft:Supplier|null = null;
  purchaseDraft:PurchaseDraft|null = null;
  purchaseFile:File|null = null;
  priceDraft:PriceItem[] = [];

  ngOnInit() { void this.boot(); }

  private get<T>(path:string) { return firstValueFrom(this.api.get<T>(FIN + path)); }
  private range() { return '?from=' + this.from + '&to=' + this.to; }
  private async run(fn:() => Promise<void>, ok = '') {
    if (this.busy) return;
    this.busy = true; this.error = ''; this.notice = '';
    try { await fn(); if (ok) this.notice = ok; } catch (e) { this.error = errorText(e); } finally { this.busy = false; }
  }

  async boot() {
    await this.run(async () => {
      const [s, c, sp, p] = await Promise.all([this.get<InvoiceSettings>('/settings'), this.get<Customer[]>('/customers'), this.get<Supplier[]>('/suppliers'), this.get<PriceItem[]>('/prices')]);
      this.settings = s; this.categories = s.categories ?? []; this.customers = c; this.suppliers = sp; this.setPrices(p);
    });
    await this.open(this.sub);
  }
  private setPrices(p:PriceItem[]) { this.prices = p; this.priceDraft = p.map(x => ({ ...x })); }

  async open(s:Sub) {
    this.sub = s; this.error = ''; this.notice = '';
    if (s !== 'prodajne') { this.draft = null; this.printInvoice = null; }
    if (s === 'pregled') await this.run(async () => { this.summary = await this.loadSummary(); });
    if (s === 'prodajne') await this.loadInvoices();
    if (s === 'ulazne') await this.run(async () => { this.purchases = await this.get<Purchase[]>('/purchases' + this.range()); });
    if (s === 'kupci') await this.run(async () => { this.customers = await this.get<Customer[]>('/customers'); });
    if (s === 'dobavljaci') await this.run(async () => { this.suppliers = await this.get<Supplier[]>('/suppliers'); });
    if (s === 'cjenovnik') await this.run(async () => { this.setPrices(await this.get<PriceItem[]>('/prices')); });
  }
  reload() { void this.open(this.sub); }
  /** Pregled: fakture i troškovi sa servera podataka, a web prodaja iz završenih narudžbi shopa. */
  private async loadSummary():Promise<Summary> {
    const s = await this.get<Summary>('/summary' + this.range());
    try {
      const orders = await firstValueFrom(this.api.get<{status:string;createdAtUtc:string;total:number;shippingPrice?:number}[]>('/api/admin/shop/orders'));
      const web = new Map<string, number>();
      for (const o of orders) {
        if (o.status === 'Cancelled') continue;
        const day = new Date(o.createdAtUtc).toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' });
        if (day < this.from || day > this.to) continue;
        const k = day.slice(0, 7);
        web.set(k, (web.get(k) ?? 0) + (Number(o.total) || 0) - (Number(o.shippingPrice) || 0));
      }
      for (const [period, amount] of web) {
        const m = s.months.find(x => x.period === period);
        if (m) m.web = r2(amount); else s.months.push({ period, b2b: 0, web: r2(amount), costs: 0 });
      }
      s.months.sort((a, b) => a.period.localeCompare(b.period));
    } catch { /* bez web narudžbi */ }
    return s;
  }
  private async loadInvoices() { await this.run(async () => { this.invoices = await this.get<Invoice[]>('/invoices' + this.range()); }); }

  /* ---------- pomoćne za prikaz ---------- */
  get activeCustomers() { return this.customers.filter(c => c.isActive); }
  get activeSuppliers() { return this.suppliers.filter(s => s.isActive); }
  get activePrices() { return this.prices.filter(p => p.isActive && p.id !== null); }
  customerLabel(c:Customer) { return c.storeName && c.storeName !== c.name ? `${c.storeName} – ${c.name}` : c.name; }
  isLate(dueDate:string|null, status:string) { return status === 'unpaid' && !!dueDate && dueDate < this.todayStr; }
  statusText(i:{status:string;dueDate:string|null}) {
    if (i.status === 'paid') return 'Plaćeno';
    if (i.status === 'cancelled') return 'Stornirano';
    return this.isLate(i.dueDate, i.status) ? 'Kasni' : 'Neplaćeno';
  }
  statusClass(i:{status:string;dueDate:string|null}) { return i.status === 'paid' ? 'paid' : i.status === 'cancelled' ? 'cancelled' : this.isLate(i.dueDate, i.status) ? 'late' : ''; }
  get filteredInvoices() {
    const q = this.invoiceFilter.trim().toLocaleLowerCase('bs');
    return q ? this.invoices.filter(i => (i.number + ' ' + i.buyerName).toLocaleLowerCase('bs').includes(q)) : this.invoices;
  }
  get invoicesTotal() { return r2(this.filteredInvoices.filter(i => i.status !== 'cancelled').reduce((a, i) => a + i.total, 0)); }
  get invoicesUnpaid() { return r2(this.filteredInvoices.filter(i => i.status === 'unpaid').reduce((a, i) => a + i.total, 0)); }
  get purchasesTotal() { return r2(this.purchases.reduce((a, p) => a + p.amount, 0)); }
  get purchasesUnpaid() { return r2(this.purchases.filter(p => p.status === 'unpaid').reduce((a, p) => a + p.amount, 0)); }
  get perFirms() { return this.summary?.period ? this.summary.period.firms : this.sumB2b; }
  get perPeopleInv() { return this.summary?.period?.people ?? 0; }
  get perPeople() { return r2(this.perPeopleInv + this.sumWeb); }
  get sumB2b() { return r2((this.summary?.months ?? []).reduce((a, m) => a + m.b2b, 0)); }
  get sumWeb() { return r2((this.summary?.months ?? []).reduce((a, m) => a + m.web, 0)); }
  get sumCosts() { return r2((this.summary?.months ?? []).reduce((a, m) => a + m.costs, 0)); }
  get sumProfit() { return r2(this.sumB2b + this.sumWeb - this.sumCosts); }
  get sumReceivable() { return r2((this.summary?.receivables ?? []).reduce((a, i) => a + i.total, 0)); }
  get sumPayable() { return r2((this.summary?.payables ?? []).reduce((a, p) => a + p.amount, 0)); }
  get yearMax() { return Math.max(1, ...(this.summary?.years ?? []).map(y => y.b2b + y.web)); }
  yearGrowth(i:number) { const y = this.summary?.years ?? []; if (i < 1) return null; const a = y[i - 1].b2b + y[i - 1].web, b = y[i].b2b + y[i].web; return a > 0 ? Math.round((b - a) / a * 100) : null; }
  get monthMax() { return Math.max(1, ...(this.summary?.months ?? []).map(m => Math.max(m.b2b + m.web, m.costs))); }
  pct(x:number, max:number) { return Math.max(0, Math.min(100, (x / max) * 100)); }
  monthName(p:string) { const [y, m] = p.split('-'); return ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'][Number(m) - 1] + ' ' + y; }

  /* ---------- prodajne fakture ---------- */
  async newInvoice(customerId:number|null = null) {
    const s = this.settings;
    const d:InvoiceDraft = { id: null, seq: null, customerId: null, buyerName: '', buyerAddress: '', buyerIdNumber: '', buyerPhone: '',
      issueDate: today(), deliveryDate: today(), shipMethod: 'Brza pošta', shipDate: today(), paymentMethod: 'Žiralno', paymentDays: 15, dueDate: '',
      deliveryTerms: '', place: s?.place ?? 'Sarajevo', issuedBy: s?.issuedBy ?? '', note: '', items: [blankItem()] };
    this.sub = 'prodajne'; this.printInvoice = null; this.draft = d; this.error = ''; this.notice = '';
    try { const n = await this.get<{seq:number;number:string}>('/invoices/next-number?date=' + d.issueDate); d.seq = n.seq; } catch (e) { this.error = errorText(e); }
    if (customerId) this.pickCustomer(customerId);
    this.recalcDue();
    window.scrollTo({ top: 0 });
  }
  async editInvoice(i:Invoice) {
    await this.run(async () => {
      const f = await this.get<Invoice>('/invoices/' + i.id);
      this.printInvoice = null;
      this.draft = { id: f.id, seq: f.seq, customerId: f.customerId, buyerName: f.buyerName, buyerAddress: f.buyerAddress, buyerIdNumber: f.buyerIdNumber, buyerPhone: f.buyerPhone,
        issueDate: f.issueDate, deliveryDate: f.deliveryDate ?? '', shipMethod: f.shipMethod, shipDate: f.shipDate ?? '', paymentMethod: f.paymentMethod, paymentDays: f.paymentDays,
        dueDate: f.dueDate ?? '', deliveryTerms: f.deliveryTerms, place: f.place, issuedBy: f.issuedBy, note: f.note, items: (f.items ?? []).map(x => ({ ...x })) };
      window.scrollTo({ top: 0 });
    });
  }
  /** Kopija postojeće fakture (isti kupac i stavke) s novim brojem i današnjim datumom. */
  async copyInvoice(i:Invoice) {
    await this.run(async () => {
      const f = await this.get<Invoice>('/invoices/' + i.id);
      const n = await this.get<{seq:number;number:string}>('/invoices/next-number?date=' + today());
      this.printInvoice = null;
      this.draft = { id: null, seq: n.seq, customerId: f.customerId, buyerName: f.buyerName, buyerAddress: f.buyerAddress, buyerIdNumber: f.buyerIdNumber, buyerPhone: f.buyerPhone,
        issueDate: today(), deliveryDate: today(), shipMethod: f.shipMethod, shipDate: today(), paymentMethod: f.paymentMethod, paymentDays: f.paymentDays, dueDate: '',
        deliveryTerms: f.deliveryTerms, place: f.place, issuedBy: this.settings?.issuedBy || f.issuedBy, note: '', items: (f.items ?? []).map(x => ({ ...x })) };
      this.recalcDue();
      window.scrollTo({ top: 0 });
    });
  }
  pickCustomer(id:number|null) {
    const d = this.draft; if (!d) return;
    d.customerId = id;
    const c = this.customers.find(x => x.id === id);
    if (!c) return;
    d.buyerName = c.name;
    d.buyerAddress = [c.address, c.city].filter(Boolean).join(', ');
    d.buyerIdNumber = c.idNumber; d.buyerPhone = c.phone;
    if (c.deliveryMethod) d.shipMethod = c.deliveryMethod;
    if (c.paymentMethod) d.paymentMethod = c.paymentMethod;
    d.paymentDays = c.paymentDays;
    for (const it of d.items) if (it.priceItemId !== null) it.discount1 = c.discounts[String(it.priceItemId)] ?? 0;
    this.recalcDue();
  }
  pickPrice(it:InvoiceItem, id:number|null) {
    it.priceItemId = id;
    const p = this.prices.find(x => x.id === id);
    if (!p) return;
    it.name = p.name; it.code = p.code; it.unit = p.unit || 'kom'; it.price = p.price;
    const c = this.customers.find(x => x.id === this.draft?.customerId);
    it.discount1 = c ? (c.discounts[String(p.id)] ?? 0) : 0;
  }
  addItem() { this.draft?.items.push(blankItem()); }
  removeItem(i:number) { const d = this.draft; if (!d) return; d.items.splice(i, 1); if (!d.items.length) d.items.push(blankItem()); }
  moveItem(i:number, dir:-1|1) { const it = this.draft?.items; if (!it) return; const j = i + dir; if (j < 0 || j >= it.length) return; [it[i], it[j]] = [it[j], it[i]]; }
  recalcDue() { const d = this.draft; if (d && d.issueDate && d.paymentDays !== null && d.paymentDays >= 0) d.dueDate = addDays(d.issueDate, d.paymentDays); }
  draftNumber() { const d = this.draft; return d ? numberFor(d.seq, d.issueDate || today()) : ''; }
  draftTotal() { return r2((this.draft?.items ?? []).filter(i => i.name.trim()).reduce((a, i) => a + lineNet(i), 0)); }
  draftDiscount() { return r2((this.draft?.items ?? []).filter(i => i.name.trim()).reduce((a, i) => a + (i.quantity ?? 0) * (i.price ?? 0), 0) - this.draftTotal()); }
  cancelDraft() { this.draft = null; }
  async saveInvoice() {
    const d = this.draft; if (!d) return;
    const items = d.items.filter(i => i.name.trim());
    await this.run(async () => {
      const body = { ...d, items, deliveryDate: d.deliveryDate || null, shipDate: d.shipDate || null, dueDate: d.dueDate || null };
      const saved = await firstValueFrom(d.id ? this.api.put<Invoice>(FIN + '/invoices/' + d.id, body) : this.api.post<Invoice>(FIN + '/invoices', body));
      this.draft = null; this.printInvoice = saved;
      this.invoices = await this.get<Invoice[]>('/invoices' + this.range());
      window.scrollTo({ top: 0 });
    }, 'Faktura je sačuvana. Ispod je izgled za štampu.');
  }
  async showInvoice(i:Invoice) { await this.run(async () => { this.draft = null; this.printInvoice = await this.get<Invoice>('/invoices/' + i.id); window.scrollTo({ top: 0 }); }); }
  async setInvoiceStatus(i:Invoice, status:'unpaid'|'paid'|'cancelled') {
    if (status === 'cancelled' && !confirm('Stornirati fakturu ' + i.number + '? Ostaje u spisku, ali se ne računa u prodaju.')) return;
    let paidDate:string|null = null;
    if (status === 'paid') { paidDate = prompt('Datum uplate (GGGG-MM-DD):', today()); if (paidDate === null) return; }
    await this.run(async () => {
      const u = await firstValueFrom(this.api.patch<Invoice>(FIN + '/invoices/' + i.id + '/status', { status, paidDate }));
      this.invoices = this.invoices.map(x => x.id === u.id ? { ...u, items: undefined } : x);
      if (this.printInvoice?.id === u.id) this.printInvoice = u;
      if (this.summary) this.summary = await this.loadSummary();
    }, 'Status je promijenjen.');
  }
  async deleteInvoice(i:Invoice) {
    if (!confirm('Trajno obrisati fakturu ' + i.number + '? Ovo se ne može vratiti. Ako je faktura već poslana kupcu, bolje je stornirati je.')) return;
    await this.run(async () => {
      await firstValueFrom(this.api.delete(FIN + '/invoices/' + i.id));
      this.invoices = this.invoices.filter(x => x.id !== i.id);
      if (this.printInvoice?.id === i.id) this.printInvoice = null;
    }, 'Faktura je obrisana.');
  }
  printNow() {
    if (!this.printInvoice) return;
    const old = document.title;
    document.title = 'Faktura ' + this.printInvoice.number + ' ' + this.printInvoice.buyerName;
    document.body.classList.add('printing-invoice');
    try { window.print(); } finally { document.body.classList.remove('printing-invoice'); document.title = old; }
  }
  invoiceGross(i:Invoice) { return r2((i.items ?? []).reduce((a, x) => a + (x.quantity ?? 0) * (x.price ?? 0), 0)); }
  totalDiscountPct(x:InvoiceItem) { return r2((x.discount1 ?? 0) + (x.discount2 ?? 0)); }
  hasDiscount(i:Invoice) { return (i.items ?? []).some(x => (x.discount1 ?? 0) + (x.discount2 ?? 0) > 0); }

  /* ---------- kupci ---------- */
  editCustomer(c:Customer|null) { this.customerDraft = c ? { ...c, discounts: { ...c.discounts } } : blankCustomer(); window.scrollTo({ top: 0 }); }
  discountOf(id:number|null) { return id === null || !this.customerDraft ? null : (this.customerDraft.discounts[String(id)] ?? null); }
  setDiscount(id:number|null, v:number|null) {
    const c = this.customerDraft; if (!c || id === null) return;
    if (v === null || !(Number(v) > 0)) delete c.discounts[String(id)]; else c.discounts[String(id)] = Number(v);
  }
  async saveCustomer() {
    const c = this.customerDraft; if (!c) return;
    await this.run(async () => {
      await firstValueFrom(c.id ? this.api.put<Customer>(FIN + '/customers/' + c.id, c) : this.api.post<Customer>(FIN + '/customers', c));
      this.customerDraft = null; this.customers = await this.get<Customer[]>('/customers');
    }, 'Kupac je sačuvan.');
  }
  async deleteCustomer(c:Customer) {
    if (!confirm((c.invoiceCount ? 'Kupac ima fakture, pa će samo biti sakriven iz spiska. ' : 'Kupac će biti obrisan. ') + 'Nastaviti?')) return;
    await this.run(async () => { await firstValueFrom(this.api.delete(FIN + '/customers/' + c.id)); this.customerDraft = null; this.customers = await this.get<Customer[]>('/customers'); }, 'Gotovo.');
  }

  /* ---------- dobavljači ---------- */
  editSupplier(s:Supplier|null) { this.supplierDraft = s ? { ...s } : blankSupplier(); window.scrollTo({ top: 0 }); }
  async saveSupplier() {
    const s = this.supplierDraft; if (!s) return;
    await this.run(async () => {
      await firstValueFrom(s.id ? this.api.put<Supplier>(FIN + '/suppliers/' + s.id, s) : this.api.post<Supplier>(FIN + '/suppliers', s));
      this.supplierDraft = null; this.suppliers = await this.get<Supplier[]>('/suppliers');
    }, 'Dobavljač je sačuvan.');
  }
  async deleteSupplier(s:Supplier) {
    if (!confirm((s.purchaseCount ? 'Dobavljač ima ulazne fakture, pa će samo biti sakriven iz spiska. ' : 'Dobavljač će biti obrisan. ') + 'Nastaviti?')) return;
    await this.run(async () => { await firstValueFrom(this.api.delete(FIN + '/suppliers/' + s.id)); this.supplierDraft = null; this.suppliers = await this.get<Supplier[]>('/suppliers'); }, 'Gotovo.');
  }

  /* ---------- ulazne fakture ---------- */
  editPurchase(p:Purchase|null) {
    this.purchaseFile = null;
    this.purchaseDraft = p ? { id: p.id, supplierId: p.supplierId, supplierName: p.supplierName, number: p.number, issueDate: p.issueDate, dueDate: p.dueDate ?? '', amount: p.amount,
      category: p.category, description: p.description, paymentMethod: p.paymentMethod, status: p.status, paidDate: p.paidDate ?? '' } : blankPurchase();
    window.scrollTo({ top: 0 });
  }
  /* ---------- dobavljač: pretraga dok se kuca (bilo gdje u nazivu) ---------- */
  acOpen = false; acIndex = 0;
  private norm(x:string) { return x.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ''); }
  get supplierMatches():Supplier[] {
    const d = this.purchaseDraft; if (!d) return [];
    const q = this.norm(d.supplierName || '');
    const list = this.activeSuppliers.filter(s => !q || this.norm(s.name).includes(q));
    if (d.supplierId && list.length === 1 && list[0].id === d.supplierId) return [];
    return list.slice(0, 8);
  }
  supplierTyped() {
    const d = this.purchaseDraft; if (!d) return;
    const exact = this.activeSuppliers.find(s => this.norm(s.name) === this.norm(d.supplierName || ''));
    d.supplierId = exact ? exact.id : null;
    this.acOpen = true; this.acIndex = 0;
  }
  chooseSupplier(s:Supplier) { this.pickSupplier(s.id); this.acOpen = false; }
  acKey(e:KeyboardEvent) {
    const list = this.supplierMatches;
    if (e.key === 'ArrowDown') { e.preventDefault(); this.acOpen = true; this.acIndex = Math.min(this.acIndex + 1, list.length - 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.acIndex = Math.max(this.acIndex - 1, 0); }
    else if (e.key === 'Enter' && this.acOpen && list[this.acIndex]) { e.preventDefault(); this.chooseSupplier(list[this.acIndex]); }
    else if (e.key === 'Escape') this.acOpen = false;
  }
  pickSupplier(id:number|null) {
    const d = this.purchaseDraft; if (!d) return;
    d.supplierId = id;
    const s = this.suppliers.find(x => x.id === id);
    if (s) { d.supplierName = s.name; if (s.category && this.categories.includes(s.category)) d.category = s.category; }
  }
  selectFile(ev:Event) {
    const input = ev.target as HTMLInputElement; const f = input.files?.[0] ?? null;
    if (f && (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 5_500_000)) { this.error = 'Prilog mora biti PDF, JPG, PNG ili WEBP do 5 MB.'; input.value = ''; this.purchaseFile = null; return; }
    this.purchaseFile = f;
  }
  async savePurchase() {
    const d = this.purchaseDraft; if (!d) return;
    await this.run(async () => {
      const body = { ...d, dueDate: d.dueDate || null, paidDate: d.paidDate || null };
      const p = await firstValueFrom(d.id ? this.api.put<Purchase>(FIN + '/purchases/' + d.id, body) : this.api.post<Purchase>(FIN + '/purchases', body));
      if (!d.supplierId) this.suppliers = await this.get<Supplier[]>('/suppliers');
      if (this.purchaseFile) {
        const form = new FormData(); form.append('file', this.purchaseFile);
        await firstValueFrom(this.http.post<Purchase>(urlFor(FIN + '/purchases/' + p.id + '/file'), form, { headers: { 'x-file-name': encodeURIComponent(this.purchaseFile.name) } }));
      }
      this.purchaseDraft = null; this.purchaseFile = null;
      this.purchases = await this.get<Purchase[]>('/purchases' + this.range());
    }, 'Ulazna faktura je sačuvana.');
  }
  async togglePurchasePaid(p:Purchase) {
    let paidDate:string|null = null;
    if (p.status !== 'paid') { paidDate = prompt('Datum plaćanja (GGGG-MM-DD):', today()); if (paidDate === null) return; }
    await this.run(async () => {
      const u = await firstValueFrom(this.api.patch<Purchase>(FIN + '/purchases/' + p.id + '/status', { status: p.status === 'paid' ? 'unpaid' : 'paid', paidDate }));
      this.purchases = this.purchases.map(x => x.id === u.id ? u : x);
      if (this.summary) this.summary = await this.loadSummary();
    }, 'Status je promijenjen.');
  }
  async deletePurchase(p:Purchase) {
    if (!confirm('Trajno obrisati ulaznu fakturu ' + (p.number || '') + ' (' + p.supplierName + ')? Briše se i prilog. Ovo se ne može vratiti.')) return;
    await this.run(async () => { await firstValueFrom(this.api.delete(FIN + '/purchases/' + p.id)); this.purchases = this.purchases.filter(x => x.id !== p.id); this.purchaseDraft = null; }, 'Obrisano.');
  }
  /** Prilog se preuzima uz prijavu (nije javan), pa se otvara kao privremeni link. */
  async openFile(p:Purchase) {
    const w = window.open('', '_blank');
    try {
      const blob = await firstValueFrom(this.http.get(urlFor(FIN + '/purchases/' + p.id + '/file'), { responseType: 'blob' }));
      const url = URL.createObjectURL(blob);
      if (w) w.location.href = url; else window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) { w?.close(); this.error = errorText(e); }
  }

  /* ---------- cjenovnik ---------- */
  addPrice() { this.priceDraft.push({ id: null, name: '', code: '', unit: 'kom', price: null, isActive: true }); }
  removePrice(i:number) { this.priceDraft.splice(i, 1); }
  movePrice(i:number, dir:-1|1) { const j = i + dir; if (j < 0 || j >= this.priceDraft.length) return; [this.priceDraft[i], this.priceDraft[j]] = [this.priceDraft[j], this.priceDraft[i]]; }
  async savePrices() {
    await this.run(async () => {
      const items = this.priceDraft.filter(p => p.name.trim());
      this.setPrices(await firstValueFrom(this.api.put<PriceItem[]>(FIN + '/prices', { items })));
    }, 'Cjenovnik je sačuvan.');
  }

  /* ---------- postavke ---------- */
  async saveSettings() {
    const s = this.settings; if (!s) return;
    await this.run(async () => { const n = await firstValueFrom(this.api.put<InvoiceSettings>(FIN + '/settings', s)); this.settings = n; this.categories = n.categories ?? this.categories; }, 'Postavke fakture su sačuvane.');
  }
}
