import { plain } from './municipalities';

/* ============================================================
   SASTOJCI PUTERA (prikaz na kartici proizvoda: "Sastav i alergeni")
   Koristi se kad u adminu za proizvod nije upisano polje "Sastojci".
   Ako je u adminu upisano, prednost ima ono iz admina.
   "key" = dio naziva proizvoda (malim slovima, bez kvačica).
   Mješavine (naziv sa "+") se ovdje ne pogađaju – za njih upisati sastojke u adminu.
   ============================================================ */
export const INGREDIENTS: { key:string; bs:string; en:string }[] = [
  { key: 'badem',    bs: 'Badem',            en: 'Almonds' },
  { key: 'indijski', bs: 'Indijski orah',    en: 'Cashews' },
  { key: 'kikiriki', bs: 'Kikiriki',         en: 'Peanuts' },
  { key: 'susam',    bs: 'Susam',            en: 'Sesame' },
  { key: 'bundev',   bs: 'Sjemenke bundeve', en: 'Pumpkin seeds' },
  { key: 'pistac',   bs: 'Pistacija',        en: 'Pistachios' }
];

export function defaultIngredients(name:string, language:'bs'|'en'):string {
  if (name.includes('+')) return '';
  const n = plain(name);
  const hit = INGREDIENTS.find(i => n.includes(i.key));
  return hit ? hit[language] : '';
}
