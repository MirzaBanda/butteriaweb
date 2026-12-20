import { Component, ElementRef, Input, ViewChild, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * Polje za datum koje uvijek prikazuje DD/MM/YYYY, bez obzira na jezik preglednika.
 * Model (ngModel) ostaje u obliku YYYY-MM-DD, kao i kod <input type="date">; prazno polje daje ''.
 */
@Component({
  selector: 'app-datum',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DatumComponent), multi: true }],
  template: `<span class="dt"><input #txt type="text" inputmode="numeric" placeholder="DD/MM/YYYY" maxlength="10" autocomplete="off"
    [value]="text" [disabled]="disabled" [attr.aria-label]="ariaLabel || null" (input)="onText(txt)" (blur)="onBlur(txt)">
    <button type="button" class="dt-cal" [disabled]="disabled" (click)="openPicker()" aria-label="Otvori kalendar" title="Kalendar">
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>
    </button>
    <input #pick type="date" class="dt-native" tabindex="-1" aria-hidden="true" [value]="iso" (change)="fromPicker(pick.value)"></span>`,
  styles: [`
    :host{display:block}
    .dt{position:relative;display:flex;align-items:center}
    .dt input[type=text]{width:100%;padding-right:42px}
    .dt-cal{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:0;border-radius:8px;background:transparent;color:inherit;cursor:pointer;padding:0}
    .dt-cal:hover{background:rgba(0,0,0,.06)}
    :host-context(app-fakture) .dt input[type=text],:host-context(app-narudzbe-radnji) .dt input[type=text]{padding:9px 42px 9px 10px;border-radius:9px;background:#fff}
    .dt-native{position:absolute;right:6px;bottom:0;width:32px;height:1px;opacity:0;pointer-events:none;border:0;padding:0}
  `]
})
export class DatumComponent implements ControlValueAccessor {
  @Input() ariaLabel = '';
  @ViewChild('pick') pick?: ElementRef<HTMLInputElement>;
  iso = ''; text = ''; disabled = false;
  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(v: string | null | undefined): void { this.iso = /^\d{4}-\d{2}-\d{2}$/.test(v ?? '') ? (v as string) : ''; this.text = this.show(this.iso); }
  registerOnChange(fn: (v: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled = d; }

  private show(iso: string) { return iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : ''; }
  private valid(y: number, m: number, d: number) { const t = new Date(Date.UTC(y, m - 1, d)); return y > 1900 && t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d; }
  private set(iso: string) { if (iso !== this.iso) { this.iso = iso; this.onChange(iso); } }

  onText(el: HTMLInputElement) {
    const digits = el.value.replace(/\D/g, '').slice(0, 8);
    let out = digits.slice(0, 2);
    if (digits.length > 2) out += '/' + digits.slice(2, 4);
    if (digits.length > 4) out += '/' + digits.slice(4);
    if (el.value !== out) el.value = out;
    this.text = out;
    if (!digits) { this.set(''); return; }
    if (digits.length === 8) {
      const d = +digits.slice(0, 2), m = +digits.slice(2, 4), y = +digits.slice(4);
      if (this.valid(y, m, d)) this.set(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
  }
  onBlur(el: HTMLInputElement) { this.onTouched(); this.text = this.show(this.iso); el.value = this.text; }
  openPicker() { const p = this.pick?.nativeElement; if (!p) return; try { p.showPicker(); } catch { p.focus(); p.click(); } }
  fromPicker(v: string) { if (/^\d{4}-\d{2}-\d{2}$/.test(v) || v === '') { this.set(v); this.text = this.show(v); } }
}
