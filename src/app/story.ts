/* ============================================================
   NAŠA PRIČA (stranica "O nama")
   Svaki korak ima oznaku (godina ili kratka riječ), naslov i tekst, na bosanskom i engleskom.
   ============================================================ */
import { LocalText } from './recipes';

export interface StoryStep { mark: LocalText; title: LocalText; text: LocalText; }

export const STORY_TITLE: LocalText = { bs: 'Krenuli smo po čokoladu, a pronašli puter', en: 'We set out to make chocolate and found butter' };
export const STORY_LEAD: LocalText = {
  bs: 'Butteria nije nastala iz poslovnog plana. Nastala je iz jedne velike ideje, jednog kamenog mlina i kesice kikirikija.',
  en: 'Butteria wasn’t born from a business plan. It was born from one big idea, one stone mill and a bag of peanuts.'
};

export const STORY: StoryStep[] = [
  { mark: { bs: '2019.', en: '2019' },
    title: { bs: 'Ideja: čokolada od zrna do table', en: 'The idea: bean-to-bar chocolate' },
    text: { bs: 'Sve je počelo 2019. godine, sa snom da pravimo pravu čokoladu, od zrna kakaa do table. Kupili smo mašine, među njima i kameni mlin, i krenuli s planovima. Ubrzo smo shvatili da je čist kakao kao sirovina preskup za mali početak.',
            en: 'It all began in 2019 with a dream of making real chocolate, from cocoa bean to bar. We bought the machines, a stone mill among them, and started planning. We soon realised that pure cocoa was far too expensive for a small start.' } },
  { mark: { bs: 'Kameni mlin', en: 'Stone mill' },
    title: { bs: 'Mašine ne smiju stajati', en: 'The machines can’t stand idle' },
    text: { bs: 'Umjesto da mlin skuplja prašinu, sasuli smo u njega kikiriki. Ono što je izašlo iznenadilo je i nas: kremasta, svilenkasta tekstura kakvu do tada nismo vidjeli ni na jednom puteru. Nije trebalo dodavati ni ulje ni bilo šta drugo, samo plod i kamen koji ga polako i strpljivo pretvara u puter. Tako je rođena naša puterizacija.',
            en: 'Instead of letting the mill gather dust, we poured in peanuts. What came out surprised even us: a creamy, silky texture we had never seen in any nut butter. No oil, nothing added, just the nut and the stone slowly and patiently turning it into butter. That is how our “butterization” was born.' } },
  { mark: { bs: 'Svi plodovi', en: 'Every nut' },
    title: { bs: 'Od kikirikija do svih orašastih plodova', en: 'From peanuts to every nut we could find' },
    text: { bs: 'Ta tekstura postala je naš potpis, ono po čemu nas ljudi prepoznaju. Nije prošlo dugo, a u mlinu su se našli lješnjak, badem, indijski orah, pistacija, susam i bundevine sjemenke, svi orašasti plodovi do kojih smo mogli doći.',
            en: 'That texture became our signature, the thing people recognise us by. Before long the mill was grinding hazelnuts, almonds, cashews, pistachios, sesame and pumpkin seeds, every nut we could get our hands on.' } },
  { mark: { bs: 'Pandemija', en: 'Pandemic' },
    title: { bs: 'Hrabar korak u nesigurno vrijeme', en: 'A bold step in uncertain times' },
    text: { bs: 'Registraciju proizvodnje pokrenuli smo u jeku pandemije COVID-19. Iskreno, bojali smo se da niko neće kupovati. Bili smo u krivu: ljudi su se okrenuli zdravijoj ishrani i prve tegle počele su odlaziti.',
            en: 'We registered our production at the height of the COVID-19 pandemic. Honestly, we were afraid no one would buy. We were wrong: people turned to healthier eating and the first jars started to sell.' } },
  { mark: { bs: 'Porodica', en: 'Family' },
    title: { bs: 'Najljepši poklon usput', en: 'The best gift along the way' },
    text: { bs: 'Usput nam je stiglo i prvo dijete. Tada sam ja, kao suprug, zasukao rukave i uskočio da pomognem supruzi u njenom biznisu. Butteria je od tada ostala ono što jeste: ženski biznis koji gura cijela porodica.',
            en: 'Along the way our first child arrived. That’s when I, as her husband, rolled up my sleeves and stepped in to help my wife with her business. Butteria has stayed what it is ever since: a woman-owned business carried by the whole family.' } },
  { mark: { bs: 'Korak po korak', en: 'Step by step' },
    title: { bs: 'Dućani zdrave hrane i internet', en: 'Health food shops and online' },
    text: { bs: 'Polahko smo ulazili u dućane zdrave hrane i prodavali preko interneta, tegla po tegla, kupac po kupac.',
            en: 'Slowly we made our way into health food shops and sold online, jar by jar, customer by customer.' } },
  { mark: { bs: 'Danas', en: 'Today' },
    title: { bs: 'Butteria na dohvat ruke', en: 'Butteria within reach' },
    text: { bs: 'Sada otvaramo i web shop, da vam svjež puter bude udaljen samo nekoliko klikova. Radimo isto kao prvog dana: polako, na kamenom mlinu, svaku teglu po narudžbi.',
            en: 'Now we are opening our web shop, so fresh butter is only a few clicks away. We still work the way we did on day one: slowly, on a stone mill, every jar made to order.' } }
];

export const STORY_OUTRO: LocalText = {
  bs: 'Krenuli smo po čokoladu, a pronašli nešto svoje. Hvala vam što ste dio ove priče.',
  en: 'We went looking for chocolate and found something of our own. Thank you for being part of this story.'
};
