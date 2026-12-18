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
    id: 'smoothie-banana-kikiriki',
    image: 'img/recepti/smoothie-banana-kikiriki.jpg',
    title: { bs: 'Banana smoothie s kikiriki puterom', en: 'Banana smoothie with peanut butter' },
    ingredients: { bs: '1 zrela banana (smrznuta za gušći smoothie), 1–2 žlice Butteria kikiriki putera, 250 ml mlijeka po izboru, 2–3 kocke leda, prstohvat cimeta, po želji kašičica meda i malo mljevenog lana za posipanje.', en: '1 ripe banana (frozen for a thicker smoothie), 1–2 tablespoons Butteria peanut butter, 250 ml milk of your choice, 2–3 ice cubes, a pinch of cinnamon, optionally a teaspoon of honey and some ground flaxseed to sprinkle.' },
    steps: { bs: 'Bananu, kikiriki puter, mlijeko, led i cimet stavite u blender i miksajte oko minutu, dok ne postane glatko i kremasto. Kašikom kikiriki putera premažite unutrašnjost čaše tako da se slije niz rub, pa ulijte smoothie. Ukrasite kriškama banane, pospite mljevenim lanom i odmah poslužite.', en: 'Put the banana, peanut butter, milk, ice and cinnamon in a blender and blend for about a minute until smooth and creamy. Swirl a spoonful of peanut butter around the inside of the glass so it runs down the side, then pour in the smoothie. Top with banana slices, sprinkle with ground flaxseed and serve straight away.' }
  },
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
