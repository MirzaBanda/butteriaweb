/* ============================================================
   GDJE KUPITI? (prozor s Google mapom)
   Dodavanje mjesta: kopiraj blok { ... } i upiši naziv, adresu i grad.
   "note" je kratak opis (nije obavezan). "mapsUrl" je tačan Google Maps link (nije obavezan).

   Želiš sve lokacije kao pinove na JEDNOJ mapi?
   Napravi mapu na https://www.google.com/maps/d/ (Google My Maps), dodaj lokacije,
   pa Podijeli > Ugradi na moju stranicu i ovdje zalijepi samo adresu iz src="..."
   (počinje s https://www.google.com/maps/d/embed?mid=...).
   ============================================================ */
export interface ShopLocation { name: string; address: string; city: string; note?: { bs: string; en: string }; mapsUrl?: string; }

export const MY_MAPS_EMBED_URL = '';

export const LOCATIONS: ShopLocation[] = [
  { name: 'Maxuzija', address: 'Koševo 10', city: 'Sarajevo' },
  { name: 'Butteria', address: 'Huseina Đoze 130', city: 'Sarajevo', note: { bs: 'Naša adresa', en: 'Our address' }, mapsUrl: 'https://maps.app.goo.gl/w4SB7vDsm1Rsb2yQ7' }
];

/** Naša adresa za lično preuzimanje (korpa). */
export const PICKUP = { address: 'Huseina Đoze 130', city: 'Sarajevo', postalCode: '71000', mapsUrl: 'https://maps.app.goo.gl/w4SB7vDsm1Rsb2yQ7' };
