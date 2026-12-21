import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorText } from './api';

export interface SiteReview { id:number; product:string; text:string; name:string; shortName:string; about:string; blocked:string|null; status:'new'|'published'|'rejected'; createdAt:string; decidedAt:string|null; }
type Filter = 'new'|'published'|'rejected'|'blocked';

/** Admin → Komentari: komentari kupaca s naslovne. Ništa se ne objavljuje dok se ne klikne Objavi. */
@Component({
  selector: 'app-komentari', standalone: true, imports: [CommonModule, FormsModule],
  template: `
<section class="panel no-print">
  <div class="km-head"><div><h2>Komentari kupaca</h2>
    <p class="muted">Komentar se pojavi na naslovnoj (Rekli su uz kašiku) tek kad kliknete <b>Objavi</b>. Prije objave možete ispraviti tekst. Na stranici se prikazuje skraćeno ime.</p></div>
    <button type="button" class="km-btn sec" (click)="load()">Osvježi ↻</button></div>
  <div class="km-tabs" role="tablist">
    <button type="button" *ngFor="let f of filters" [class.on]="filter===f.key" (click)="filter=f.key">{{f.label}} <span>{{count(f.key)}}</span></button>
  </div>
  <p class="message bad" *ngIf="error">{{error}}</p>
  <p class="muted" *ngIf="!busy && !shown.length">Nema komentara u ovoj grupi.</p>
  <article class="km-card" *ngFor="let r of shown">
    <div class="km-meta"><b>{{r.product}}</b><span>{{r.createdAt | date:'dd/MM/yyyy HH:mm'}}</span><span class="km-flag" *ngIf="r.blocked">Blokirano: {{r.blocked==='link'?'sadrži link':'psovka ili uvreda'}}</span></div>
    <ng-container *ngIf="edit[r.id] as e; else read">
      <label>Tekst<textarea [(ngModel)]="e.text" maxlength="220" rows="3"></textarea><small>{{e.text.length}}/220</small></label>
      <div class="km-two"><label>Ime i prezime<input [(ngModel)]="e.name" maxlength="60"></label><label>O sebi<input [(ngModel)]="e.about" maxlength="40"></label></div>
    </ng-container>
    <ng-template #read>
      <p class="km-text">„{{r.text}}“</p>
      <p class="km-who">{{r.name}} <small>(na stranici: {{r.shortName}})</small><span *ngIf="r.about"> · {{r.about}}</span></p>
    </ng-template>
    <div class="km-actions">
      <button type="button" class="km-btn" *ngIf="r.status!=='published'" [disabled]="busy" (click)="set(r,'published')">✓ Objavi</button>
      <button type="button" class="km-btn sec" *ngIf="r.status==='published'" [disabled]="busy" (click)="set(r,'new')">Skini sa stranice</button>
      <button type="button" class="km-btn sec" *ngIf="r.status!=='rejected'" [disabled]="busy" (click)="set(r,'rejected')">✕ Odbaci</button>
      <button type="button" class="km-btn sec" *ngIf="r.status==='rejected'" [disabled]="busy" (click)="set(r,'new')">Vrati na pregled</button>
      <button type="button" class="km-btn sec" *ngIf="!edit[r.id]" (click)="startEdit(r)">Uredi tekst</button>
      <button type="button" class="km-btn sec" *ngIf="edit[r.id]" (click)="saveEdit(r)">Sačuvaj izmjene</button>
      <button type="button" class="km-btn danger" [disabled]="busy" (click)="remove(r)">Obriši</button>
    </div>
  </article>
</section>`,
  styles: [`
:host{display:block;margin-top:18px}
.km-head{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}
.km-head h2{margin:0 0 4px}
.km-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}
.km-tabs button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:8px 14px;font-weight:600;color:var(--ink)}
.km-tabs button span{margin-left:4px;padding:1px 7px;border-radius:999px;background:#f3ece3;font-size:.8rem}
.km-tabs button.on{background:var(--brand,#84461f);border-color:var(--brand,#84461f);color:#fff}
.km-tabs button.on span{background:rgba(255,255,255,.22)}
.km-card{border:1px solid var(--line);border-radius:14px;background:#fff;padding:16px 18px;margin-bottom:12px}
.km-meta{display:flex;flex-wrap:wrap;gap:12px;align-items:center;font-size:.85rem;color:var(--muted,#7a6a5c)}
.km-meta b{color:var(--brand,#84461f)}
.km-flag{background:#fbe9e9;color:#a02424;border-radius:999px;padding:2px 10px;font-weight:700}
.km-text{margin:10px 0 6px;font-size:1.05rem;line-height:1.5}
.km-who{margin:0;font-weight:700}.km-who small{font-weight:400;color:var(--muted,#7a6a5c)}
label{display:grid;gap:4px;font-size:.85rem;color:var(--muted,#7a6a5c);margin-top:10px}
input,textarea{padding:9px 10px;border:1px solid var(--line);border-radius:9px;background:#fff;color:var(--ink);width:100%;font:inherit}
.km-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.km-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.km-btn{padding:8px 14px;border:1px solid var(--brand,#84461f);border-radius:10px;background:var(--brand,#84461f);color:#fff;font-weight:700}
.km-btn.sec{background:#fff;color:var(--brand,#84461f)}
.km-btn.danger{background:#fff;color:#a02424;border-color:#d8a5a5}
.km-btn:disabled{opacity:.5}
`]
})
export class KomentariComponent implements OnInit {
  private api = inject(ApiService);
  list: SiteReview[] = []; filter: Filter = 'new'; busy = false; error = '';
  edit: Record<number, { text:string; name:string; about:string }> = {};
  readonly filters: { key:Filter; label:string }[] = [
    { key: 'new', label: 'Novi' }, { key: 'published', label: 'Objavljeni' }, { key: 'rejected', label: 'Odbačeni' }, { key: 'blocked', label: 'Blokirani (psovke/linkovi)' }];

  ngOnInit() { this.load(); }
  private inGroup(r:SiteReview, f:Filter) { return f === 'blocked' ? !!r.blocked && r.status === 'new' : r.status === f && !(f === 'new' && r.blocked); }
  count(f:Filter) { return this.list.filter(r => this.inGroup(r, f)).length; }
  get shown() { return this.list.filter(r => this.inGroup(r, this.filter)); }

  async load() {
    this.busy = true; this.error = '';
    try { this.list = await firstValueFrom(this.api.get<SiteReview[]>('/api/admin/reviews')); }
    catch (e) { this.error = errorText(e); } finally { this.busy = false; }
  }
  private replace(r:SiteReview) { this.list = this.list.map(x => x.id === r.id ? r : x); }
  async set(r:SiteReview, status:SiteReview['status']) {
    this.busy = true; this.error = '';
    const e = this.edit[r.id];
    try { this.replace(await firstValueFrom(this.api.put<SiteReview>('/api/admin/reviews/' + r.id, { status, ...(e ?? {}) }))); delete this.edit[r.id]; }
    catch (err) { this.error = errorText(err); } finally { this.busy = false; }
  }
  startEdit(r:SiteReview) { this.edit[r.id] = { text: r.text, name: r.name, about: r.about }; }
  async saveEdit(r:SiteReview) { await this.set(r, r.status); }
  async remove(r:SiteReview) {
    if (!confirm('Trajno obrisati ovaj komentar?')) return;
    this.busy = true; this.error = '';
    try { await firstValueFrom(this.api.delete('/api/admin/reviews/' + r.id)); this.list = this.list.filter(x => x.id !== r.id); }
    catch (e) { this.error = errorText(e); } finally { this.busy = false; }
  }
}
