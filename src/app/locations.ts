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
  image?: string;
  /** Koordinate za kartu na stranici Gdje kupiti. */
  lat?: number; lng?: number; }

export const MY_MAPS_EMBED_URL = '';

export const LOCATIONS: ShopLocation[] = [
  { name: 'Maxuzija', address: 'Koševo 10', city: 'Sarajevo', image: 'img/radnje/maxuzija.jpg', lat: 43.86048, lng: 18.41429 },
  { name: 'Dedina Magaza', address: 'Čekaluša 36', city: 'Sarajevo', image: 'img/radnje/dedina-magaza.jpg', lat: 43.86339, lng: 18.41579 },
  { name: 'Trgovina ALPO', address: 'Trg ZAVNOBiH-a 17', city: 'Sarajevo', image: 'img/radnje/alpo.jpg', lat: 43.84184, lng: 18.34567 },
  { name: 'Delicije', address: 'Džemala Bijedića 33', city: 'Sarajevo', image: 'img/radnje/delicije.jpg', lat: 43.8503, lng: 18.36991 },
  { name: 'Halva lokum', address: 'Zelenih beretki 28', city: 'Sarajevo', image: 'img/radnje/halva-lokum.jpg', lat: 43.85821, lng: 18.42822 },
  { name: 'Butteria', address: 'Huseina Đoze 130', city: 'Ilidža', note: { bs: 'Naša adresa, lično preuzimanje', en: 'Our address, pickup' }, mapsUrl: 'https://maps.app.goo.gl/w4SB7vDsm1Rsb2yQ7', image: 'img/radnje/butteria.jpg', lat: 43.81959, lng: 18.31111 },
  { name: 'Slatinski vrt & Market Zrno', address: 'Nikole Pašića 51', city: 'Banja Luka', image: 'img/radnje/zrno.jpg', lat: 44.77274, lng: 17.19754 },
  { name: 'Menprom', address: 'Sjenjak', city: 'Tuzla', image: 'img/radnje/menprom.jpg', lat: 44.53288, lng: 18.70167 },
  { name: 'Dnevna soba', address: 'Branilaca grada bb', city: 'Gračanica', image: 'img/radnje/dnevna-soba.jpg', lat: 44.68721, lng: 18.30405 },
  { name: 'Kuća mesa Agetović', address: 'Čajengradska bb', city: 'Visoko', image: 'img/radnje/agetovic.jpg', lat: 43.99651, lng: 18.18301 }
];

/** Naša adresa za lično preuzimanje (korpa). */
export const PICKUP = { address: 'Huseina Đoze 130', city: 'Ilidža', postalCode: '71210', mapsUrl: 'https://maps.app.goo.gl/w4SB7vDsm1Rsb2yQ7' };
