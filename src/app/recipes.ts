/* ============================================================
   RECEPTI (stranica "Recepti" i sekcija na početnoj)
   Dodavanje recepta: kopiraj jedan blok { ... }, promijeni tekst.
   Slika: stavi fajl u public/img/recepti/ i upiši putanju, npr. 'img/recepti/kuglice.jpg'.
   Bez slike: obriši red "image" (prikazuje se Butteria pozadina).
   Brisanje: obriši cijeli blok { ... }.
   Svako polje ima bs (bosanski) i en (engleski) tekst.
   ============================================================ */
export interface LocalText { bs: string; en: string; }
export interface Recipe { id: string; image?: string; title: LocalText; ingredients: LocalText; steps: LocalText; }

/** Velika slika u sekciji "Otkrijte čarobne recepte" na početnoj */
export const RECIPE_HERO_IMAGE = 'img/recepti/kasa-badem.jpg';

export const RECIPES: Recipe[] = [
  {
    id: 'dorucak-badem',
    image: 'img/recepti/kasa-badem.jpg',
    title: { bs: 'Doručak s puterom od badema', en: 'Breakfast with almond butter' },
    ingredients: { bs: 'kriška kvalitetnog hljeba ili zobena kaša, 1 žlica putera od badema, banana.', en: 'a slice of good bread or oatmeal, 1 tablespoon almond butter, a banana.' },
    steps: { bs: 'Namažite puter na hljeb ili ga umiješajte u toplu kašu i dodajte narezanu bananu.', en: 'Spread the butter on bread or stir it into warm porridge and add sliced banana.' }
  },
  {
    id: 'kuglice-ljesnjak-kakao',
    title: { bs: 'Kuglice od lješnjak + kakao putera', en: 'Hazelnut + cocoa butter bites' },
    ingredients: { bs: '4 žlice lješnjak + kakao putera, 100 g zobenih pahuljica, 2 žlice meda, prstohvat cimeta.', en: '4 tablespoons hazelnut + cocoa butter, 100 g rolled oats, 2 tablespoons honey, a pinch of cinnamon.' },
    steps: { bs: 'Sve izmiješajte, oblikujte male kuglice i ohladite pola sata u frižideru.', en: 'Mix everything, shape small balls and chill for half an hour in the fridge.' }
  },
  {
    id: 'smoothie-indijski-orah',
    title: { bs: 'Smoothie s puterom od indijskog oraha', en: 'Cashew butter smoothie' },
    ingredients: { bs: '1 smrznuta banana, 1 žlica putera od indijskog oraha, 200 ml mlijeka po izboru.', en: '1 frozen banana, 1 tablespoon cashew butter, 200 ml milk of your choice.' },
    steps: { bs: 'Sve izmiksajte dok ne postane glatko i kremasto.', en: 'Blend until smooth and creamy.' }
  }
];
