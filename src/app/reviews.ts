/* ============================================================
   "REKLI SU UZ KAŠIKU" – komentari kupaca na početnoj (kružni slajd)
   Polja: product (naziv putera – od njega se uzima boja kartice),
          name, role (nije obavezno), text,
          demo: true = PRIMJER, prikazuje oznaku "Primjer".
   Od 22.12.2026. su ovdje samo prave poruke kupaca (WhatsApp, Instagram, Messenger),
   skraćene i sa skraćenim imenom. Bez brojeva telefona i punih imena.
   ============================================================ */
export interface Review { product: string; name: string; role?: string; text: string; demo?: boolean; }
export const REVIEWS: Review[] = [
  { product: 'Indijski orah puter', name: 'Kupac', role: 'poruka na WhatsAppu', text: 'Probala sam danas indijski puter i zato sam i naručila. Nikad ništa ljepše nisam probala.' },
  { product: 'Lješnjak + kakao maslac', name: 'Edin', role: 'poruka na Instagramu', text: 'Ne smijem ih odmah sve otvoriti jer ću sve pojesti! Probao sam odmah lješnjak-kakao maslac i vrhunski je.' },
  { product: 'Butteria puteri', name: 'Maja R.', text: 'Moj malac drugo nije htio ni probati. Kaže on: „Želim samo svoju Butteriu i ništa drugo.“' },
  { product: 'Butteria puteri', name: 'Selma K.', text: 'Puteri su odlični i mi ih baš volimo. Sretni smo što imamo od koga kupiti tako svježe pripremljeno.' },
  { product: 'Susam puter', name: 'Maja R.', text: 'Sezam je odličan, u sve ga ubacujemo: smoothije, domaće kekse…' },
  { product: 'Butteria puteri', name: 'Kupac', role: 'poruka na Instagramu', text: 'Sve preporuke za vas! Probala sam na desetine različitih putera drugih proizvođača, ma ne može se mjeriti s vašim.' }
];
