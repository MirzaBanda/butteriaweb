/* ============================================================
   SIROVINE ZA PROIZVODNJU (izvještaj u adminu)
   Za svaki okus: od čega se pravi i koliko posto.
   "keys" = riječi iz naziva proizvoda (malim slovima, bez obzira na kvačice).
   Redoslijed je bitan: mješavine idu prije čistih putera.
   parts: null = receptura još nije upisana, izvještaj tada pokazuje samo kg putera.
   Čisti puteri su upisani kao 100 % (ispraviti ako dodajete so, ulje, šećer...).
   ============================================================ */
export interface RawPart { name: string; pct: number; }
export interface RawRecipe { keys: string[]; parts: RawPart[] | null; }

export const RAW_RECIPES: RawRecipe[] = [
  { keys: ['kakao'],    parts: null }, // Lješnjak + kakao maslac
  { keys: ['tamna'],    parts: null }, // Badem + tamna čokolada
  { keys: ['bijela'],   parts: null }, // Badem + bijela čokolada
  { keys: ['cimet'],    parts: null }, // Badem + cimet + vanilija
  { keys: ['kikiriki'], parts: [{ name: 'Kikiriki', pct: 100 }] },
  { keys: ['ljesnjak'], parts: [{ name: 'Lješnjak', pct: 100 }] },
  { keys: ['indijski'], parts: [{ name: 'Indijski orah', pct: 100 }] },
  { keys: ['pistac'],   parts: [{ name: 'Pistacija', pct: 100 }] },
  { keys: ['susam'],    parts: [{ name: 'Susam', pct: 100 }] },
  { keys: ['bundev'],   parts: [{ name: 'Bundevine sjemenke', pct: 100 }] },
  { keys: ['badem'],    parts: [{ name: 'Badem', pct: 100 }] }
];

/** Neto puter u tegli (g). */
export const JAR_NET = { s200: 200, s650: 650 };
