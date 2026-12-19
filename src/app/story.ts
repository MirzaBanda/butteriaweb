/* ============================================================
   NAŠA PRIČA (stranica "O nama")
   Svaki korak ima oznaku (godina ili kratka riječ), naslov i tekst, na bosanskom i engleskom.
   ============================================================ */
import { LocalText } from './recipes';

export interface StoryStep { mark: LocalText; title: LocalText; text: LocalText; }

export const STORY_TITLE: LocalText = { bs: 'Krenuli smo po čokoladu, a pronašli puter', en: 'We set out to make chocolate and found butter' };
export const STORY_LEAD: LocalText = {
  bs: 'Butteria nije nastala iz poslovnog plana. Nastala je iz jedne velike ideje, jednog kamenog mlina, kesice kikirikija i mnogo ljubavi. Ovo je naša priča, od Bonsai Naturala do Butterie.',
  en: 'Butteria wasn’t born from a business plan. It was born from one big idea, one stone mill, a bag of peanuts and a lot of love. This is our story, from Bonsai Natural to Butteria.'
};

export const STORY: StoryStep[] = [
  { mark: { bs: '2019.', en: '2019' },
    title: { bs: 'Ideja: zdrava čokolada od zrna do table', en: 'The idea: healthy bean-to-bar chocolate' },
    text: { bs: 'Ona iz Travnika, on sa Ilidže, a život nas je tada odveo u Donji Vakuf, gdje je on radio. Nova sredina, daleko od porodice, i jedna velika želja: da pravimo zdravu čokoladu, od zrna kakaa do table. Kupili smo mašine, među njima i kameni mlin. Ali čist kakao kao sirovina bio je preskup za mali početak.',
            en: 'She is from Travnik, he is from Ilidža, and life had taken us to Donji Vakuf, where he worked. A new town, far from family, and one big wish: to make healthy chocolate, from cocoa bean to bar. We bought the machines, a stone mill among them. But pure cocoa was far too expensive for a small start.' } },
  { mark: { bs: 'Uz kafu', en: 'Over coffee' },
    title: { bs: 'Mašine ne smiju stajati', en: 'The machines can’t stand idle' },
    text: { bs: 'Mlin je mjesecima čekao svoju svrhu. Onda je, jednog dana uz kafu, pala ideja: hajde da probamo s kikirikijem. Ono što je izašlo iznenadilo je i nas: kremasta, svilenkasta tekstura kakvu do tada nismo vidjeli ni na jednom puteru. Nije trebalo dodavati ni ulje ni bilo šta drugo, samo plod i kamen koji ga polako i strpljivo pretvara u puter. Tako je rođena naša puterizacija.',
            en: 'For months the mill waited for a purpose. Then one day, over coffee, came the idea: let’s try peanuts. What came out surprised even us: a creamy, silky texture we had never seen in any nut butter. No oil, nothing added, just the nut and the stone slowly and patiently turning it into butter. That is how our “butterization” was born.' } },
  { mark: { bs: 'Prvi kupci', en: 'First customers' },
    title: { bs: 'Vjetar u leđa', en: 'Wind in our sails' },
    text: { bs: 'Prve tegle podijelili smo i prodali prijateljima i poznanicima. Reakcije su bile sjajne, i upravo nam je to dalo hrabrosti da nastavimo.',
            en: 'We shared and sold our first jars to friends and acquaintances. The feedback was wonderful, and it gave us the courage to keep going.' } },
  { mark: { bs: '2020.', en: '2020' },
    title: { bs: 'Rođen je Bonsai Natural', en: 'Bonsai Natural is born' },
    text: { bs: 'Uz podršku Fondacije Mozaik zvanično smo registrovali biznis i opremili mali, ali sasvim dovoljan prostor za proizvodnju u Donjem Vakufu. Ime Bonsai Natural dobio je po našoj prvoj biljci, malom drvetu koje smo stalno oživljavali jer smo ga zaboravljali zaliti. Sve se dešavalo u jeku pandemije COVID-19 i bojali smo se da niko neće kupovati. Bili smo u krivu: ljudi su se okrenuli zdravijoj ishrani i tegle su počele odlaziti.',
            en: 'With support from the Mozaik Foundation we officially registered the business and equipped a small but perfectly adequate production space in Donji Vakuf. We named it Bonsai Natural after our first plant, a little tree we kept reviving because we kept forgetting to water it. It all happened at the height of the COVID-19 pandemic and we feared no one would buy. We were wrong: people turned to healthier food and the jars started to sell.' } },
  { mark: { bs: 'Plodovi i sjemenke', en: 'Nuts and seeds' },
    title: { bs: 'Od kikirikija do orašastih plodova i sjemenki', en: 'From peanuts to nuts and seeds' },
    text: { bs: 'Kremasta tekstura postala je naš potpis. Kupovali smo nove mašine, a u mlinu su se našli lješnjak, badem, indijski orah, pistacija, susam i bundevine sjemenke, pa i kombinacije s čokoladom, kakaom, cimetom i vanilijom.',
            en: 'The creamy texture became our signature. We bought more machines, and the mill started grinding hazelnuts, almonds, cashews, pistachios, sesame and pumpkin seeds, and blends with chocolate, cocoa, cinnamon and vanilla.' } },
  { mark: { bs: 'Porodica', en: 'Family' },
    title: { bs: 'Najslađi pomoćnik', en: 'The sweetest little helper' },
    text: { bs: 'Tim nam se povećao za jednog malog člana. Beba je posao učinila malo težim, ali i najslađim. Tada sam ja, kao suprug, zasukao rukave i uskočio da pomognem supruzi u njenom biznisu. Butteria je i danas ono što je bila od početka: ženski biznis koji gura cijela porodica.',
            en: 'Our team grew by one tiny member. The baby made the work a little harder, but also the sweetest. That’s when I, as her husband, rolled up my sleeves and stepped in to help my wife with her business. Butteria is still what it was from the start: a woman-owned business carried by the whole family.' } },
  { mark: { bs: 'Rebranding', en: 'Rebrand' },
    title: { bs: 'Bonsai Natural postaje Butteria', en: 'Bonsai Natural becomes Butteria' },
    text: { bs: 'Kad je posao krenuo, odlučili smo se na rebranding, uz podršku Fondacije 787. Novo ime, Butteria, govori tačno ono što radimo, a naše tegle dobile su potpuno nov, privlačniji izgled.',
            en: 'Once the business took off, we decided to rebrand, with support from Foundation 787. The new name, Butteria, says exactly what we do, and our jars got a completely new, more appealing look.' } },
  { mark: { bs: 'Danas', en: 'Today' },
    title: { bs: 'Nazad na Ilidži, bliže vama', en: 'Back in Ilidža, closer to you' },
    text: { bs: 'Vratili smo se na Ilidžu. Polahko smo ušli u dućane zdrave hrane i prodavali preko interneta, tegla po tegla, kupac po kupac. Sada otvaramo i web shop, da vam svjež puter bude udaljen samo nekoliko klikova. A radimo isto kao prvog dana: nemamo skladište, svaku teglu pravimo po narudžbi, polako, na kamenom mlinu.',
            en: 'We have moved back to Ilidža. Step by step we made our way into health food shops and sold online, jar by jar, customer by customer. Now we are opening our web shop, so fresh butter is only a few clicks away. And we still work the way we did on day one: no warehouse, every jar made to order, slowly, on a stone mill.' } }
];

export const STORY_THANKS: { name: string; text: LocalText }[] = [
  { name: 'Fondacija Mozaik', text: { bs: 'Hvala što ste vjerovali u nas na samom početku. Uz vašu podršku registrovali smo biznis i opremili prvi prostor za proizvodnju.', en: 'Thank you for believing in us at the very beginning. With your support we registered the business and equipped our first production space.' } },
  { name: 'Fondacija 787', text: { bs: 'Hvala što ste nas pogurali u rebrandingu. Uz vas je Bonsai Natural prerastao u Butteriu kakvu danas poznajete.', en: 'Thank you for pushing us forward with the rebrand. With you, Bonsai Natural grew into the Butteria you know today.' } }
];

export const STORY_OUTRO: LocalText = {
  bs: 'Krenuli smo po čokoladu, a pronašli nešto svoje. Hvala vam što ste dio ove priče.',
  en: 'We went looking for chocolate and found something of our own. Thank you for being part of this story.'
};
