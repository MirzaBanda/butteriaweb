import { plain } from './municipalities';

/* ============================================================
   SASTOJCI PUTERA (prikaz na kartici proizvoda: "Sastav i alergeni")
   Koristi se kad u adminu za proizvod nije upisano polje "Sastojci".
   Ako je u adminu upisano, prednost ima ono iz admina.
   "key" = dio naziva proizvoda (malim slovima, bez kvačica).
   Mješavine (naziv sa "+") se ovdje ne pogađaju – za njih upisati sastojke i alergene u adminu.
   Lješnjak: sastojci još nisu poslani, upisan je samo alergen.
   ============================================================ */
export const INGREDIENTS: { key:string; bs:string; en:string; allergenBs:string; allergenEn:string }[] = [
  { key: 'badem',    bs: 'Badem',            en: 'Almonds' , allergenBs: 'orašasti plodovi (badem)', allergenEn: 'tree nuts (almonds)' },
  { key: 'indijski', bs: 'Indijski orah',    en: 'Cashews' , allergenBs: 'orašasti plodovi (indijski orah)', allergenEn: 'tree nuts (cashews)' },
  { key: 'kikiriki', bs: 'Kikiriki',         en: 'Peanuts' , allergenBs: 'kikiriki', allergenEn: 'peanuts' },
  { key: 'susam',    bs: 'Susam',            en: 'Sesame' , allergenBs: 'susam', allergenEn: 'sesame' },
  { key: 'bundev',   bs: 'Sjemenke bundeve', en: 'Pumpkin seeds' , allergenBs: '', allergenEn: '' },
  { key: 'ljesnjak', bs: '',                 en: '' , allergenBs: 'orašasti plodovi (lješnjak)', allergenEn: 'tree nuts (hazelnuts)' },
  { key: 'pistac',   bs: 'Pistacija',        en: 'Pistachios' , allergenBs: 'orašasti plodovi (pistacija)', allergenEn: 'tree nuts (pistachios)' }
];

export function defaultIngredients(name:string, language:'bs'|'en'):string {
  if (name.includes('+')) return '';
  const n = plain(name);
  const hit = INGREDIENTS.find(i => n.includes(i.key));
  return hit ? hit[language] : '';
}

/** Glavni alergeni čistog putera (iz INGREDIENTS); mješavine se upisuju u adminu. */
export function defaultAllergens(name:string, language:'bs'|'en'):string {
  if (name.includes('+')) return '';
  const n = plain(name);
  const hit = INGREDIENTS.find(i => n.includes(i.key));
  return hit ? (language === 'bs' ? hit.allergenBs : hit.allergenEn) : '';
}

/** Sitna napomena ispod alergena, za sve proizvode. */
export const TRACES = {
  bs: 'Može sadržavati kikiriki i orašaste plodove u tragovima.',
  en: 'May contain traces of peanuts and tree nuts.'
};
