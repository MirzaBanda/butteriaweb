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
    id: 'zobena-kasa-kikiriki',
    image: 'img/recepti/zobena-kasa-kikiriki.jpg',
    title: { bs: 'Zobena kaša s kikiriki puterom i borovnicama', en: 'Peanut butter oatmeal with blueberries' },
    ingredients: { bs: 'Za 1 porciju: 45 g zobenih pahuljica (pola šolje), 240 ml vode ili mlijeka, prstohvat soli, ½ kašičice vanilije, ¼ kašičice cimeta. Za preliv: 1 žlica Butteria kikiriki putera, pola banane, šaka borovnica, malo kokosovog čipsa i kakao zrna, po želji kap meda.', en: 'For 1 serving: 45 g oats (½ cup), 240 ml water or milk, a pinch of salt, ½ tsp vanilla, ¼ tsp cinnamon. Topping: 1 tbsp Butteria peanut butter, ½ banana, a handful of blueberries, some coconut flakes and cacao nibs, a drop of honey if you like.' },
    steps: { bs: 'Pahuljice, vodu (ili mlijeko), so, vaniliju i cimet stavite u šerpicu i kuhajte na srednjoj vatri 2–5 minuta uz miješanje, dok kaša ne postane kremasta. Prebacite u zdjelu, na sredinu stavite žlicu kikiriki putera, pa poredajte bananu, borovnice, kokos i kakao zrna. Pospite s još malo cimeta i poslužite toplo.', en: 'Put the oats, water (or milk), salt, vanilla and cinnamon in a small pot and cook over medium heat for 2–5 minutes, stirring, until creamy. Spoon into a bowl, add the peanut butter in the middle and top with banana, blueberries, coconut and cacao nibs. Dust with a little more cinnamon and serve warm.' }
  },
  {
    id: 'palacinke-banana-kikiriki',
    image: 'img/recepti/palacinke-banana-kikiriki.jpg',
    title: { bs: 'Američke palačinke s bananom i kikiriki puterom', en: 'Peanut butter banana pancakes' },
    ingredients: { bs: 'Za oko 6 palačinki: 125 g brašna, 1 žlica šećera, 1 kašičica praška za pecivo, ¼ kašičice sode bikarbone, 240 g običnog jogurta, 4 žlice (oko 65 g) Butteria kikiriki putera, 1 jaje, 1 vrlo zrela banana. Za serviranje: kikiriki puter i kriške banane.', en: 'Makes about 6: 125 g flour, 1 tbsp sugar, 1 tsp baking powder, ¼ tsp baking soda, 240 g plain yogurt, 4 tbsp (about 65 g) Butteria peanut butter, 1 egg, 1 very ripe banana. To serve: peanut butter and banana slices.' },
    steps: { bs: 'Brašno, šećer, prašak za pecivo i sodu prosijte u zdjelu. Jogurt, kikiriki puter, jaje i bananu izmiksajte štapnim mikserom u glatku smjesu, pa je sjedinite sa suhim sastojcima samo dok se ne povežu (grudice su u redu). Zagrijte tavu na srednjoj vatri, lagano je namastite i pecite palačinke od po oko 3 žlice tijesta dok na površini ne izađu mjehurići, zatim ih okrenite i pecite još minutu. Složite ih jednu na drugu, prelijte zagrijanim kikiriki puterom i ukrasite bananom.', en: 'Sift the flour, sugar, baking powder and soda into a bowl. Blend the yogurt, peanut butter, egg and banana until smooth, then fold into the dry ingredients just until combined (a few lumps are fine). Heat a lightly greased pan over medium heat and cook about 3 tbsp of batter per pancake until bubbles appear, flip and cook one more minute. Stack, drizzle with warm peanut butter and top with banana.' }
  },
  {
    id: 'piletina-sos-kikiriki',
    image: 'img/recepti/piletina-sos-kikiriki.jpg',
    title: { bs: 'Piletina u sosu od kikiriki putera', en: 'Chicken in peanut sauce' },
    ingredients: { bs: 'Za 4 osobe: 450 g pilećih prsa, 2 čena bijelog luka, oko 5 cm svježeg đumbira, 1 žlica ulja, 400 ml kokosovog mlijeka (1 konzerva), 130 g (pola šolje) Butteria kikiriki putera, 1 žlica soja sosa, 1 žlica smeđeg šećera, po želji ½ kašičice ljutog sosa (sriracha), 1 limeta, svježi korijander, kuhana riža za prilog.', en: 'Serves 4: 450 g chicken breast, 2 garlic cloves, about 5 cm fresh ginger, 1 tbsp oil, 400 ml coconut milk (1 can), 130 g (½ cup) Butteria peanut butter, 1 tbsp soy sauce, 1 tbsp brown sugar, ½ tsp sriracha (optional), 1 lime, fresh coriander, cooked rice to serve.' },
    steps: { bs: 'Na ulju na srednjoj vatri oko 2 minute dinstajte sitno sjeckan bijeli luk i rendani đumbir. Dodajte piletinu isječenu na kocke od oko 2–3 cm i pržite oko 10 minuta, dok ne porumeni i ne bude pečena. Smanjite vatru, dodajte kokosovo mlijeko i kikiriki puter i miješajte dok sos ne postane gladak. Umiješajte soja sos, šećer, ljuti sos i sok od pola limete i zagrijte, ali ne dozvolite da provri. Poslužite preko riže, posuto sjeckanim korijanderom.', en: 'Gently fry the minced garlic and grated ginger in the oil over medium heat for about 2 minutes. Add the chicken cut into 2–3 cm pieces and cook for about 10 minutes until browned and cooked through. Turn the heat down, stir in the coconut milk and peanut butter until smooth. Add the soy sauce, sugar, sriracha and the juice of half the lime and heat through without boiling. Serve over rice, sprinkled with chopped coriander.' }
  },
  {
    id: 'kolacici-kikiriki-3-sastojka',
    image: 'img/recepti/kolacici-kikiriki-3-sastojka.jpg',
    title: { bs: 'Kolačići od kikiriki putera od samo 3 sastojka', en: '3-ingredient peanut butter cookies' },
    ingredients: { bs: 'Za oko 18 kolačića: 250 g (1 šolja) Butteria kikiriki putera, 150–200 g šećera (¾ do 1 šolja), 1 jaje.', en: 'Makes about 18: 250 g (1 cup) Butteria peanut butter, 150–200 g sugar (¾ to 1 cup), 1 egg.' },
    steps: { bs: 'Rernu zagrijte na 175 °C i obložite pleh papirom za pečenje. Puter dobro promiješajte u tegli, pa ga u zdjeli sjedinite sa šećerom i jajetom u glatko tijesto (ako je previše mekano, ohladite ga 30 minuta u frižideru). Pravite kuglice od po jedne žlice, poredajte ih na pleh i svaku pritisnite viljuškom ukrštenim potezima. Pecite 10–12 minuta. Ostavite ih da se potpuno ohlade na plehu, jer su bez brašna i dok su tople lako se lome.', en: 'Heat the oven to 175 °C and line a tray with baking paper. Stir the butter well in the jar, then mix it with the sugar and egg into a smooth dough (if it is too soft, chill it for 30 minutes). Roll tablespoon-sized balls, place them on the tray and press a criss-cross pattern into each with a fork. Bake 10–12 minutes. Let them cool completely on the tray, as they are flourless and fragile while warm.' }
  },
  {
    id: 'cheesecake-kikiriki-dzem',
    image: 'img/recepti/cheesecake-kikiriki-dzem.jpg',
    title: { bs: 'Cheesecake kocke s kikiriki puterom i džemom (bez pečenja)', en: 'No-bake peanut butter and jam cheesecake bars' },
    ingredients: { bs: 'Kalup 23 × 23 cm, 9 kocki. Podloga: 125 g mljevenog keksa (npr. digestive ili petit beurre), 85 g otopljenog maslaca, 50 g šećera. Fil: 450 g krem sira (sobne temperature), 65 g šećera, 190 g Butteria kikiriki putera, ½ kašičice vanilije, 3 žlice kisele pavlake, 180 ml hladnog slatkog vrhnja, 60 g šećera u prahu. Preliv: 160 g džema od jagoda.', en: '23 × 23 cm pan, 9 bars. Base: 125 g crushed biscuits (e.g. digestives), 85 g melted butter, 50 g sugar. Filling: 450 g cream cheese (room temperature), 65 g sugar, 190 g Butteria peanut butter, ½ tsp vanilla, 3 tbsp sour cream, 180 ml cold whipping cream, 60 g icing sugar. Topping: 160 g strawberry jam.' },
    steps: { bs: 'Kalup obložite papirom za pečenje tako da viri preko ivica. Keks, maslac i šećer izmiješajte, utisnite na dno i ostavite u frižideru. Krem sir i šećer umutite u glatko, dodajte kikiriki puter i vaniliju, pa kiselu pavlaku. Posebno umutite hladno vrhnje sa šećerom u prahu u čvrst šlag i lagano ga umiješajte u fil. Fil razmažite preko podloge, po vrhu stavite kašičice džema i nožem ih razvucite u šare. Ostavite u frižideru najmanje 6 sati (najbolje preko noći), pa izvadite pomoću papira, isijecite na 9 kocki i služite hladno.', en: 'Line the pan with baking paper so it hangs over the sides. Mix the biscuits, butter and sugar, press into the base and chill. Beat the cream cheese and sugar until smooth, add the peanut butter and vanilla, then the sour cream. Separately whip the cold cream with the icing sugar to stiff peaks and fold it into the filling. Spread over the base, dot with jam and swirl with a knife. Chill at least 6 hours (ideally overnight), lift out with the paper, cut into 9 bars and serve cold.' }
  },
  {
    id: 'kuglice-kikiriki',
    image: 'img/recepti/kuglice-kikiriki.jpg',
    title: { bs: 'Kuglice od kikiriki putera bez pečenja', en: 'No-bake peanut butter balls' },
    ingredients: { bs: 'Za oko 15 kuglica: 250 g (1 šolja) Butteria kikiriki putera, 85 g (¼ šolje) meda, 35 g (⅓ šolje) bademovog brašna, 25 g (¼ šolje) zobenih pahuljica (po želji usitnjenih u blenderu).', en: 'Makes about 15: 250 g (1 cup) Butteria peanut butter, 85 g (¼ cup) honey, 35 g (⅓ cup) almond flour, 25 g (¼ cup) oats (blitzed in a blender if you like them smooth).' },
    steps: { bs: 'Pleh ili tacnu obložite papirom za pečenje. U zdjeli izmiješajte bademovo brašno i pahuljice, dodajte kikiriki puter i med i miješajte lopaticom dok ne dobijete mekano tijesto. Vlažnim rukama oblikujte kuglice veličine oraha, poredajte ih na papir i ohladite u frižideru najmanje 30 minuta da se stegnu. Čuvajte ih u zatvorenoj posudi u frižideru.', en: 'Line a tray with baking paper. Mix the almond flour and oats in a bowl, add the peanut butter and honey and stir with a spatula into a soft dough. With damp hands roll walnut-sized balls, place them on the paper and chill for at least 30 minutes to firm up. Keep in a closed container in the fridge.' }
  },
  {
    id: 'brownies-badem',
    image: 'img/recepti/brownies-badem.jpg',
    title: { bs: 'Brownies s puterom od badema (bez brašna)', en: 'Flourless almond butter brownies' },
    ingredients: { bs: 'Kalup 20 × 20 cm, 16 komada: 250 g (1 šolja) Butteria badem putera, 100 g smeđeg šećera, 60 ml javorovog sirupa ili meda, 2 jaja, 1 kašičica vanilije, 1 žlica otopljenog kokosovog ulja ili maslaca, 30 g (⅓ šolje) nezaslađenog kakaa, ¼ kašičice sode bikarbone, prstohvat soli, po želji šaka komadića tamne čokolade.', en: '20 × 20 cm pan, 16 pieces: 250 g (1 cup) Butteria almond butter, 100 g brown sugar, 60 ml maple syrup or honey, 2 eggs, 1 tsp vanilla, 1 tbsp melted coconut oil or butter, 30 g (⅓ cup) unsweetened cocoa, ¼ tsp baking soda, a pinch of salt, optionally a handful of dark chocolate chunks.' },
    steps: { bs: 'Rernu zagrijte na 175 °C, a kalup obložite papirom za pečenje. U zdjeli izmiješajte badem puter, šećer, sirup i jaja u glatku smjesu, pa umiješajte vaniliju i ulje. Dodajte kakao, sodu i so i miješajte dok se ne sjedini, a na kraju umiješajte čokoladu. Smjesu razmažite u kalup i pecite 15–20 minuta, dok ivice ne budu pečene, a sredina još malo mekana. Ohladite u kalupu prije rezanja, jer se tada stegnu i ostanu sočni.', en: 'Heat the oven to 175 °C and line the pan with baking paper. Mix the almond butter, sugar, syrup and eggs until smooth, then stir in the vanilla and oil. Add the cocoa, baking soda and salt and stir until combined, then fold in the chocolate. Spread in the pan and bake 15–20 minutes, until the edges are set and the centre still slightly soft. Cool in the pan before cutting so they firm up and stay fudgy.' }
  },
  {
    id: 'sladoled-banana-kikiriki',
    image: 'img/recepti/sladoled-banana-kikiriki.jpg',
    title: { bs: 'Sladoled od banane i kikiriki putera', en: 'Banana peanut butter "nice cream"' },
    ingredients: { bs: 'Za 2–3 porcije: 4 zrele banane (oguljene, isječene i smrznute), 4 žlice (oko 65 g) Butteria kikiriki putera. Za preliv: kikiriki puter razrijeđen s malo hladne vode.', en: 'Serves 2–3: 4 ripe bananas (peeled, sliced and frozen), 4 tbsp (about 65 g) Butteria peanut butter. To drizzle: peanut butter thinned with a little cold water.' },
    steps: { bs: 'Banane oguljene i isječene na kolutove zamrznite najmanje nekoliko sati. Smrznute komade stavite u jak blender ili sjeckalicu, dodajte kikiriki puter i miksajte, uz povremeno skidanje sa stranica posude, dok ne dobijete gladak sladoled. Poslužite odmah kao mekani sladoled, ili ga zamrznite još sat-dva da bude čvršći. Prelijte kikiriki puterom razrijeđenim s malo vode.', en: 'Freeze the peeled, sliced bananas for at least a few hours. Put the frozen pieces in a strong blender or food processor with the peanut butter and blend, scraping down the sides now and then, until smooth. Serve straight away as soft-serve, or freeze for another hour or two for a firmer scoop. Drizzle with peanut butter thinned with a little water.' }
  },
  {
    id: 'jabuke-dip-kikiriki',
    image: 'img/recepti/jabuke-dip-kikiriki.jpg',
    title: { bs: 'Jabuke s dipom od kikiriki putera', en: 'Apples with peanut butter dip' },
    ingredients: { bs: 'Za 4 osobe: 240 g grčkog jogurta, 4 žlice (oko 65 g) Butteria kikiriki putera, 1 žlica meda, ¼ kašičice cimeta (po želji), 2–3 jabuke isječene na kriške.', en: 'Serves 4: 240 g Greek yogurt, 4 tbsp (about 65 g) Butteria peanut butter, 1 tbsp honey, ¼ tsp cinnamon (optional), 2–3 apples cut into wedges.' },
    steps: { bs: 'Jogurt izvadite iz frižidera 10–15 minuta ranije, jer se tada lakše miješa. U zdjeli izmiješajte jogurt, kikiriki puter, med i cimet dok dip ne bude gladak, bez grudica. Prebacite ga u manju posudu i poslužite uz kriške jabuke ili drugo voće.', en: 'Take the yogurt out of the fridge 10–15 minutes ahead so it mixes more easily. Stir the yogurt, peanut butter, honey and cinnamon together until smooth and lump-free. Spoon into a small bowl and serve with apple wedges or other fruit.' }
  },
  {
    id: 'casice-kikiriki-cokolada',
    image: 'img/recepti/casice-kikiriki-cokolada.jpg',
    title: { bs: 'Čašice s kremom od kikiriki putera i čokoladom', en: 'Peanut butter mousse and chocolate cups' },
    ingredients: { bs: 'Za 6 čašica (oko 160 ml): krema od 115 g krem sira (sobne temperature), 125 g Butteria kikiriki putera, 60 g šećera u prahu, ½ kašičice vanilije i 160 ml hladnog slatkog vrhnja; ganaš od 80 g tamne čokolade i 80 ml slatkog vrhnja; za ukras pahuljice morske soli.', en: 'For 6 small glasses (about 160 ml): mousse of 115 g cream cheese (room temperature), 125 g Butteria peanut butter, 60 g icing sugar, ½ tsp vanilla and 160 ml cold whipping cream; ganache of 80 g dark chocolate and 80 ml cream; flaky sea salt to finish.' },
    steps: { bs: 'Krem sir, kikiriki puter, šećer u prahu i vaniliju umutite mikserom u glatku, pjenastu kremu. Posebno umutite hladno vrhnje dok ne drži oblik i umiješajte ga u kremu u dva navrata. Kremu rasporedite u čašice. Za ganaš sitno nasjeckajte čokoladu, prelijte je vrhnjem koje je upravo provrilo, ostavite minutu pa miješajte dok ne postane glatko. Malo ohlađen ganaš prelijte preko kreme, ohladite u frižideru oko sat vremena i prije služenja pospite s malo morske soli.', en: 'Beat the cream cheese, peanut butter, icing sugar and vanilla until smooth and fluffy. Separately whip the cold cream until it holds its shape and fold it into the peanut butter mixture in two goes. Divide among the glasses. For the ganache, pour just-boiled cream over the chopped chocolate, wait a minute and stir until smooth. Pour the slightly cooled ganache over the mousse, chill for about an hour and sprinkle with a little sea salt before serving.' }
  },
  {
    id: 'korpice-kikiriki-cokolada',
    image: 'img/recepti/korpice-kikiriki-cokolada.jpg',
    title: { bs: 'Korpice od kikiriki putera s čokoladom', en: 'Peanut butter cookie cups' },
    ingredients: { bs: 'Za oko 36 komada (mini kalup za mafine): 155 g brašna, 200 g šećera, 1 kašičica sode bikarbone, ½ kašičice soli, 125 g Butteria kikiriki putera, 115 g omekšalog maslaca, 1 jaje, 1 kašičica vanilije, 36 mini čokoladnih korpica s kikiriki puterom (npr. Reese’s) ili kockica čokolade.', en: 'Makes about 36 (mini muffin tin): 155 g flour, 200 g sugar, 1 tsp baking soda, ½ tsp salt, 125 g Butteria peanut butter, 115 g softened butter, 1 egg, 1 tsp vanilla, 36 mini chocolate peanut butter cups (e.g. Reese’s) or chocolate squares.' },
    steps: { bs: 'Rernu zagrijte na 175 °C i namastite mini kalup za mafine. U jednoj zdjeli izmiješajte brašno, šećer, sodu i so. U drugoj umutite kikiriki puter, maslac, jaje i vaniliju, pa postepeno dodajte suhe sastojke dok se ne napravi tijesto. U svako udubljenje stavite kuglicu od oko jedne žlice tijesta i pecite oko 12 minuta. Čim izvadite pleh, u sredinu svake korpice utisnite čokoladnu korpicu ili kockicu čokolade. Ostavite da se potpuno ohlade u kalupu, pa ih tek onda izvadite.', en: 'Heat the oven to 175 °C and grease a mini muffin tin. Mix the flour, sugar, baking soda and salt in one bowl. In another, beat the peanut butter, butter, egg and vanilla, then gradually add the dry ingredients until a dough forms. Put a ball of about 1 tbsp of dough in each cup and bake for about 12 minutes. As soon as they come out, press a peanut butter cup or chocolate square into the centre of each. Let them cool completely in the tin before removing.' }
  },
  {
    id: 'kolacici-kikiriki-cokolada',
    image: 'img/recepti/kolacici-kikiriki-cokolada.jpg',
    title: { bs: 'Kolačići s kikiriki puterom i komadima čokolade (bez brašna)', en: 'Flourless peanut butter chocolate chunk cookies' },
    ingredients: { bs: 'Za 12 kolačića: 250 g (1 šolja) Butteria kikiriki putera, 165 g (¾ šolje) smeđeg šećera, 1 jaje, 85 g (½ šolje) komadića tamne čokolade, pahuljice morske soli za posipanje.', en: 'Makes 12: 250 g (1 cup) Butteria peanut butter, 165 g (¾ cup) brown sugar, 1 egg, 85 g (½ cup) dark chocolate chunks, flaky sea salt to sprinkle.' },
    steps: { bs: 'Rernu zagrijte na 190 °C i obložite pleh papirom za pečenje. Kikiriki puter, smeđi šećer i jaje dobro sjedinite, pa umiješajte čokoladu. Vlažnim rukama oblikujte 12 kuglica, poredajte ih s razmakom od 2–3 cm, lagano ih pritisnite i pospite s malo morske soli. Pecite 12–15 minuta, dok ivice tek ne počnu da rumene. Ostavite ih 5 minuta na plehu, pa ih prebacite na rešetku da se potpuno ohlade.', en: 'Heat the oven to 190 °C and line a tray with baking paper. Mix the peanut butter, brown sugar and egg well, then stir in the chocolate. With damp hands shape 12 balls, space them 2–3 cm apart, press lightly and sprinkle with a little sea salt. Bake 12–15 minutes, until the edges just start to brown. Leave on the tray for 5 minutes, then move to a rack to cool completely.' }
  },
  {
    id: 'lava-kolac-kikiriki',
    image: 'img/recepti/lava-kolac-kikiriki.jpg',
    title: { bs: 'Čokoladni lava kolač s kikiriki puterom', en: 'Peanut butter chocolate lava cakes' },
    ingredients: { bs: 'Za 4 kolača (posudice od oko 180 ml): 170 g polutamne čokolade, 113 g maslaca, 31 g brašna, 60 g šećera u prahu, prstohvat soli, 2 jaja i 2 žumanca, 8 kašičica (oko 42 g) Butteria kikiriki putera, malo kakaa za posudice. Za serviranje po želji sladoled od vanilije ili jagode i šlag.', en: 'Makes 4 (ramekins of about 180 ml): 170 g semi-sweet chocolate, 113 g butter, 31 g flour, 60 g icing sugar, a pinch of salt, 2 eggs plus 2 yolks, 8 tsp (about 42 g) Butteria peanut butter, a little cocoa for the ramekins. To serve, optionally vanilla ice cream or strawberries and cream.' },
    steps: { bs: 'Posudice premažite masnoćom i pospite kakaom, a rernu zagrijte na 220 °C. Maslac i nasjeckanu čokoladu topite u mikrovalnoj u kratkim intervalima od 10 sekundi, uz miješanje, dok ne postane glatko. U jednoj zdjeli izmiješajte brašno, šećer u prahu i so, u drugoj umutite jaja i žumanca, pa oboje lagano umiješajte u čokoladu. Smjesu rasporedite u posudice i na svaku stavite oko 2 kašičice kikiriki putera, lagano ga utisnuvši. Pecite 12–13 minuta na plehu, dok ivice ne budu čvrste, a vrh još mekan. Ostavite minutu, preklopite tanjirom, okrenite i odmah poslužite.', en: 'Grease the ramekins and dust them with cocoa, and heat the oven to 220 °C. Melt the butter and chopped chocolate in the microwave in 10-second bursts, stirring, until smooth. Whisk the flour, icing sugar and salt in one bowl and the eggs and yolks in another, then gently stir both into the chocolate. Divide among the ramekins and press about 2 tsp of peanut butter into each. Bake on a tray for 12–13 minutes, until the sides are set but the tops still soft. Rest 1 minute, cover with a plate, flip and serve at once.' }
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
