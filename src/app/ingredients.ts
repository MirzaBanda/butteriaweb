import { plain } from './municipalities';

/* ============================================================
   SASTOJCI I ALERGENI PUTERA (kartica proizvoda: "Sastav i alergeni")
   Koristi se kad u adminu za proizvod nisu upisana polja "Sastojci" / "Alergeni".
   Ako je u adminu upisano, prednost ima ono iz admina.
   "keys" = riječi iz naziva proizvoda (malim slovima, bez kvačica); sve moraju biti u nazivu.
   Redoslijed je bitan: mješavine idu prije čistih putera.
   ============================================================ */
export interface IngredientInfo { keys:string[]; bs:string; en:string; allergenBs:string; allergenEn:string; }

export const INGREDIENTS: IngredientInfo[] = [
  { keys: ['badem', 'tamna'],
    bs: 'Badem puter, tamna belgijska čokolada sa 70,5 % kakaa [kakao masa, šećer, kakao maslac, emulgator: sojin lecitin E322, aroma prirodne vanilije]',
    en: 'Almond butter, Belgian dark chocolate 70.5 % cocoa [cocoa mass, sugar, cocoa butter, emulsifier: soy lecithin E322, natural vanilla flavouring]',
    allergenBs: 'orašasti plodovi (badem), soja', allergenEn: 'tree nuts (almonds), soy' },
  { keys: ['badem', 'bijela'],
    bs: 'Badem puter, bijela belgijska čokolada sa 30,1 % kakaa [šećer, kakao puter, punomasno mlijeko u prahu, emulgator: sojin lecitin E322, aroma prirodne vanilije]',
    en: 'Almond butter, Belgian white chocolate 30.1 % cocoa [sugar, cocoa butter, whole milk powder, emulsifier: soy lecithin E322, natural vanilla flavouring]',
    allergenBs: 'orašasti plodovi (badem), mlijeko, soja', allergenEn: 'tree nuts (almonds), milk, soy' },
  { keys: ['ljesnjak', 'kakao'],
    bs: 'Lješnjak puter, kakao maslac, kakao u prahu, kokosov šećer, kokosovo ulje, agavin sirup',
    en: 'Hazelnut butter, cocoa butter, cocoa powder, coconut sugar, coconut oil, agave syrup',
    allergenBs: 'orašasti plodovi (lješnjak)', allergenEn: 'tree nuts (hazelnuts)' },
  { keys: ['badem', 'cimet'],
    bs: 'Badem puter, cejlonski cimet, kokosov šećer, mljevena mahuna vanilije',
    en: 'Almond butter, Ceylon cinnamon, coconut sugar, ground vanilla pod',
    allergenBs: 'orašasti plodovi (badem)', allergenEn: 'tree nuts (almonds)' },
  { keys: ['badem'],    bs: 'Badem',            en: 'Almonds',       allergenBs: 'orašasti plodovi (badem)',         allergenEn: 'tree nuts (almonds)' },
  { keys: ['indijski'], bs: 'Indijski orah',    en: 'Cashews',       allergenBs: 'orašasti plodovi (indijski orah)', allergenEn: 'tree nuts (cashews)' },
  { keys: ['kikiriki'], bs: 'Kikiriki',         en: 'Peanuts',       allergenBs: 'kikiriki',                         allergenEn: 'peanuts' },
  { keys: ['susam'],    bs: 'Susam',            en: 'Sesame',        allergenBs: 'susam',                            allergenEn: 'sesame' },
  { keys: ['bundev'],   bs: 'Sjemenke bundeve', en: 'Pumpkin seeds', allergenBs: '',                                 allergenEn: '' },
  { keys: ['ljesnjak'], bs: 'Lješnjak',         en: 'Hazelnuts',     allergenBs: 'orašasti plodovi (lješnjak)',      allergenEn: 'tree nuts (hazelnuts)' },
  { keys: ['pistac'],   bs: 'Pistacija',        en: 'Pistachios',    allergenBs: 'orašasti plodovi (pistacija)',     allergenEn: 'tree nuts (pistachios)' }
];

function find(name:string):IngredientInfo|undefined {
  const n = plain(name);
  return INGREDIENTS.find(i => i.keys.every(k => n.includes(k)));
}
export function defaultIngredients(name:string, language:'bs'|'en'):string {
  const hit = find(name);
  return hit ? hit[language] : '';
}
export function defaultAllergens(name:string, language:'bs'|'en'):string {
  const hit = find(name);
  return hit ? (language === 'bs' ? hit.allergenBs : hit.allergenEn) : '';
}

/** Sitna napomena ispod alergena, za sve proizvode. */
export const TRACES = {
  bs: 'Može sadržavati kikiriki i orašaste plodove u tragovima.',
  en: 'May contain traces of peanuts and tree nuts.'
};
