/* Pomoćne funkcije za fakture: iznos slovima, datumi, izračun stavki. */

export interface PriceItem { id:number|null; name:string; code:string; unit:string; price:number|null; sort?:number; isActive:boolean; }
export interface Customer { id:number; name:string; storeName:string; address:string; city:string; idNumber:string; phone:string; email:string; deliveryMethod:string; paymentMethod:string; paymentDays:number; discounts:Record<string,number>; note:string; isActive:boolean; invoiceCount?:number; unpaid?:number; }
export interface Supplier { id:number; name:string; address:string; city:string; idNumber:string; phone:string; email:string; bankAccount:string; category:string; note:string; isActive:boolean; purchaseCount?:number; unpaid?:number; }
export interface InvoiceItem { priceItemId:number|null; code:string; barcode:string; name:string; unit:string; quantity:number|null; price:number|null; discount1:number|null; discount2:number|null; net?:number; }
export interface Invoice { id:number; seq:number; number:string; customerId:number|null; buyerName:string; buyerAddress:string; buyerIdNumber:string; buyerPhone:string; issueDate:string; deliveryDate:string|null; shipMethod:string; shipDate:string|null; paymentMethod:string; paymentDays:number|null; dueDate:string|null; deliveryTerms:string; place:string; issuedBy:string; note:string; status:'unpaid'|'paid'|'cancelled'; paidDate:string|null; total:number; items?:InvoiceItem[]; }
export interface Purchase { id:number; supplierId:number|null; supplierName:string; number:string; issueDate:string; dueDate:string|null; amount:number; category:string; description:string; paymentMethod:string; status:'unpaid'|'paid'; paidDate:string|null; hasFile:boolean; fileName:string; }
export interface InvoiceSettings { issuerName:string; issuerAddress:string; issuerPhone:string; issuerIdNumber:string; issuerEmail:string; issuerBank:string; issuerAccount:string; place:string; issuedBy:string; firstNumber:number|null; vatNote:string; categories?:string[]; }
export interface Summary {
  months:{period:string;b2b:number;web:number;costs:number}[];
  categories:{category:string;amount:number;count:number}[];
  topProducts:{name:string;quantity:number;amount:number}[];
  byCustomer:{name:string;count:number;amount:number}[];
  years?:{year:number;b2b:number;invoices:number;web:number;costs:number;firms?:number;firmInvoices?:number;firmCount?:number;people?:number;peopleInvoices?:number;peopleCount?:number}[];
  period?:{firms:number;firmInvoices:number;firmCount:number;people:number;peopleInvoices:number;peopleCount:number};
  receivables:Invoice[]; payables:Purchase[];
}

export const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' });
export const addDays = (ymd:string, n:number) => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** 2026-12-19 → 19.12.2026. */
export const dmy = (ymd:string|null|undefined) => ymd ? `${ymd.slice(8, 10)}.${ymd.slice(5, 7)}.${ymd.slice(0, 4)}.` : '';
export const r2 = (x:number) => Math.round(x * 100) / 100;
/** Iznos kao u fakturi: 1.234,50 */
export const km = (x:number|null|undefined) => (x ?? 0).toLocaleString('bs-BA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Neto stavke kao u Excel fakturi: količina × cijena × (1 − (ugovoreni + akcijski rabat) / 100). */
export const lineNet = (i:InvoiceItem) => r2((i.quantity ?? 0) * (i.price ?? 0) * (1 - ((i.discount1 ?? 0) + (i.discount2 ?? 0)) / 100));
export const numberFor = (seq:number|null, date:string) => seq ? `${seq}-${date.slice(8, 10)}${date.slice(5, 7)}${date.slice(2, 4)}` : '';

const ONES = ['', 'jedan', 'dva', 'tri', 'četiri', 'pet', 'šest', 'sedam', 'osam', 'devet'];
const TEENS = ['deset', 'jedanaest', 'dvanaest', 'trinaest', 'četrnaest', 'petnaest', 'šesnaest', 'sedamnaest', 'osamnaest', 'devetnaest'];
const TENS = ['', '', 'dvadeset', 'trideset', 'četrdeset', 'pedeset', 'šezdeset', 'sedamdeset', 'osamdeset', 'devedeset'];
const HUNDREDS = ['', 'stotinu', 'dvjestotine', 'tristotine', 'četiristotine', 'petstotina', 'šeststotina', 'sedamstotina', 'osamstotina', 'devetstotina'];
function below1000(n:number, feminine:boolean):string {
  const h = Math.floor(n / 100), rest = n % 100, t = Math.floor(rest / 10), o = rest % 10;
  let s = HUNDREDS[h];
  if (rest >= 10 && rest < 20) return s + TEENS[rest - 10];
  s += TENS[t];
  if (o === 1 && feminine) return s + 'jedna';
  if (o === 2 && feminine) return s + 'dvije';
  return s + ONES[o];
}
function thousandsWord(n:number):string {
  const last2 = n % 100, last = n % 10;
  if (last2 >= 11 && last2 <= 14) return 'hiljada';
  if (last >= 2 && last <= 4) return 'hiljade';
  return 'hiljada';
}
/** 169 → "stotinušezdesetdevet i 00/100 KM." (kao na dosadašnjim fakturama). */
export function amountInWords(amount:number):string {
  const cents = Math.round(Math.abs(amount) * 100);
  const whole = Math.floor(cents / 100), frac = String(cents % 100).padStart(2, '0');
  let words = '';
  if (whole === 0) words = 'nula';
  else {
    const millions = Math.floor(whole / 1e6), thousands = Math.floor((whole % 1e6) / 1000), rest = whole % 1000;
    if (millions) words += (millions === 1 ? 'milion' : below1000(millions, false) + 'miliona');
    if (thousands) words += thousands === 1 ? 'hiljadu' : below1000(thousands, true) + thousandsWord(thousands);
    if (rest) words += below1000(rest, false);
  }
  return `${words} i ${frac}/100 KM.`;
}
