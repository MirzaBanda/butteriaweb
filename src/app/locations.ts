/* ============================================================
   GDJE KUPITI? (stranica #gdje-kupiti)
   Dodavanje mjesta: kopiraj blok { ... } i upiši naziv, adresu i grad.
   "note" je kratak opis (nije obavezan). "mapsUrl" je tačan Google Maps link (nije obavezan).

   Želiš sve lokacije kao pinove na JEDNOJ mapi?
   Napravi mapu na https://www.google.com/maps/d/ (Google My Maps), dodaj lokacije,
   pa Podijeli > Ugradi na moju stranicu i ovdje zalijepi samo adresu iz src="..."
   (počinje s https://www.google.com/maps/d/embed?mid=...).
   ============================================================ */
export interface ShopLocation { name: string; address: string; city: string; note?: { bs: string; en: string }; mapsUrl?: string;
  /** Slika radnje u public/img/radnje/ (npr. 'img/radnje/maxuzija.jpg'). Dok slike nema, kartica pokazuje inicijal radnje. */
  image?: string; }

export const MY_MAPS_EMBED_URL = '';

export const LOCATIONS: ShopLocation[] = [
  { name: 'Maxuzija', address: 'Koševo 10', city: 'Sarajevo', image: 'img/radnje/maxuzija.jpg' },
  { name: 'Dedina Magaza', address: 'Čekaluša 36', city: 'Sarajevo', image: 'img/radnje/dedina-magaza.jpg' },
  { name: 'Trgovina ALPO', address: 'Trg ZAVNOBiH-a 17', city: 'Sarajevo', image: 'img/radnje/alpo.jpg' },
  { name: 'Delicije', address: 'Džemala Bijedića 33', city: 'Sarajevo', image: 'img/radnje/delicije.jpg' },
  { name: 'Halva lokum', address: 'Zelenih beretki 28', city: 'Sarajevo', image: 'img/radnje/halva-lokum.jpg' },
  { name: 'Butteria', address: 'Huseina Đoze 130', city: 'Sarajevo', note: { bs: 'Naša adresa, lično preuzimanje', en: 'Our address, pickup' }, mapsUrl: 'https://maps.app.goo.gl/w4SB7vDsm1Rsb2yQ7', image: 'img/radnje/butteria.jpg' },
  { name: 'Slatinski vrt & Market Zrno', address: 'Nikole Pašića 51', city: 'Banja Luka', image: 'img/radnje/zrno.jpg' },
  { name: 'Menprom', address: 'Sjenjak', city: 'Tuzla', image: 'img/radnje/menprom.jpg' },
  { name: 'Dnevna soba', address: 'Branilaca grada bb', city: 'Gračanica', image: 'img/radnje/dnevna-soba.jpg' },
  { name: 'Kuća mesa Agetović', address: 'Čajengradska bb', city: 'Visoko', image: 'img/radnje/agetovic.jpg' }
];

/** Naša adresa za lično preuzimanje (korpa). */
export const PICKUP = { address: 'Huseina Đoze 130', city: 'Sarajevo', postalCode: '71000', mapsUrl: 'https://maps.app.goo.gl/w4SB7vDsm1Rsb2yQ7' };
