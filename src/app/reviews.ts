/* ============================================================
   "REKLI SU UZ KAŠIKU" – komentari kupaca na početnoj (kružni slajd)
   Polja: product (naziv putera – od njega se uzima boja kartice),
          name, role (nije obavezno), text,
          demo: true = PRIMJER, prikazuje oznaku "Primjer".
   Primjere zamijeni pravim komentarima kupaca (uz njihovu dozvolu)
   i obriši "demo: true". Najbolje je imati barem 5 komentara.
   ============================================================ */
export interface Review { product: string; name: string; role?: string; text: string; demo?: boolean; }
export const REVIEWS: Review[] = [
  { product: 'Badem puter', name: 'Mirza B.', role: 'zabrinuti suprug', text: 'Upala mi je kašika u badem puter.' },
  { product: 'Pistacija puter', name: 'Lejla K.', text: 'Pistaciju jedem kašikom pravo iz tegle. Ne žalim ni marku.', demo: true },
  { product: 'Lješnjak + kakao maslac', name: 'Adnan H.', text: 'Djeca više ne traže kupovni namaz. Ova tegla nestane za tri dana.', demo: true },
  { product: 'Indijski orah puter', name: 'Šemo B.', role: 'hobi penzioner', text: 'Jedina mana je što tegla ima dno.' },
  { product: 'Kikiriki puter', name: 'Amra S.', text: 'Kikiriki kakav pamtim iz djetinjstva, samo bolji. Ide uz sve.', demo: true },
  { product: 'Susam puter', name: 'Tarik M.', text: 'Napravio sam humus s ovim susamom i više ne kupujem tahini.', demo: true },
  { product: 'Bundeva puter', name: 'Nejra B.', text: 'Nisam znala da puter od bundeve može biti ovako dobar.', demo: true },
  { product: 'Lješnjak puter', name: 'Emir D.', text: 'Gladak kao krema, a u tegli je samo lješnjak. To je to.', demo: true },
  { product: 'Badem + tamna čokolada', name: 'Selma R.', text: 'Moj mali grijeh poslije ručka: kašika ovoga i kafa.', demo: true },
  { product: 'Badem + cimet + vanilija', name: 'Lana Ž.', text: 'Miriše kao zimska kuhinja. Na palačinkama je savršen.', demo: true }
];
