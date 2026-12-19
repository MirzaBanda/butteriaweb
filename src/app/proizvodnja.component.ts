import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorText } from './api';
import { RAW_RECIPES } from './sirovine';
import { plain } from './municipalities';
import { butterColor } from './colors';
import { Customer, PriceItem, dmy, today } from './fakture';

interface WebItem { productName:string; quantity:number; unitPrice:number; weightGrams?:number|null; }
interface WebOrder { id:string; customerName:string; customerPhone:string; address:string; city?:string; note?:string; status:string; createdAtUtc:string; items:WebItem[]; }
interface Product { id:string; name:string; price:number; weightGrams?:number|null; }
interface StoreItem { priceItemId:number|null; name:string; quantity:number|null; }
interface StoreOrder { id:number; customerId:number|null; customerName:string; dueDate:string|null; note:string; items:StoreItem[]; status:'open'|'done'; doneAt?:string|null; createdAt?:string; }
interface StoreDraft { id:number|null; customerId:number|null; customerName:string; dueDate:string; note:string; items:StoreItem[]; }
/** Jedna stavka za proizvodnju, bez obzira odakle dolazi. */
interface Line { flavor:string; grams:number; quantity:number; }
interface Source { key:string; kind:'web'|'store'; title:string; sub:string; date:string; parcel:boolean; lines:Line[]; }
interface FlavorRow { name:string; bySize:Record<string,number>; kg:number; webKg:number; storeKg:number; }

const SIZE_RE = /(\d+(?:[.,]\d+)?)\s*(kg|g)\b/i;
/** Naziv okusa bez gramaže: "Kikiriki puter 200 g" → "Kikiriki puter". */
const flavorOf = (name:string) => name.replace(SIZE_RE, '').replace(/\s{2,}/g, ' ').replace(/[\s–-]+$/, '').trim();
const gramsFromName = (name:string):number|null => {
  const m = SIZE_RE.exec(name); if (!m) return null;
  const n = Number(m[1].replace(',', '.'));
  return m[2].toLowerCase() === 'kg' ? Math.round(n * 1000) : Math.round(n);
};
const sizeLabel = (g:number) => g >= 1000 ? (g / 1000).toString().replace('.', ',') + ' kg' : g + ' g';
const KALO_KEY = 'butteria-kalo';

@Component({
  selector: 'app-proizvodnja', standalone: true, imports: [CommonModule, FormsModule],
  templateUrl: './proizvodnja.component.html',
  styles: [`
:host{display:block;margin-top:18px}
.pr-row{display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin-bottom:12px}
.pr-row label{display:grid;gap:4px;font-size:.85rem;color:var(--muted,#7a6a5c)}
.pr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px 14px;margin-bottom:12px}
.pr-grid label{display:grid;gap:4px;font-size:.85rem;color:var(--muted,#7a6a5c)}
input,select,textarea{padding:9px 10px;border:1px solid var(--line);border-radius:9px;background:#fff;color:var(--ink);width:100%}
input[type=checkbox]{width:auto}
.pr-btn{padding:9px 14px;border:1px solid var(--brand,#84461f);border-radius:10px;background:var(--brand,#84461f);color:#fff;font-weight:700}
.pr-btn.sec{background:#fff;color:var(--brand,#84461f)}
.pr-btn.sm{padding:5px 9px;font-size:.8rem;font-weight:600}
.pr-btn.danger{background:#fff;color:#a02424;border-color:#d8a5a5}
.pr-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
table{width:100%;border-collapse:collapse;font-size:.92rem}
th,td{padding:8px 6px;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle}
th{font-size:.75rem;text-transform:uppercase;letter-spacing:.04em;color:var(--muted,#7a6a5c)}
td.n,th.n{text-align:right;white-space:nowrap}
tr.grand td{font-weight:700;border-top:2px solid var(--ink)}
.pr-wrap{overflow-x:auto}
.pr-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:16px}
.pr-card{padding:14px;border:1px solid var(--line);border-radius:14px;background:#fff}
.pr-card small{display:block;color:var(--muted,#7a6a5c);font-size:.78rem;text-transform:uppercase;letter-spacing:.05em}
.pr-card b{display:block;font-size:1.45rem;margin-top:4px}
.pr-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}
.pr-box{padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:#fff}
.pr-box h4{margin:0 0 8px}
.between{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dashed var(--line)}
.dot{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:7px;vertical-align:-1px}
.src{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px solid var(--line)}
.src.off{opacity:.45}
.src .who{flex:1}
.src small{color:var(--muted,#7a6a5c)}
.tag{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.72rem;font-weight:700;background:#f3e6d6;color:#84461f;margin-right:6px}
.tag.store{background:#e3ecf6;color:#24507a}
.late{color:#a02424;font-weight:600}
.err{color:#a02424}.ok{color:#1f6b3a}.muted{color:var(--muted,#7a6a5c)}
h3{margin:20px 0 10px;font-size:1.2rem}
.pr-items td{padding:4px}
@media print{.pr-np{display:none!important}.pr-box,.pr-card{border:1px solid #bbb}:host{margin:0}}
`]
})
export class ProizvodnjaComponent implements OnInit {
  private api = inject(ApiService);
  readonly dmy = dmy; readonly sizeLabel = sizeLabel; readonly color = butterColor;
  readonly todayStr = today();

  busy = false; error = ''; notice = '';
  webOrders:WebOrder[] = []; storeOrders:StoreOrder[] = [];
  products:Product[] = []; customers:Customer[] = []; prices:PriceItem[] = [];
  showDone = false;
  /** Izvori koje je korisnik isključio iz plana (ključ izvora). */
  excluded = new Set<string>();
  kalo = 0;
  draft:StoreDraft|null = null;

  /* izračunato */
  sources:Source[] = [];
  rows:FlavorRow[] = []; sizes:number[] = [];
  raw:{name:string;kg:number}[] = []; missing:string[] = [];

  ngOnInit() {
    try { const k = Number(localStorage.getItem(KALO_KEY)); if (Number.isFinite(k) && k >= 0 && k < 60) this.kalo = k; } catch { /* nema pohrane */ }
    void this.load();
  }

  async load() {
    if (this.busy) return;
    this.busy = true; this.error = '';
    try {
      const [orders, products, store] = await Promise.all([
        firstValueFrom(this.api.get<WebOrder[]>('/api/admin/shop/orders')),
        firstValueFrom(this.api.get<Product[]>('/api/admin/shop/products')),
        firstValueFrom(this.api.get<StoreOrder[]>('/api/admin/prod/store-orders' + (this.showDone ? '?all=1' : '')))
      ]);
      this.products = products; this.storeOrders = store;
      const open = orders.filter(o => o.status === 'New');
      // Lista narudžbi ne mora imati stavke – dopuni ih iz detalja.
      const full:WebOrder[] = [];
      for (let i = 0; i < open.length; i += 6) {
        full.push(...await Promise.all(open.slice(i, i + 6).map(async o => {
          if (o.items?.length) return o;
          try { return await firstValueFrom(this.api.get<WebOrder>('/api/admin/shop/orders/' + o.id)); } catch { return o; }
        })));
      }
      this.webOrders = full.sort((a, b) => a.createdAtUtc.localeCompare(b.createdAtUtc));
      // Kupci i cjenovnik iz Faktura (za narudžbe radnji). Ako nisu dostupni, plan i dalje radi.
      try {
        const [c, p] = await Promise.all([firstValueFrom(this.api.get<Customer[]>('/api/admin/fin/customers')), firstValueFrom(this.api.get<PriceItem[]>('/api/admin/fin/prices'))]);
        this.customers = c.filter(x => x.isActive); this.prices = p.filter(x => x.isActive && x.id !== null);
      } catch { /* bez faktura */ }
      this.compute();
    } catch (e) { this.error = errorText(e); } finally { this.busy = false; }
  }

  /** Gramaža web stavke: iz podatka, iz naziva ili po cijeni najbližeg proizvoda istog naziva. */
  private webGrams(it:WebItem):number {
    if (it.weightGrams && it.weightGrams > 0) return it.weightGrams;
    const g = gramsFromName(it.productName); if (g) return g;
    const n = plain(flavorOf(it.productName));
    const same = this.products.filter(p => plain(flavorOf(p.name)) === n);
    if (!same.length) return 200;
    const best = same.reduce((a, b) => Math.abs(b.price - it.unitPrice) < Math.abs(a.price - it.unitPrice) ? b : a);
    return best.weightGrams && best.weightGrams > 0 ? best.weightGrams : 200;
  }
  private storeGrams(it:StoreItem):number { return gramsFromName(it.name) ?? 200; }

  compute() {
    const src:Source[] = [];
    for (const o of this.webOrders) {
      const pickup = /^LIČNO PREUZIMANJE/i.test(o.address || '');
      src.push({ key: 'w' + o.id, kind: 'web', title: o.customerName, sub: pickup ? 'Lično preuzimanje' : [o.address?.split('\n')[0], o.city].filter(Boolean).join(', '),
        date: o.createdAtUtc.slice(0, 10), parcel: !pickup,
        lines: (o.items ?? []).map(it => ({ flavor: flavorOf(it.productName), grams: this.webGrams(it), quantity: it.quantity })) });
    }
    for (const s of this.storeOrders.filter(x => x.status === 'open')) {
      src.push({ key: 's' + s.id, kind: 'store', title: s.customerName, sub: s.note, date: s.dueDate ?? '', parcel: false,
        lines: s.items.map(it => ({ flavor: flavorOf(it.name), grams: this.storeGrams(it), quantity: it.quantity ?? 0 })) });
    }
    this.sources = src;
    const m = new Map<string, FlavorRow>(), sizes = new Set<number>();
    for (const s of src) {
      if (this.excluded.has(s.key)) continue;
      for (const l of s.lines) {
        const k = plain(l.flavor);
        const r = m.get(k) ?? { name: l.flavor, bySize: {}, kg: 0, webKg: 0, storeKg: 0 };
        r.bySize[String(l.grams)] = (r.bySize[String(l.grams)] ?? 0) + l.quantity;
        const kg = l.quantity * l.grams / 1000;
        r.kg += kg; if (s.kind === 'web') r.webKg += kg; else r.storeKg += kg;
        sizes.add(l.grams); m.set(k, r);
      }
    }
    this.rows = [...m.values()].sort((a, b) => b.kg - a.kg);
    this.sizes = [...sizes].sort((a, b) => a - b);
    const raw = new Map<string, number>(); this.missing = [];
    const loss = Math.min(Math.max(this.kalo, 0), 59) / 100;
    for (const r of this.rows) {
      const n = plain(r.name), rec = RAW_RECIPES.find(x => x.keys.some(k => n.includes(k)));
      if (!rec?.parts) { this.missing.push(r.name); continue; }
      for (const p of rec.parts) raw.set(p.name, (raw.get(p.name) ?? 0) + r.kg * p.pct / 100 / (1 - loss));
    }
    this.raw = [...raw.entries()].map(([name, kg]) => ({ name, kg })).sort((a, b) => b.kg - a.kg);
  }

  /* ---------- prikaz ---------- */
  count(r:FlavorRow, g:number) { return r.bySize[String(g)] ?? 0; }
  sizeTotal(g:number) { return this.rows.reduce((a, r) => a + this.count(r, g), 0); }
  get totalKg() { return this.rows.reduce((a, r) => a + r.kg, 0); }
  get totalJars() { return this.sizes.reduce((a, g) => a + this.sizeTotal(g), 0); }
  get included() { return this.sources.filter(s => !this.excluded.has(s.key)); }
  get parcels() { return this.included.filter(s => s.parcel).length; }
  get pickups() { return this.included.filter(s => s.kind === 'web' && !s.parcel).length; }
  get storeDeliveries() { return this.included.filter(s => s.kind === 'store').length; }
  toggle(s:Source) { if (this.excluded.has(s.key)) this.excluded.delete(s.key); else this.excluded.add(s.key); this.compute(); }
  setAll(on:boolean) { this.excluded = on ? new Set() : new Set(this.sources.map(s => s.key)); this.compute(); }
  linesText(s:Source) { return s.lines.map(l => `${l.quantity}× ${l.flavor} ${sizeLabel(l.grams)}`).join(', '); }
  saveKalo() { try { localStorage.setItem(KALO_KEY, String(this.kalo || 0)); } catch { /* nema pohrane */ } this.compute(); }
  isLate(d:string|null) { return !!d && d < this.todayStr; }
  print() {
    document.body.classList.add('printing-production');
    try { window.print(); } finally { document.body.classList.remove('printing-production'); }
  }

  /* ---------- narudžbe radnji ---------- */
  newStore() { this.draft = { id: null, customerId: null, customerName: '', dueDate: '', note: '', items: [{ priceItemId: null, name: '', quantity: 1 }] }; }
  editStore(s:StoreOrder) { this.draft = { id: s.id, customerId: s.customerId, customerName: s.customerName, dueDate: s.dueDate ?? '', note: s.note, items: s.items.map(i => ({ ...i })) }; }
  pickCustomer(id:number|null) {
    const d = this.draft; if (!d) return;
    d.customerId = id;
    const c = this.customers.find(x => x.id === id);
    if (c) d.customerName = c.storeName || c.name;
  }
  pickPrice(it:StoreItem, id:number|null) { it.priceItemId = id; const p = this.prices.find(x => x.id === id); if (p) it.name = p.name; }
  addLine() { this.draft?.items.push({ priceItemId: null, name: '', quantity: 1 }); }
  removeLine(i:number) { const d = this.draft; if (!d) return; d.items.splice(i, 1); if (!d.items.length) this.addLine(); }
  async saveStore() {
    const d = this.draft; if (!d || this.busy) return;
    this.busy = true; this.error = ''; this.notice = '';
    try {
      const body = { ...d, dueDate: d.dueDate || null, items: d.items.filter(i => i.name.trim()) };
      await firstValueFrom(d.id ? this.api.put<StoreOrder>('/api/admin/prod/store-orders/' + d.id, body) : this.api.post<StoreOrder>('/api/admin/prod/store-orders', body));
      this.draft = null; this.notice = 'Narudžba radnje je sačuvana.';
    } catch (e) { this.error = errorText(e); } finally { this.busy = false; }
    if (!this.draft) await this.load();
  }
  async setStoreStatus(s:StoreOrder, status:'open'|'done') {
    if (this.busy) return;
    this.busy = true; this.error = '';
    try { await firstValueFrom(this.api.patch<StoreOrder>('/api/admin/prod/store-orders/' + s.id + '/status', { status })); this.notice = status === 'done' ? 'Označeno kao napravljeno.' : 'Vraćeno u plan.'; }
    catch (e) { this.error = errorText(e); } finally { this.busy = false; }
    await this.load();
  }
  async deleteStore(s:StoreOrder) {
    if (!confirm('Obrisati narudžbu radnje ' + s.customerName + '? Ovo se ne može vratiti.') || this.busy) return;
    this.busy = true; this.error = '';
    try { await firstValueFrom(this.api.delete('/api/admin/prod/store-orders/' + s.id)); } catch (e) { this.error = errorText(e); } finally { this.busy = false; }
    await this.load();
  }
  storeText(s:StoreOrder) { return s.items.map(i => `${i.quantity}× ${i.name}`).join(', '); }
}
