import { Component, OnInit, inject } from '@angular/core';
import { DatumComponent } from './datum.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorText } from './api';
import { Customer, PriceItem, dmy, today } from './fakture';

export interface StoreItem { priceItemId:number|null; name:string; quantity:number|null; }
export interface StoreOrder { id:number; customerId:number|null; customerName:string; dueDate:string|null; note:string; items:StoreItem[]; status:'open'|'done'; doneAt?:string|null; createdAt?:string; }
interface StoreDraft { id:number|null; customerId:number|null; customerName:string; dueDate:string; note:string; items:StoreItem[]; }

/** Narudžbe radnji (tab Narudžbe). Otvorene narudžbe ulaze u plan u tabu Proizvodnja. */
@Component({
  selector: 'app-narudzbe-radnji', standalone: true, imports: [CommonModule, FormsModule, DatumComponent],
  templateUrl: './narudzbe-radnji.component.html',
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
export class NarudzbeRadnjiComponent implements OnInit {
  private api = inject(ApiService);
  readonly dmy = dmy; readonly todayStr = today();
  busy = false; error = ''; notice = '';
  storeOrders:StoreOrder[] = []; customers:Customer[] = []; prices:PriceItem[] = [];
  showDone = false;
  draft:StoreDraft|null = null;

  ngOnInit() { void this.boot(); }
  private async boot() {
    try {
      const [c, p] = await Promise.all([firstValueFrom(this.api.get<Customer[]>('/api/admin/fin/customers')), firstValueFrom(this.api.get<PriceItem[]>('/api/admin/fin/prices'))]);
      this.customers = c.filter(x => x.isActive); this.prices = p.filter(x => x.isActive && x.id !== null);
    } catch { /* bez kupaca i cjenovnika: naziv i puter se upisuju ručno */ }
    await this.loadOrders();
  }
  async loadOrders() {
    this.error = '';
    try { this.storeOrders = await firstValueFrom(this.api.get<StoreOrder[]>('/api/admin/prod/store-orders' + (this.showDone ? '?all=1' : ''))); }
    catch (e) { this.error = errorText(e); }
  }
  isLate(d:string|null) { return !!d && d < this.todayStr; }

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
    if (!this.draft) await this.loadOrders();
  }
  async setStoreStatus(s:StoreOrder, status:'open'|'done') {
    if (this.busy) return;
    this.busy = true; this.error = '';
    try { await firstValueFrom(this.api.patch<StoreOrder>('/api/admin/prod/store-orders/' + s.id + '/status', { status })); this.notice = status === 'done' ? 'Označeno kao napravljeno.' : 'Vraćeno u plan.'; }
    catch (e) { this.error = errorText(e); } finally { this.busy = false; }
    await this.loadOrders();
  }
  async deleteStore(s:StoreOrder) {
    if (!confirm('Obrisati narudžbu radnje ' + s.customerName + '? Ovo se ne može vratiti.') || this.busy) return;
    this.busy = true; this.error = '';
    try { await firstValueFrom(this.api.delete('/api/admin/prod/store-orders/' + s.id)); } catch (e) { this.error = errorText(e); } finally { this.busy = false; }
    await this.loadOrders();
  }
  storeText(s:StoreOrder) { return s.items.map(i => `${i.quantity}× ${i.name}`).join(', '); }
}
