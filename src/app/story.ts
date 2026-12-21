/* ============================================================
   NAŠA PRIČA (stranica "O nama")
   Svaki korak ima oznaku (godina ili kratka riječ), naslov i tekst, na bosanskom i engleskom.
   ============================================================ */
import { LocalText } from './recipes';

export interface StoryImage { src: string; alt: LocalText; w: number; h: number; }
export interface StoryStep { mark: LocalText; title: LocalText; text: LocalText; images?: StoryImage[]; compare?: boolean; }

export const STORY_TITLE: LocalText = { bs: 'Krenuli smo po čokoladu, a pronašli puter', en: 'We set out to make chocolate and found butter' };
export const STORY_LEAD: LocalText = {
  bs: 'Butteria nije nastala iz poslovnog plana, nego iz jedne velike ideje, jednog kamenog mlina i kesice kikirikija. Ovo je naša priča, od Bonsai Naturala do Butterie.',
  en: 'Butteria wasn’t born from a business plan, but from one big idea, one stone mill and a bag of peanuts. This is our story, from Bonsai Natural to Butteria.'
};

export const STORY: StoryStep[] = [
  { mark: { bs: '2019.', en: '2019' },
    title: { bs: 'Ideja: zdrava čokolada od zrna do table', en: 'The idea: healthy bean-to-bar chocolate' },
    text: { bs: 'Život nas je tada odveo u Donji Vakuf. Nova sredina, daleko od porodice, i jedna velika želja: praviti zdravu čokoladu, od zrna kakaa do table. Kupili smo mašine, među njima i kameni mlin. Ali čist kakao bio je preskup za mali početak.',
            en: 'Life had taken us to Donji Vakuf. A new town, far from family, and one big wish: to make healthy chocolate, from cocoa bean to bar. We bought the machines, a stone mill among them. But pure cocoa was far too expensive for a small start.' } },
  { mark: { bs: 'Uz kafu', en: 'Over coffee' },
    title: { bs: 'Mlin ne smije stajati', en: 'The mill can’t stand idle' },
    text: { bs: 'Mlin je mjesecima čekao svoju svrhu. Onda je jednog dana, uz kafu, pala ideja: hajde da probamo s kikirikijem. Ono što je izašlo iznenadilo je i nas: kremasta, svilenkasta tekstura, bez ijedne dodane kapi ulja. Samo plod i kamen koji ga strpljivo pretvara u puter. Tako je počela naša puterizacija.',
            en: 'For months the mill waited for a purpose. Then one day, over coffee, came the idea: let’s try peanuts. What came out surprised even us: a creamy, silky texture without a single drop of added oil. Just the nut and the stone patiently turning it into butter. That is how our “butterization” began.' },
    images: [
      { src: 'img/proces-mlin.jpg', alt: { bs: 'Sipanje ploda u kameni mlin', en: 'Pouring nuts into the stone mill' }, w: 800, h: 800 },
      { src: 'img/proces-kikiriki.jpg', alt: { bs: 'Kremasti kikiriki puter u kamenom mlinu', en: 'Creamy peanut butter in the stone mill' }, w: 636, h: 1000 }
    ] },
  { mark: { bs: 'Prvi kupci', en: 'First customers' },
    title: { bs: 'Vjetar u leđa', en: 'Wind in our sails' },
    text: { bs: 'Prve tegle otišle su prijateljima i poznanicima. Reakcije su bile toliko dobre da nismo imali izbora: nastavili smo.',
            en: 'Our first jars went to friends and acquaintances. The feedback was so good that we had no choice: we kept going.' } },
  { mark: { bs: '2020.', en: '2020' },
    title: { bs: 'Rođen je Bonsai Natural', en: 'Bonsai Natural is born' },
    text: { bs: 'Uz podršku Fondacije Mozaik registrovali smo biznis i opremili mali prostor za proizvodnju u Donjem Vakufu. Ime Bonsai Natural dali smo po našoj prvoj biljci, malom drvetu koje smo stalno spašavali jer smo ga zaboravljali zaliti. Bila je to godina pandemije i bojali smo se da niko neće kupovati. Desilo se suprotno: ljudi su se okrenuli zdravijoj hrani, a tegle su počele odlaziti.',
            en: 'With support from the Mozaik Foundation we registered the business and equipped a small production space in Donji Vakuf. We named it Bonsai Natural after our first plant, a little tree we kept rescuing because we kept forgetting to water it. It was the year of the pandemic and we feared no one would buy. The opposite happened: people turned to healthier food and the jars started to sell.' } },
  { mark: { bs: 'Plodovi i sjemenke', en: 'Nuts and seeds' },
    title: { bs: 'Od kikirikija do jedanaest okusa', en: 'From peanuts to eleven flavours' },
    text: { bs: 'Kremasta tekstura postala je naš potpis. Uz kikiriki su u mlin stigli lješnjak, badem, indijski orah, pistacija, susam i bundevine sjemenke, a onda i kombinacije s čokoladom, kakaom, cimetom i vanilijom.',
            en: 'The creamy texture became our signature. After peanuts came hazelnuts, almonds, cashews, pistachios, sesame and pumpkin seeds, and then blends with chocolate, cocoa, cinnamon and vanilla.' },
    images: [
      { src: 'img/proces-cokolada.jpg', alt: { bs: 'Puter s čokoladom u kamenom mlinu', en: 'Chocolate butter in the stone mill' }, w: 667, h: 1000 }
    ] },
  { mark: { bs: 'Porodica', en: 'Family' },
    title: { bs: 'Najslađi pomoćnik', en: 'The sweetest little helper' },
    text: { bs: 'Tim nam se povećao za jednog malog člana. Beba je posao učinila malo težim, ali i najslađim. Podijelili smo uloge, zasukali rukave i Butteria je postala prava porodična priča.',
            en: 'Our team grew by one tiny member. The baby made the work a little harder, but also the sweetest. We shared the roles, rolled up our sleeves, and Butteria became a true family story.' } },
  { mark: { bs: 'Rebranding', en: 'Rebrand' },
    title: { bs: 'Bonsai Natural postaje Butteria', en: 'Bonsai Natural becomes Butteria' },
    text: { bs: 'Kad je posao stao na noge, uz podršku Fondacije 787 odlučili smo se na rebranding. Novo ime, Butteria, kaže tačno ono što radimo, a tegle su dobile nov, svježiji izgled.',
            en: 'Once the business found its feet, with support from Foundation 787 we decided to rebrand. The new name, Butteria, says exactly what we do, and the jars got a fresh new look.' },
    compare: true },
  { mark: { bs: 'Danas', en: 'Today' },
    title: { bs: 'Nazad na Ilidži, bliže vama', en: 'Back in Ilidža, closer to you' },
    text: { bs: 'Vratili smo se na Ilidžu, a porodica Butteria je u međuvremenu dobila još jednog malog člana. Sada imamo dva najslađa pomoćnika, a probnih tegli nikad dovoljno. Tegla po tegla i kupac po kupac, ušli smo u radnje zdrave hrane širom BiH, a sada i u vlastiti web shop. Mlin i dalje radi kao prvog dana: polahko, na kamenu.',
            en: 'We have moved back to Ilidža, and in the meantime the Butteria family welcomed one more little member. Now we have two of the sweetest helpers, and never enough tasting jars. Jar by jar and customer by customer, we found our way into health food shops across Bosnia and Herzegovina, and now into our own web shop. The mill still works the way it did on day one: slowly, on stone.' } }
];

export const STORY_THANKS: { name: string; text: LocalText }[] = [
  { name: 'Fondacija Mozaik', text: { bs: 'Hvala što ste vjerovali u nas na samom početku. Uz vašu podršku registrovali smo biznis i opremili prvi prostor za proizvodnju.', en: 'Thank you for believing in us at the very beginning. With your support we registered the business and equipped our first production space.' } },
  { name: 'Fondacija 787', text: { bs: 'Hvala što ste nas pogurali u rebrandingu. Uz vas je Bonsai Natural prerastao u Butteriu kakvu danas poznajete.', en: 'Thank you for pushing us forward with the rebrand. With you, Bonsai Natural grew into the Butteria you know today.' } }
];

export const STORY_OUTRO: LocalText = {
  bs: 'Krenuli smo po čokoladu, a pronašli nešto svoje. Hvala vam što ste dio ove priče.',
  en: 'We went looking for chocolate and found something of our own. Thank you for being part of this story.'
};
