import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorText } from './api';
import { urlFor } from './config';

/* Prenos podataka na vlastiti server:
   1) na starom serveru (butteria.ba) "Izvezi sve podatke" preuzme jedan JSON fajl,
   2) na novom serveru (…onrender.com) "Uvezi fajl" ga učita. */
@Component({
  selector: 'app-prenos', standalone: true, imports: [CommonModule],
  template: `
<section class="panel no-print" style="margin-top:18px">
  <h2>Prenos podataka na novi server</h2>
  <p class="muted">1) Na starom serveru (butteria.ba) klikni <b>Izvezi sve podatke</b> i sačuvaj fajl. 2) Na novom serveru (…onrender.com) klikni <b>Uvezi fajl</b> i odaberi taj fajl. Uvoz se smije ponoviti: narudžbe se ne dupliraju, a fakture, kupci i recepture se zamijene onima iz fajla.</p>
  <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:10px">
    <button type="button" class="pn-btn" (click)="exportAll()" [disabled]="busy">Izvezi sve podatke</button>
    <label class="pn-btn sec" [class.dis]="busy">Uvezi fajl<input type="file" accept="application/json,.json" (change)="importFile($event)" [disabled]="busy" hidden></label>
  </div>
  <p class="muted" *ngIf="busy">{{step}}</p>
  <p class="err" *ngIf="error">{{error}}</p>
  <pre class="ok" *ngIf="result">{{result}}</pre>
</section>`,
  styles: [`
.pn-btn{display:inline-block;padding:10px 16px;border:1px solid var(--brand,#84461f);border-radius:10px;background:var(--brand,#84461f);color:#fff;font-weight:700;cursor:pointer}
.pn-btn.sec{background:#fff;color:var(--brand,#84461f)}
.pn-btn.dis,.pn-btn:disabled{opacity:.5;pointer-events:none}
.muted{color:var(--muted,#7a6a5c)}.err{color:#a02424}.ok{color:#1f6b3a;white-space:pre-wrap;font:inherit}
`]
})
export class PrenosComponent {
  private api = inject(ApiService);
  private http = inject(HttpClient);
  busy = false; step = ''; error = ''; result = '';

  private get<T>(path:string) { return firstValueFrom(this.api.get<T>(path)); }
  private async blobToBase64(b:Blob):Promise<string> {
    const r = new FileReader();
    return new Promise((ok, bad) => { r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, '')); r.onerror = () => bad(r.error); r.readAsDataURL(b); });
  }

  async exportAll() {
    this.busy = true; this.error = ''; this.result = '';
    const warnings:string[] = [];
    try {
      this.step = 'Proizvodi…';
      const products = await this.get<any[]>('/api/admin/shop/products');
      for (const p of products) {
        // Slike koje nisu u repozitoriju (/img/...) preuzimamo, da ne zavise od starog servera.
        if (p.imageUrl && !/\/img\//.test(p.imageUrl)) {
          try { const r = await fetch(p.imageUrl); if (r.ok) { const b = await r.blob(); p.imageType = b.type; p.imageData = await this.blobToBase64(b); } }
          catch { warnings.push('Slika nije preuzeta: ' + p.name); }
        }
      }
      this.step = 'Postavke…';
      const settings = await this.get<any>('/api/admin/shop/settings').catch(() => null);
      let emailTemplates:any[] = [];
      try { emailTemplates = (await this.get<any>('/api/admin/email/templates')).templates ?? []; } catch { warnings.push('Email šabloni nisu preuzeti.'); }
      this.step = 'Narudžbe…';
      const list = await this.get<any[]>('/api/admin/shop/orders');
      const orders:any[] = [];
      for (let i = 0; i < list.length; i += 6) {
        this.step = `Narudžbe ${Math.min(i + 6, list.length)} / ${list.length}…`;
        orders.push(...await Promise.all(list.slice(i, i + 6).map(async o => {
          if (o.items?.length) return o;
          try { return await this.get<any>('/api/admin/shop/orders/' + o.id); } catch { warnings.push('Detalji narudžbe nisu preuzeti: ' + o.id); return o; }
        })));
      }
      this.step = 'Fakture i recepture…';
      let fin:any = null;
      try {
        const F = '/api/admin/fin', all = '?from=2000-01-01&to=2100-12-31';
        const [fs, customers, suppliers, prices, invList, purchases, storeOrders, recipes] = await Promise.all([
          this.get<any>(F + '/settings'), this.get<any[]>(F + '/customers'), this.get<any[]>(F + '/suppliers'), this.get<any[]>(F + '/prices'),
          this.get<any[]>(F + '/invoices' + all), this.get<any[]>(F + '/purchases' + all), this.get<any[]>('/api/admin/prod/store-orders?all=1'), this.get<any[]>('/api/admin/prod/recipes')]);
        const invoices = [];
        for (const inv of invList) invoices.push(await this.get<any>(F + '/invoices/' + inv.id));
        for (const p of purchases) {
          if (!p.hasFile) continue;
          try { const b = await firstValueFrom(this.http.get(urlFor(F + '/purchases/' + p.id + '/file'), { responseType: 'blob' })); p.fileType = b.type; p.fileData = await this.blobToBase64(b); }
          catch { warnings.push('Prilog nije preuzet: ' + p.supplierName + ' ' + p.number); }
        }
        fin = { settings: fs, customers, suppliers, prices, invoices, purchases, storeOrders, recipes };
      } catch (e) { warnings.push('Fakture nisu preuzete (' + errorText(e) + ').'); }

      const data = { format: 'butteria-izvoz', version: 1, exportedAt: new Date().toISOString(), source: location.host, products, settings, emailTemplates, orders, fin };
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'butteria-izvoz-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
      this.result = `Fajl je preuzet: ${products.length} proizvoda, ${orders.length} narudžbi` +
        (fin ? `, ${fin.customers.length} kupaca, ${fin.invoices.length} faktura, ${fin.purchases.length} ulaznih, ${fin.recipes.length} receptura.` : '.') +
        (warnings.length ? '\nNapomene:\n- ' + warnings.join('\n- ') : '');
    } catch (e) { this.error = errorText(e); } finally { this.busy = false; this.step = ''; }
  }

  async importFile(ev:Event) {
    const input = ev.target as HTMLInputElement, file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!confirm('Uvesti podatke iz fajla ' + file.name + '? Ako je to izvoz sa starog servera: proizvodi i postavke se ažuriraju, narudžbe se dodaju, a nove fakture, kupci, dobavljači i recepture se zamijene onima iz fajla. Ako je to fajl sa starim fakturama: one se samo dodaju.')) return;
    this.busy = true; this.error = ''; this.result = ''; this.step = 'Uvoz…';
    try {
      const text = await file.text();
      // Fajl sa starim fakturama iz Excela ide na poseban uvoz (samo dodaje, ništa ne briše).
      if (text.slice(0, 200).includes('butteria-stare-fakture')) {
        const h = await firstValueFrom(this.http.post<any>(urlFor('/api/admin/import-history'), text, { headers: { 'content-type': 'application/json' } }));
        this.result = `Stare fakture: dodano ${h.added}, preskočeno ${h.skipped} (već postoje).\nOsvježi stranicu (F5) i pogledaj Fakture → Pregled → Po godinama.`;
        return;
      }
      const r = await firstValueFrom(this.http.post<any>(urlFor('/api/admin/import'), text, { headers: { 'content-type': 'application/json' } }));
      const f = r.fin || {};
      this.result = `Uvezeno: ${r.products} proizvoda (${r.productsNew} novih), ${r.orders} narudžbi (${r.ordersSkipped} već postoji), ${r.templates} email šablona` +
        (f.customers !== undefined ? `, ${f.customers} kupaca, ${f.suppliers} dobavljača, ${f.prices} cijena, ${f.invoices} faktura, ${f.purchases} ulaznih, ${f.storeOrders} narudžbi radnji, ${f.recipes} receptura.` : '.') +
        '\nOsvježi stranicu (F5) da vidiš podatke.';
    } catch (e) {
      const msg = errorText(e);
      this.error = /404/.test(msg) ? 'Uvoz radi samo na novom serveru (…onrender.com).' : msg;
    } finally { this.busy = false; this.step = ''; }
  }
}
