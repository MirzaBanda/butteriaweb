import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorText } from './api';
import { RAW_RECIPES } from './sirovine';
import { plain } from './municipalities';
import { butterColor } from './colors';
import { dmy, today } from './fakture';
import { StoreItem, StoreOrder } from './narudzbe-radnji.component';

interface WebItem { productName:string; quantity:number; unitPrice:number; weightGrams?:number|null; }
interface WebOrder { id:string; customerName:string; customerPhone:string; address:string; city?:string; note?:string; status:string; createdAtUtc:string; items:WebItem[]; }
interface Product { id:string; name:string; price:number; weightGrams?:number|null; }
/** Jedna stavka za proizvodnju, bez obzira odakle dolazi. */
interface Line { flavor:string; grams:number; quantity:number; }
interface Source { key:string; kind:'web'|'store'; title:string; sub:string; date:string; parcel:boolean; lines:Line[]; }
export interface RecipePart { name:string; grams:number|null; }
export interface Recipe { id:number; name:string; keys:string; parts:RecipePart[]; note:string; }
interface RecipeDraft { id:number|null; name:string; keys:string; parts:RecipePart[]; note:string; }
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
.pr-todo td{font-size:1rem;padding:10px 6px}.pr-todo td.n b{font-size:1.15rem}
@media print{.pr-np{display:none!important}.pr-box,.pr-card{border:1px solid #bbb}:host{margin:0}}
`]
})
export class ProizvodnjaComponent implements OnInit {
  private api = inject(ApiService);
  readonly dmy = dmy; readonly sizeLabel = sizeLabel; readonly color = butterColor;
  readonly todayStr = today();

  busy = false; error = ''; notice = '';
  webOrders:WebOrder[] = []; storeOrders:StoreOrder[] = [];
  products:Product[] = [];
  storeError = '';
  recipes:Recipe[] = []; recipeError = ''; recipeDraft:RecipeDraft|null = null; showRecipes = false;
  /** Izvori koje je korisnik isključio iz plana (ključ izvora). */
  excluded = new Set<string>();
  kalo = 0;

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
      const [orders, products] = await Promise.all([
        firstValueFrom(this.api.get<WebOrder[]>('/api/admin/shop/orders')),
        firstValueFrom(this.api.get<Product[]>('/api/admin/shop/products'))
      ]);
      this.products = products;
      // Narudžbe radnji idu posebno: ako ih server nema, plan i dalje pokazuje web narudžbe.
      this.storeError = '';
      try { this.storeOrders = await firstValueFrom(this.api.get<StoreOrder[]>('/api/admin/prod/store-orders')); }
      catch (e) { this.storeOrders = []; this.storeError = errorText(e); }
      // Recepture mješavina su samo u bazi (povjerljivo); bez njih se koriste čisti puteri iz sirovine.ts.
      this.recipeError = '';
      try { this.recipes = await firstValueFrom(this.api.get<Recipe[]>('/api/admin/prod/recipes')); }
      catch (e) { this.recipes = []; this.recipeError = errorText(e); }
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
      const parts = this.partsFor(r.name);
      if (!parts) { this.missing.push(r.name); continue; }
      for (const p of parts) raw.set(p.name, (raw.get(p.name) ?? 0) + r.kg * p.pct / 100 / (1 - loss));
    }
    this.raw = [...raw.entries()].map(([name, kg]) => ({ name, kg })).sort((a, b) => b.kg - a.kg);
  }

  /** Receptura iz baze (sve riječi iz "keys" moraju biti u nazivu), a ako je nema – iz sirovine.ts. */
  recipeFor(name:string):Recipe|undefined {
    const n = plain(name);
    return this.recipes
      .map(r => ({ r, keys: r.keys.split(/[,\s]+/).map(k => plain(k)).filter(Boolean) }))
      .filter(x => x.keys.length && x.keys.every(k => n.includes(k)))
      .sort((a, b) => b.keys.length - a.keys.length)[0]?.r;
  }
  private partsFor(name:string):{name:string;pct:number}[]|null {
    const rec = this.recipeFor(name);
    if (rec) { const t = this.recipeTotal(rec); return t > 0 ? rec.parts.map(p => ({ name: p.name, pct: (p.grams ?? 0) / t * 100 })) : null; }
    const n = plain(name), raw = RAW_RECIPES.find(x => x.keys.some(k => n.includes(k)));
    return raw?.parts ?? null;
  }

  /* ---------- recepture ---------- */
  recipeTotal(r:{parts:RecipePart[]}) { return r.parts.reduce((a, p) => a + (Number(p.grams) || 0), 0); }
  perJar(r:{parts:RecipePart[]}, p:RecipePart, jar:number) { const t = this.recipeTotal(r); return t > 0 ? (Number(p.grams) || 0) / t * jar : 0; }
  pctOf(r:{parts:RecipePart[]}, p:RecipePart) { const t = this.recipeTotal(r); return t > 0 ? (Number(p.grams) || 0) / t * 100 : 0; }
  newRecipe() { this.recipeDraft = { id: null, name: '', keys: '', parts: [{ name: '', grams: null }], note: '' }; }
  editRecipe(r:Recipe) { this.recipeDraft = { id: r.id, name: r.name, keys: r.keys, parts: r.parts.map(p => ({ ...p })), note: r.note }; }
  addPart() { this.recipeDraft?.parts.push({ name: '', grams: null }); }
  removePart(i:number) { const d = this.recipeDraft; if (!d) return; d.parts.splice(i, 1); if (!d.parts.length) this.addPart(); }
  async saveRecipe() {
    const d = this.recipeDraft; if (!d || this.busy) return;
    this.busy = true; this.error = ''; this.notice = '';
    try {
      const body = { ...d, parts: d.parts.filter(p => p.name.trim()) };
      await firstValueFrom(d.id ? this.api.put<Recipe>('/api/admin/prod/recipes/' + d.id, body) : this.api.post<Recipe>('/api/admin/prod/recipes', body));
      this.recipes = await firstValueFrom(this.api.get<Recipe[]>('/api/admin/prod/recipes'));
      this.recipeDraft = null; this.notice = 'Receptura je sačuvana.'; this.compute();
    } catch (e) { this.error = errorText(e); } finally { this.busy = false; }
  }
  deleteDraft() { const id = this.recipeDraft?.id; const r = this.recipes.find(x => x.id === id); if (r) void this.deleteRecipe(r); }
  async deleteRecipe(r:Recipe) {
    if (!confirm('Obrisati recepturu ' + r.name + '? Ovo se ne može vratiti.') || this.busy) return;
    this.busy = true; this.error = '';
    try { await firstValueFrom(this.api.delete('/api/admin/prod/recipes/' + r.id)); this.recipes = this.recipes.filter(x => x.id !== r.id); this.recipeDraft = null; this.compute(); }
    catch (e) { this.error = errorText(e); } finally { this.busy = false; }
  }

  /* ---------- prikaz ---------- */
  count(r:FlavorRow, g:number) { return r.bySize[String(g)] ?? 0; }
  sizeTotal(g:number) { return this.rows.reduce((a, r) => a + this.count(r, g), 0); }
  /** Jednostavan spisak: puter, tegla, komada (sortirano po puteru pa po tegli). */
  get todo() { return this.rows.flatMap(r => this.sizes.filter(g => this.count(r, g) > 0).map(g => ({ name: r.name, grams: g, count: this.count(r, g) }))); }
  jarWord(n:number) { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? 'tegla' : d >= 2 && d <= 4 && (h < 12 || h > 14) ? 'tegle' : 'tegli'; }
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
}
