/* ============================================================
   RECENZIJE KUPACA (prikazuju se na početnoj, u boji putera)
   Polja: product (naziv putera), color (boja kvadrata), textColor (boja slova),
          name, role (nije obavezno), text, demo (true = prikazuje oznaku "Primjer").
   Primjere zamijeni pravim komentarima kupaca (uz njihovu dozvolu)
   i obriši "demo: true".
   ============================================================ */
export interface Review { product: string; color: string; textColor: string; name: string; role?: string; text: string; demo?: boolean; }
export const REVIEWS: Review[] = [
  { product: 'Badem puter', color: '#3a5ea8', textColor: '#ffffff', name: 'Mirza B.', role: 'zabrinuti suprug', text: 'Upala mi je kašika u badem puter.' },
  { product: 'Lješnjak puter', color: '#7d8f2c', textColor: '#ffffff', name: 'Ime P.', text: 'Ovdje ide komentar kupca o ovom puteru.', demo: true },
  { product: 'Indijski orah puter', color: '#d98d2b', textColor: '#2a2018', name: 'Šemo B.', role: 'hobi penzioner', text: 'Jedina mana je što tegla ima dno.' },
  { product: 'Lješnjak + kakao puter', color: '#c0432b', textColor: '#ffffff', name: 'Ime P.', text: 'Ovdje ide komentar kupca o ovom puteru.', demo: true }
];
