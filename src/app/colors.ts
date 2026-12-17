/* ============================================================
   BOJE PUTERA (sa etiketa) – naziv, traka i dugmad na kartici
   Puter se prepoznaje po riječi u nazivu. Kombinacije (cimet, tamna, bijela, kakao)
   su prve, da "Badem + tamna čokolada" ne dobije boju običnog badema.
   Novi puter: dodaj red { match: 'dio naziva', color: '#rrggbb' }.
   ============================================================ */
export interface ButterColor { match: string; color: string; }
export const BUTTER_COLORS: ButterColor[] = [
  { match: 'cimet', color: '#6b2c8a' },     // Badem + cimet + vanilija – ljubičasta
  { match: 'tamna', color: '#2e3a5c' },     // Badem + tamna čokolada – tamnoplava
  { match: 'bijela', color: '#c07f4e' },    // Badem + bijela čokolada – bakarna
  { match: 'kakao', color: '#b03a26' },     // Lješnjak + kakao – crveno-smeđa
  { match: 'pistacij', color: '#2f7d74' },  // Pistacija – tirkizno zelena
  { match: 'indijsk', color: '#d98a1f' },   // Indijski orah – zlatno narandžasta
  { match: 'kikiriki', color: '#b51f43' },  // Kikiriki – malina crvena
  { match: 'susam', color: '#3a3230' },     // Susam – skoro crna
  { match: 'bundev', color: '#e2642a' },    // Bundeva – narandžasta
  { match: 'lješnjak', color: '#6f9a2a' },  // Lješnjak – maslinasto zelena
  { match: 'ljesnjak', color: '#6f9a2a' },
  { match: 'badem', color: '#2d58a6' }      // Badem – plava
];
export const DEFAULT_COLOR = '#84461f';
export function butterColor(name: string): string {
  const n = name.toLocaleLowerCase('bs');
  return BUTTER_COLORS.find(c => n.includes(c.match))?.color ?? DEFAULT_COLOR;
}
