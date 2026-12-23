import { EmailEditorComponent } from './email-editor.component';
import { KomentariComponent } from './komentari.component';
import { DatumComponent } from './datum.component';
import { FaktureComponent } from './fakture.component';
import { ProizvodnjaComponent } from './proizvodnja.component';
import { NarudzbeRadnjiComponent } from './narudzbe-radnji.component';
import { PrenosComponent } from './prenos.component';
import { defaultAllergens, defaultIngredients, TRACES } from './ingredients';
import { translations } from './translations';
import { REVIEWS, Review } from './reviews';
import { RECIPES, RECIPE_HERO_IMAGE, LocalText, Recipe } from './recipes';
import { FEATURED_PRODUCTS } from './featured';
import { LOCATIONS, PICKUP } from './locations';
import { MUNICIPALITIES, Municipality, plain } from './municipalities';
import { RAW_RECIPES, JAR_NET } from './sirovine';
import { STORY, STORY_TITLE, STORY_LEAD, STORY_OUTRO, STORY_THANKS } from './story';
import { butterColor } from './colors';
import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService, errorText } from './api';

interface Product { id:string; name:string; description:string; price:number; imageUrl?:string|null; isActive:boolean; weightGrams?:number|null; ingredients?:string|null; allergens?:string|null; }
/** Jedan puter (isti naziv) sa svim veličinama tegle (npr. 200 g i 650 g). Svaka veličina je zaseban proizvod na serveru. */
interface ProductGroup { key:string; name:string; variants:Product[]; }
interface Settings { shopName:string; shopEmail?:string|null; currency:string; shippingPrice:number|null; shippingPriceHeavy?:number|null; heavyFromKg?:number|null; freeShippingFrom:number|null; minimumOrderAmount:number|null; deliveryDaysMin:number|null; deliveryDaysMax:number|null; cashOnDelivery:boolean; isActive:boolean; }
interface Item { productName:string; quantity:number; unitPrice:number; weightGrams?:number|null; }
interface MixRow { name:string; s200:number; s650:number; kg:number; revenue:number; }
interface Order { id:string; customerName:string; customerPhone:string; customerEmail?:string; address:string; city?:string; postalCode?:string; note?:string; total:number; shippingPrice:number; status:string; createdAtUtc:string; estimatedDeliveryDate?:string; trackingNumber?:string; items:Item[]; }
type View = 'home'|'shop'|'recepti'|'o-nama'|'korpa'|'gdje-kupiti';
type SizeKey = 's200'|'s650';
interface SizeDraft { enabled:boolean; wasActive:boolean; id:string|null; price:number|null; imageUrl:string; file:File|null; }

const VIEWS: View[] = ['shop','recepti','o-nama','korpa','gdje-kupiti'];
const SIZES: readonly {key:SizeKey;grams:number}[] = [{key:'s200',grams:200},{key:'s650',grams:650}];
const cartKey = 'butteria-web-cart';
const norm = (s:string) => s.trim().toLocaleLowerCase('bs');
/** Tegle do 400 g idu u "200 g" mjesto, veće u "650 g". */
const slotOf = (p:Product):SizeKey => (p.weightGrams ?? 200) > 400 ? 's650' : 's200';
function groupProducts(list:Product[]):ProductGroup[] {
  const map = new Map<string,ProductGroup>();
  for (const p of list) { const k = norm(p.name); let g = map.get(k); if (!g) { g = {key:k, name:p.name.trim(), variants:[]}; map.set(k, g); } g.variants.push(p); }
  for (const g of map.values()) g.variants.sort((a,b) => (a.weightGrams ?? 0) - (b.weightGrams ?? 0));
  return [...map.values()];
}
const SHOP_EMAIL = 'butteriabih@gmail.com';
/** Email za poruke kupaca (Česta pitanja). Kad info@butteria.ba počne primati poštu (Cloudflare Email Routing), ovdje upisati 'info@butteria.ba'. */
const CONTACT_EMAIL = SHOP_EMAIL;
/** Mobitel: bez razmaka i crtica, +387 / 00387 postaje 0. Ispravan počinje sa 06 i ima 9 ili 10 cifara (isto provjerava server). */
const cleanPhone = (v:string) => (v||'').replace(/[\s\-\/.()]/g,'').replace(/^(\+|00)387/,'0');
const phoneOk = (v:string) => /^06\d{7,8}$/.test(cleanPhone(v));
const blankCheckout = () => ({customerName:'',customerPhone:'',customerEmail:'',address:'',city:'',postalCode:'',note:''});
const blankSize = (enabled:boolean):SizeDraft => ({enabled,wasActive:false,id:null,price:null,imageUrl:'',file:null});
const blankProduct = () => ({name:'',description:'',ingredients:'',allergens:'',isActive:true,sizes:{s200:blankSize(true),s650:blankSize(true)} as Record<SizeKey,SizeDraft>});
const blankSettings = () => ({shopName:'Butteria',shopEmail:'',shippingPrice:null as number|null,freeShippingFrom:null as number|null,minimumOrderAmount:0,deliveryDaysMin:5,deliveryDaysMax:7,isActive:false,shippingPriceHeavy:null as number|null,heavyFromKg:10 as number|null});

@Component({selector:'app-root',standalone:true,imports:[CommonModule,FormsModule,DatumComponent,KomentariComponent,EmailEditorComponent,FaktureComponent,ProizvodnjaComponent,NarudzbeRadnjiComponent,PrenosComponent],templateUrl:'./app.component.html'})
export class AppComponent implements OnInit, OnDestroy {
  /** Objavljeni komentari iz admina idu prvi, zatim stalni iz reviews.ts. */
  reviews:Review[] = REVIEWS;
  readonly recipes = RECIPES;
  readonly sugarFreeRecipes = RECIPES.filter(r=>r.sugarFree);
  onlySugarFree=false;
  /** Otvoreni recept (prozor); null = zatvoreno */
  recipe:Recipe|null=null;
  readonly story = STORY; readonly storyTitle = STORY_TITLE; readonly storyLead = STORY_LEAD; readonly storyOutro = STORY_OUTRO; readonly storyThanks = STORY_THANKS;
  readonly recipeHeroImage = RECIPE_HERO_IMAGE;
  readonly locations = LOCATIONS;
  readonly sizeKeys = SIZES;
  readonly year = new Date().getFullYear();
  /** Gradovi redom kako su upisani u locations.ts, sa svojim radnjama. */
  readonly cities:{city:string;shops:{l:typeof LOCATIONS[number];i:number}[]}[] = LOCATIONS.reduce((acc,l,i)=>{let c=acc.find(x=>x.city===l.city);if(!c){c={city:l.city,shops:[]};acc.push(c);}c.shops.push({l,i});return acc;},[] as {city:string;shops:{l:typeof LOCATIONS[number];i:number}[]}[]);
  cityFilter='Sarajevo'; activeStore=-1; geoBusy=false; geoMsg='';
  get cityShops(){return this.cities.find(c=>c.city===this.cityFilter)?.shops??[];}
  /* ---------- Karta radnji (Leaflet + OpenStreetMap, bez API ključa) ---------- */
  private map:any=null; private markers:any[]=[];
  @ViewChild('storeMap') set storeMapEl(el:ElementRef<HTMLElement>|undefined){if(el)this.initMap(el.nativeElement);else{this.map?.remove();this.map=null;this.markers=[];}}
  private loadLeaflet():Promise<any>{
    const w=window as any; if(w.L)return Promise.resolve(w.L);
    return new Promise((res,rej)=>{
      const css=document.createElement('link');css.rel='stylesheet';css.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';document.head.appendChild(css);
      const js=document.createElement('script');js.src='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';js.onload=()=>res(w.L);js.onerror=rej;document.head.appendChild(js);
    });
  }
  private async initMap(el:HTMLElement){
    let L:any; try{L=await this.loadLeaflet();}catch{this.geoMsg=this.tr('Karta se nije učitala. Osvježite stranicu.');return;}
    if(this.map)this.map.remove();
    this.map=L.map(el,{scrollWheelZoom:false,zoomControl:true});
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(this.map);
    this.markers=LOCATIONS.map((l,i)=>{
      if(l.lat==null||l.lng==null)return null;
      const m=L.marker([l.lat,l.lng],{icon:this.pin(L,false),title:l.name,keyboard:true}).addTo(this.map);
      m.bindPopup(`<b>${l.name}</b><br>${l.address}, ${l.city}`);
      m.on('click',()=>{this.activeStore=i;this.cityFilter=l.city;this.refreshPins();});
      return m;
    });
    this.showCity(this.cityFilter);
  }
  private pin(L:any,on:boolean){return L.divIcon({className:'bt-pin'+(on?' on':''),html:'<span></span>',iconSize:on?[34,34]:[22,22],iconAnchor:on?[17,17]:[11,11]});}
  private refreshPins(){const L=(window as any).L;if(!L)return;this.markers.forEach((m,i)=>{if(!m)return;m.setIcon(this.pin(L,i===this.activeStore));m.setZIndexOffset(i===this.activeStore?1000:0);});}
  showCity(city:string){
    this.cityFilter=city;this.activeStore=-1;this.refreshPins();
    const pts=LOCATIONS.filter(l=>l.city===city&&l.lat!=null).map(l=>[l.lat,l.lng]);
    if(!this.map||!pts.length)return;
    if(pts.length===1)this.map.setView(pts[0],15);else this.map.fitBounds(pts,{padding:[50,50],maxZoom:15});
  }
  focusStore(i:number){
    const l=LOCATIONS[i];this.cityFilter=l.city;this.activeStore=i;this.refreshPins();
    if(this.map&&l.lat!=null){this.map.setView([l.lat,l.lng],16,{animate:true});this.markers[i]?.openPopup();}
  }
  nearestStore(){
    if(!navigator.geolocation){this.geoMsg=this.tr('Vaš preglednik ne podržava lokaciju.');return;}
    this.geoBusy=true;this.geoMsg='';
    navigator.geolocation.getCurrentPosition(p=>{
      const {latitude:a,longitude:b}=p.coords;let best=-1,bd=1e9;
      LOCATIONS.forEach((l,i)=>{if(l.lat==null||l.lng==null)return;const d=Math.hypot(l.lat-a,(l.lng-b)*Math.cos(a*Math.PI/180));if(d<bd){bd=d;best=i;}});
      this.geoBusy=false;if(best>=0){this.focusStore(best);this.geoMsg=this.tr('Najbliža radnja:')+' '+LOCATIONS[best].name+' ('+Math.round(bd*111)+' km)';}
    },()=>{this.geoBusy=false;this.geoMsg=this.tr('Lokacija nije dozvoljena. Izaberite grad iznad.');},{timeout:10000,maximumAge:600000});
  }
  /** Slike radnji koje nisu (još) dodane: kartica tada pokazuje inicijal. */
  missingImg=new Set<number>();
  mapLink(i:number){const l=LOCATIONS[i];if(l.mapsUrl)return l.mapsUrl;return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(`${l.address}, ${l.city}`);}

  language:'bs'|'en'='bs';
  setLanguage(value:'bs'|'en'){this.language=value;localStorage.setItem('butteria-web-lang',value);document.documentElement.lang=value;document.documentElement.dir='ltr';}
  private initLanguage(){const v=localStorage.getItem('butteria-web-lang');this.setLanguage(v==='en'?'en':'bs');}
  tr(value:string):string {return this.language==='bs'?value:(translations[value]?.[this.language]??value);}
  t(text:LocalText|undefined):string {return text?text[this.language]:'';}
  /** Sastojci iz admina, a ako nisu upisani – iz ingredients.ts. */
  ingredientsOf(p:Product):string {return (p.ingredients||'').trim()||defaultIngredients(p.name,this.language);}
  /** Alergeni iz admina, a ako nisu upisani – iz ingredients.ts. */
  allergensOf(p:Product):string {return (p.allergens||'').trim()||defaultAllergens(p.name,this.language);}
  get traces():string {return TRACES[this.language];}

  /* ---------- Stranice (#shop, #recepti, #o-nama, #korpa) ---------- */
  view:View='home'; step:1|2=1; 
  @HostListener('window:hashchange') onHashChange(){this.applyHash();}
  @HostListener('document:keydown.escape') onEscape(){this.recipe=null;this.contactOpen=false;this.reviewOpen=false;this.thankYou=null;this.muniOpen=false;this.activeOrder=null;}
  private applyHash(){
    const h=location.hash.slice(1);
    if(h!=='recepti')this.recipe=null;
    if(h==='admin'){if(this.mode!=='admin')void this.openAdmin();return;}
    if(h==='kontakt')return;
    if(this.mode==='admin'){this.mode='store';void this.refreshStore();}
    const v:View=(VIEWS as string[]).includes(h)?h as View:'home';
    if(v!==this.view){this.view=v;if(v==='korpa')this.step=1;this.jumpTo();}
  }
  /** Zatvara mobilni meni. Ne vraća false, jer Angular tada poništi klik na link. */
  closeNav(t:HTMLInputElement):void{t.checked=false;}
  /** Dodir u zaglavlju zatvara meni, osim na samoj ikoni menija (ona ga otvara i zatvara). */
  headerTap(e:Event,t:HTMLInputElement):void{if(!(e.target as Element).closest('.bt-burger,.bt-toggle'))this.closeNav(t);}
  /** Prelaz između korpe i podataka. Pomjera se tek kad se novi korak iscrta (inače preglednik, naročito na mobitelu, ostane kod dugmeta), i to odmah, bez animacije. */
  goStep(s:1|2){this.step=s;this.error='';this.jumpTo(s===2?'.bt-ship-form':'');}
  /** Odmah pomjeri ekran na element ispod zaglavlja (prazno = vrh stranice), tek kad se novi sadržaj iscrta. */
  private jumpTo(sel='',focus=''){setTimeout(()=>{
    if(focus)(document.querySelector(focus) as HTMLElement|null)?.focus({preventScroll:true});
    const el=sel?document.querySelector(sel):null, head=document.querySelector('.bt-header')?.getBoundingClientRect().height??0;
    window.scrollTo({top:el?Math.max(0,el.getBoundingClientRect().top+window.scrollY-head-12):0,behavior:'instant'});});}

  private api=inject(ApiService);
  private readonly base='/api/public/butteria/shop';
  mode:'store'|'admin'='store'; tab:'products'|'orders'|'settings'|'reports'|'fakture'|'proizvodnja'|'komentari'='orders';
  reportFrom=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Sarajevo'}).slice(0,7)+'-01';
  reportTo=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Sarajevo'});
  reportLoadedFrom=''; reportLoadedTo=''; reportLoadedGroup='';
  printReport(){if(this.reportBusy||this.reportError||!this.reportRows.length)return;document.body.classList.add('printing-sales-report');try{window.print();}finally{document.body.classList.remove('printing-sales-report');}}
  reportGroup='month'; reportBusy=false; reportError='';
  reportRows:{period:string;orders:number;completed:number;cancelled:number;pending:number;revenue:number;shipping:number;pendingValue:number}[]=[];
  get reportTotal(){return this.reportRows.reduce((a,b)=>a+b.revenue,0);}
  get reportCompleted(){return this.reportRows.reduce((a,b)=>a+b.completed,0);}
  get reportShipping(){return this.reportRows.reduce((a,b)=>a+b.shipping,0);}
  get reportMax(){return Math.max(1,...this.reportRows.map(x=>x.revenue));}
  /* ---------- Analiza okusa i gramaža + plan proizvodnje ---------- */
  mixRows:MixRow[]=[]; planRows:MixRow[]=[]; planRaw:{name:string;kg:number}[]=[]; planMissing:string[]=[];
  planOrders=0; planParcels=0; mixOrders=0; mixDays=1; mixBusy=false; mixError='';
  private orderDetails=new Map<string,Order>();
  get mixTotalKg(){return this.mixRows.reduce((a,b)=>a+b.kg,0);}
  get mix200(){return this.mixRows.reduce((a,b)=>a+b.s200,0);}
  get mix650(){return this.mixRows.reduce((a,b)=>a+b.s650,0);}
  get mixMaxKg(){return Math.max(0.001,...this.mixRows.map(r=>r.kg));}
  get plan200(){return this.planRows.reduce((a,b)=>a+b.s200,0);}
  get plan650(){return this.planRows.reduce((a,b)=>a+b.s650,0);}
  get planKg(){return this.planRows.reduce((a,b)=>a+b.kg,0);}
  mixColor(name:string){return butterColor(name);}
  /** Veličina stavke: po nazivu i cijeni (oba pakovanja imaju isti naziv). */
  private itemSize(it:Item):SizeKey{
    if(it.weightGrams)return it.weightGrams>400?'s650':'s200';
    const c=this.adminProducts.filter(p=>norm(p.name)===norm(it.productName));
    if(!c.length)return /650/.test(it.productName)?'s650':'s200';
    const best=c.reduce((a,b)=>Math.abs(b.price-it.unitPrice)<Math.abs(a.price-it.unitPrice)?b:a);
    return slotOf(best);}
  private async withItems(list:Order[]){
    const need=list.filter(o=>!o.items?.length&&!this.orderDetails.has(o.id));
    for(let i=0;i<need.length;i+=6)await Promise.all(need.slice(i,i+6).map(async o=>{try{this.orderDetails.set(o.id,await firstValueFrom(this.api.get<Order>('/api/admin/shop/orders/'+o.id)));}catch{/* preskoči */}}));
    return list.map(o=>o.items?.length?o:(this.orderDetails.get(o.id)??o));}
  private aggregate(list:Order[]):MixRow[]{
    const m=new Map<string,MixRow>();
    for(const o of list)for(const it of o.items??[]){
      const name=it.productName.replace(/\s*\d+\s*g\b/i,'').trim(),k=norm(name),sz=this.itemSize(it);
      const r=m.get(k)??{name,s200:0,s650:0,kg:0,revenue:0};
      if(sz==='s650')r.s650+=it.quantity;else r.s200+=it.quantity;
      r.kg+=it.quantity*JAR_NET[sz]/1000;r.revenue+=it.quantity*it.unitPrice;m.set(k,r);}
    return [...m.values()].sort((a,b)=>b.kg-a.kg);}
  private dayOf(o:Order){return new Date(o.createdAtUtc).toLocaleDateString('sv-SE',{timeZone:'Europe/Sarajevo'});}
  async loadMix(from:string,to:string){if(!from||!to||from>to)return;this.mixBusy=true;this.mixError='';try{
    const all=await firstValueFrom(this.api.get<Order[]>('/api/admin/shop/orders'));this.orders=all;
    if(!this.adminProducts.length)this.adminProducts=await firstValueFrom(this.api.get<Product[]>('/api/admin/shop/products'));
    const sold=await this.withItems(all.filter(o=>o.status!=='Cancelled'&&this.dayOf(o)>=from&&this.dayOf(o)<=to));
    this.mixOrders=sold.length;this.mixRows=this.aggregate(sold);
    this.mixDays=Math.max(1,Math.round((Date.parse(to)-Date.parse(from))/864e5)+1);
    // Plan proizvodnje je u posebnom tabu Proizvodnja (proizvodnja.component.ts).
  }catch(e){this.mixError=errorText(e);}finally{this.mixBusy=false;}}
  async loadReport(){if(this.reportBusy)return;void this.loadMix(this.reportFrom,this.reportTo);this.reportRows=[];this.reportError='';if(!this.reportFrom||!this.reportTo||this.reportFrom>this.reportTo){this.reportError='Provjerite datume / Check dates';return;}this.reportBusy=true;try{const from=this.reportFrom,to=this.reportTo,group=this.reportGroup;const q=new URLSearchParams({from,to,group});this.reportRows=await firstValueFrom(this.api.get<typeof this.reportRows>('/api/admin/shop/sales-report?'+q.toString()));this.reportLoadedFrom=from;this.reportLoadedTo=to;this.reportLoadedGroup=group;}catch(e){this.reportError=errorText(e);}finally{this.reportBusy=false;}}
  authenticated=false; email=''; password=''; busy=false; loading=true; error='';
  adminError=''; adminNotice=''; adminBusy=false;
  products:Product[]=[]; adminProducts:Product[]=[]; orders:Order[]=[];
  groups:ProductGroup[]=[]; featuredGroups:ProductGroup[]=[]; adminGroups:ProductGroup[]=[];
  selectedSize:Record<string,string>={};
  settings:Settings|null=null; settingsDraft=blankSettings(); cart:Record<string,number>={};
  checkout=blankCheckout(); draft=blankProduct(); editKey:string|null=null;
  activeOrder:Order|null=null; statusDraft='New'; deliveryDraft=''; trackingDraft='';
  receipt:{id:string;total:number;estimatedDeliveryDate?:string;emailSent:boolean}|null=null;
  ngOnInit(){this.initLanguage();this.loadCart();void this.refreshStore();this.applyHash();this.startReviews();}
  ngOnDestroy(){if(this.revTimer)clearInterval(this.revTimer);}

  /* ---------- "Rekli su uz kašiku": kružni slajd, 3 u fokusu ---------- */
  revIndex=0; private revTimer:ReturnType<typeof setInterval>|null=null; private revPaused=false;
  private startReviews(){if(this.reviews.length<2)return;const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;if(reduce)return;this.revTimer=setInterval(()=>{if(!this.revPaused&&!this.revDragging&&this.view==='home'&&!document.hidden)this.revNext();},5000);}
  revNext(){this.revIndex=(this.revIndex+1)%this.reviews.length;}
  revPrev(){this.revIndex=(this.revIndex-1+this.reviews.length)%this.reviews.length;}
  revPause(p:boolean){this.revPaused=p;}
  /** Guranje kartica prstom ili mišem; vertikalni pokret ostaje običan skrol (touch-action:pan-y). */
  revDx=0; revDragging=false; private revStart:{id:number;x:number}|null=null;
  revDown(e:PointerEvent){if(this.reviews.length<2||!e.isPrimary||e.button!==0)return;this.revStart={id:e.pointerId,x:e.clientX};}
  revMove(e:PointerEvent){
    if(!this.revStart||e.pointerId!==this.revStart.id)return;
    const dx=e.clientX-this.revStart.x;
    if(!this.revDragging){if(Math.abs(dx)<6)return;this.revDragging=true;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);}
    this.revDx=Math.max(-320,Math.min(320,dx));
  }
  revUp(e:PointerEvent,cancelled=false){
    if(!this.revStart||e.pointerId!==this.revStart.id)return;
    const dx=this.revDx,dragged=this.revDragging;this.revStart=null;this.revDragging=false;this.revDx=0;
    if(!dragged)return;
    if(!cancelled&&Math.abs(dx)>=40){if(dx<0)this.revNext();else this.revPrev();}
    if(this.revTimer){clearInterval(this.revTimer);this.revTimer=null;this.startReviews();}
  }
  /** Položaj kartice u odnosu na srednju: m2,m1,0,1,2; skrivene čekaju lijevo (xl) ili desno (xr). */
  revPos(i:number){const n=this.reviews.length;let d=(i-this.revIndex+n)%n;if(d>n/2)d-=n;return d<-2?'xl':d>2?'xr':String(d).replace('-','m');}
  revColor(product:string){return '--c:'+butterColor(product);}

  /* ---------- Forma "Napiši svoj komentar": stiže vlasniku na WhatsApp ili email ---------- */
  /** Zatvara izbor tek nakon što link otvori aplikaciju. Ne smije vratiti false (npr. contactOpen=false u predlošku), jer Angular tada poništi klik na link. */
  closeContact():void{setTimeout(()=>{this.contactOpen=false;},400);}
  contactOpen=false; readonly contactEmail=CONTACT_EMAIL;
  reviewOpen=false; reviewSent=false;
  reviewDraft={product:'',text:'',name:'',about:'',consent:false};
  get butterNames(){return this.groups.map(g=>g.name);}
  openReview(){this.reviewOpen=true;this.reviewSent=false;}
  closeReview(){this.reviewOpen=false;}
  /** Prikaz imena na stranici: "Mirza Banda" -> "Mirza B." */
  shortName(full:string){const p=full.trim().split(/\s+/);return p.length>1?`${p[0]} ${p[p.length-1].charAt(0).toUpperCase()}.`:p[0]??'';}
  reviewBusy=false; reviewError=''; reviewHp='';
  async sendReview(){
    const d=this.reviewDraft; if(this.reviewBusy||!d.consent||!d.product||!d.text.trim()||!d.name.trim())return;
    this.reviewBusy=true;this.reviewError='';
    try{
      await firstValueFrom(this.api.post(this.base+'/reviews',{product:d.product,text:d.text.trim(),name:d.name.trim(),about:d.about.trim(),consent:true,website:this.reviewHp}));
      this.reviewSent=true;this.reviewDraft={product:'',text:'',name:'',about:'',consent:false};
    }catch(e){this.reviewError=errorText(e)||this.tr('Komentar nije poslan. Pokušajte ponovo za minutu.');}
    finally{this.reviewBusy=false;}
  }

  /* ---------- Proizvodi i veličine tegle ---------- */
  variantOf(g:ProductGroup):Product{return g.variants.find(v=>v.id===this.selectedSize[g.key])??g.variants[0];}
  pick(g:ProductGroup,p:Product){this.selectedSize[g.key]=p.id;}
  /** Boja putera sa etikete (colors.ts) kao CSS varijabla --c na kartici. */
  cardStyle(g:ProductGroup){return '--c:'+butterColor(g.name);}
  label(p:Product){return p.weightGrams?`${p.name} · ${p.weightGrams} g`:p.name;}
  private buildGroups(){
    this.groups=groupProducts(this.products);
    const wanted=FEATURED_PRODUCTS.map(norm);
    const picked=wanted.map(k=>this.groups.find(g=>g.key===k)).filter((g):g is ProductGroup=>!!g);
    for(const g of this.groups){if(picked.length>=4)break;if(!picked.includes(g))picked.push(g);}
    this.featuredGroups=picked.slice(0,4);
  }

  /* ---------- Korpa ---------- */
  get cartProducts(){return this.products.filter(p=>this.quantity(p)>0);}
  get cartCount(){return this.cartProducts.reduce((n,p)=>n+this.quantity(p),0);}
  get subtotal(){return this.cartProducts.reduce((n,p)=>n+p.price*this.quantity(p),0);}
  /* Dostava: lično preuzimanje 0 KM; brza pošta po težini paketa.
     Mala tegla (200 g) teži 350 g, velika (650 g) 1000 g, ambalaža 350 g.
     Do 10 kg = 10 KM, preko 10 kg = 15 KM. */
  readonly pickup = PICKUP;
  readonly deliveryDays = '5–7';
  delivery:'post'|'pickup'='post'; claimOk=false;
  get weightGrams(){return this.cartProducts.reduce((n,p)=>n+(slotOf(p)==='s650'?1000:350)*this.quantity(p),0)+(this.cartCount?350:0);}
  get weightKg(){return Math.round(this.weightGrams/100)/10;}
  get shipping():number|null{if(this.delivery==='pickup'||!this.cartCount)return 0;return this.weightGrams<=this.heavyLimit?this.priceLight:this.priceHeavy;}
  /* Novi server šalje cijene dostave u postavkama; stari ne, pa vrijede 10/15 KM. */
  private get newShipping(){return this.settings?.shippingPriceHeavy!=null;}
  get priceLight(){return this.newShipping?Number(this.settings!.shippingPrice??10):10;}
  get priceHeavy(){return this.newShipping?Number(this.settings!.shippingPriceHeavy):15;}
  get heavyLimit(){return (this.newShipping?Number(this.settings!.heavyFromKg??10):10)*1000;}
  get total(){return this.subtotal+(this.shipping??0);}
  get canCheckout(){return !!this.settings?.isActive&&this.settings.cashOnDelivery&&this.cartCount>0;}
  setDelivery(d:'post'|'pickup'){this.delivery=d;this.error='';}
  /* Obavezno: sve osim emaila i napomene. Razmaci se ne računaju. */
  tried=false;
  get missing():string[]{const c=this.checkout,m:string[]=[];
    if(c.customerName.trim().length<3)m.push('name');
    if(!phoneOk(c.customerPhone))m.push('phone');
    if(c.customerEmail.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.customerEmail.trim()))m.push('email');
    if(this.delivery==='post'){
      if(c.address.trim().length<3)m.push('address');
      if(c.city.trim().length<2)m.push('city');
      if(!/^\d{5}$/.test(c.postalCode.trim()))m.push('postalCode');}
    return m;}
  /* Pogrešan broj se javlja čim kupac izađe iz polja, ne tek na potvrdi. */
  phoneLeft=false;
  get badPhone(){return !phoneOk(this.checkout.customerPhone)&&(this.tried||(this.phoneLeft&&!!this.checkout.customerPhone.trim()));}
  bad(f:string){return this.tried&&this.missing.includes(f);}
  shippingFor(d:'post'|'pickup'){if(d==='pickup')return this.tr('Besplatno');const w=this.weightGrams;return (w<=this.heavyLimit?this.priceLight:this.priceHeavy)+' KM';}

  /* Općina: prijedlozi dok kupac kuca, poštanski broj se sam upiše. */
  muniOpen=false; muniActive=0;
  get muniMatches():Municipality[]{const q=plain(this.checkout.city||'');if(!q)return [];const starts=MUNICIPALITIES.filter(m=>plain(m.name).startsWith(q)||plain(m.name).split(' ').some(w=>w.startsWith(q)));const rest=MUNICIPALITIES.filter(m=>!starts.includes(m)&&plain(m.name).includes(q));return [...starts,...rest].slice(0,8);}
  onCityInput(){this.muniOpen=true;this.muniActive=0;}
  pickMuni(m:Municipality){this.checkout.city=m.name;if(m.postalCode)this.checkout.postalCode=m.postalCode;this.muniOpen=false;}
  onCityKey(e:KeyboardEvent){const list=this.muniMatches;if(!this.muniOpen||!list.length)return;
    if(e.key==='ArrowDown'){e.preventDefault();this.muniActive=(this.muniActive+1)%list.length;}
    else if(e.key==='ArrowUp'){e.preventDefault();this.muniActive=(this.muniActive-1+list.length)%list.length;}
    else if(e.key==='Enter'){e.preventDefault();this.pickMuni(list[this.muniActive]??list[0]);}}
  closeMuniSoon(){setTimeout(()=>{this.muniOpen=false;},150);}

  thankYou:{name:string;total:number|null;delivery:'post'|'pickup';id:string;emailed:boolean}|null=null;
  closeThankYou(){this.thankYou=null;location.hash='';this.openStore();this.toTop();}
  quantity(p:Product){return this.cart[p.id]||0;}
  add(p:Product){this.cart[p.id]=Math.min(99,this.quantity(p)+1);this.receipt=null;this.saveCart();}
  remove(p:Product){this.cart[p.id]=Math.max(0,this.quantity(p)-1);this.saveCart();}
  removeAll(p:Product){delete this.cart[p.id];this.saveCart();}
  private saveCart(){try{localStorage.setItem(cartKey,JSON.stringify(this.cart));}catch{/* privatni način rada */}}
  private loadCart(){try{const c=JSON.parse(localStorage.getItem(cartKey)||'{}');if(c&&typeof c==='object')for(const [k,v] of Object.entries(c))if(typeof v==='number'&&v>0)this.cart[k]=Math.min(99,Math.floor(v));}catch{/* ignoriši */}}

  async refreshStore(){this.loading=true;this.error='';try{
    this.products=await firstValueFrom(this.api.get<Product[]>(this.base+'/products'));
    firstValueFrom(this.api.get<Review[]>(this.base+'/reviews')).then(r=>{if(r?.length){const own=REVIEWS.filter(x=>!x.demo),demo=REVIEWS.filter(x=>x.demo);this.reviews=[...r,...own,...(r.length+own.length<6?demo:[])];}}).catch(()=>{});
    try{this.settings=await firstValueFrom(this.api.get<Settings>(this.base+'/settings'));}catch(e){this.settings=null;if((e as {status?:number}).status!==404)this.error=errorText(e);}
  }catch(e){this.error=errorText(e);this.products=[];this.settings=null;}finally{this.buildGroups();this.loading=false;}}
  async placeOrder(){if(!this.canCheckout||this.busy||(this.delivery==='post'&&!this.claimOk))return;
    if(this.missing.length){this.tried=true;this.error=this.missing[0]==='phone'&&this.missing.length===1?this.tr('Broj telefona je neispravan.'):this.tr('Popuni sva obavezna polja označena zvjezdicom.');setTimeout(()=>(document.querySelector('.bt-ship-form .bt-invalid input') as HTMLInputElement|null)?.focus());return;}
    this.tried=false;this.busy=true;this.error='';this.receipt=null;try{
    const items=this.cartProducts.map(p=>({productId:p.id,quantity:this.quantity(p)}));
    const c=this.checkout, pickup=this.delivery==='pickup', ship=this.shipping;
    // Server zasad ne zna za lično preuzimanje ni dostavu po težini, pa sve bitno ide na početak napomene.
    const info=[pickup?'NAČIN: LIČNO PREUZIMANJE (Huseina Đoze 130) – javiti kupcu telefonom/WhatsApp/Viber kad bude spremno'
                      :'NAČIN: BRZA POŠTA',
      'Težina paketa: '+this.weightKg.toLocaleString('bs')+' kg',
      'Dostava: '+(ship===null?'preko 20 kg – javiti cijenu kupcu':ship.toFixed(2)+' KM'),
      'ZA NAPLATU: '+(ship===null?this.subtotal.toFixed(2)+' KM + dostava':this.total.toFixed(2)+' KM'),
      ...(pickup?[]:['Kupac potvrdio da je pročitao korake za oštećen paket'])].join(' | ');
    const body={customerName:c.customerName.trim(),customerPhone:cleanPhone(c.customerPhone),customerEmail:c.customerEmail.trim(),
      address:pickup?'LIČNO PREUZIMANJE – '+PICKUP.address:c.address.trim(),
      city:pickup?PICKUP.city:c.city.trim(),postalCode:pickup?PICKUP.postalCode:c.postalCode.trim(),
      note:info+(c.note.trim()?'\n\nNapomena kupca: '+c.note.trim():''),deliveryMethod:this.delivery,items};
    const shownTotal=ship===null?null:this.total;
    // Email je neobavezan. Ako ga server ipak traži, potvrda ide na email radnje.
    type Res={id:string;total:number;estimatedDeliveryDate?:string;emailSent:boolean};
    try{this.receipt=await firstValueFrom(this.api.post<Res>(this.base+'/orders',body));}
    catch(e){if(body.customerEmail||(e as {status?:number}).status!==400)throw e;
      this.receipt=await firstValueFrom(this.api.post<Res>(this.base+'/orders',{...body,customerEmail:SHOP_EMAIL,note:body.note+'\n(Kupac nije ostavio email.)'}));}
    this.thankYou={name:c.customerName.trim().split(/\s+/)[0]||'',total:shownTotal,delivery:this.delivery,id:this.receipt.id,emailed:!!c.customerEmail.trim()&&!!this.receipt.emailSent};
    this.cart={};this.saveCart();this.checkout=blankCheckout();this.phoneLeft=false;this.claimOk=false;this.step=1;
  }catch(e){this.error=errorText(e);}finally{this.busy=false;}}

  /* ---------- Administracija ---------- */
  openStore(){this.mode='store';this.view='home';history.replaceState(null,'',location.pathname+location.search);void this.refreshStore();}
  /** Logo i "Početna": uvijek na početnu, na vrh stranice. Skok je trenutan: lagano klizanje se na mobitelu prekine kad se ponuda ponovo učita. */
  goHome(e:Event){e.preventDefault();this.openStore();this.toTop();}
  /** Na vrh čim se sadržaj iscrta, i još jednom ako je zamah prsta u međuvremenu povukao stranicu. */
  private toTop(){this.jumpTo();setTimeout(()=>{if(window.scrollY>0)window.scrollTo({top:0,behavior:'instant'});},150);}
  openRecipe(id:string,ev?:Event){ev?.preventDefault();this.onlySugarFree=false;location.hash='recepti';this.recipe=RECIPES.find(r=>r.id===id)??null;}
  async openAdmin(){this.mode='admin';location.hash='admin';this.adminError='';if(this.api.isLoggedIn())this.jumpTo();else this.jumpTo('main.admin form.login','main.admin form.login input');if(this.api.isLoggedIn()){try{await this.verifyTenant();this.authenticated=true;await this.loadAdmin();}catch(e){this.logout();this.adminError=errorText(e);}}}
  private async verifyTenant(){const r=await firstValueFrom(this.api.get<{slug:string}>('/api/admin/shop/identity'));if(r.slug!=='butteria')throw new Error(this.tr('Ovaj račun nije administrator Butteria prodavnice.'));}
  async login(){if(this.adminBusy)return;this.adminBusy=true;this.adminError='';try{
    const r=await firstValueFrom(this.api.login(this.email,this.password));
    if(r.role!=='CompanyAdmin')throw new Error(this.tr('Potreban je račun administratora Butteria prodavnice.'));
    this.api.setToken(r.token);await this.verifyTenant();this.authenticated=true;this.password='';await this.loadAdmin();
  }catch(e){this.api.clearToken();this.authenticated=false;this.adminError=e instanceof Error&&!(e as {status?:number}).status?e.message:errorText(e);}finally{this.adminBusy=false;}}
  logout(){this.api.clearToken();this.authenticated=false;this.adminProducts=[];this.adminGroups=[];this.orders=[];this.reportRows=[];this.activeOrder=null;this.settingsDraft=blankSettings();this.resetDraft();this.password='';}
  async loadAdmin(){this.adminError='';try{
    const [products,orders]=await Promise.all([firstValueFrom(this.api.get<Product[]>('/api/admin/shop/products')),firstValueFrom(this.api.get<Order[]>('/api/admin/shop/orders'))]);
    this.adminProducts=products;this.adminGroups=groupProducts(products);this.orders=orders;
    // Besplatna dostava i minimalna narudžba su ukinute: uvijek šaljemo null / 0.
    try{const s=await firstValueFrom(this.api.get<Settings>('/api/admin/shop/settings'));this.settingsDraft={shopName:s.shopName,shopEmail:s.shopEmail??'',shippingPrice:s.shippingPrice,freeShippingFrom:null,minimumOrderAmount:0,deliveryDaysMin:s.deliveryDaysMin??5,deliveryDaysMax:s.deliveryDaysMax??7,isActive:s.isActive,shippingPriceHeavy:s.shippingPriceHeavy??null,heavyFromKg:s.heavyFromKg??10};}catch(e){if((e as {status?:number}).status!==404)throw e;}
  }catch(e){if([401,403].includes((e as {status?:number}).status??0))this.logout();this.adminError=errorText(e);}}
  sizeActive(g:ProductGroup){return g.variants.some(v=>v.isActive);}
  edit(g:ProductGroup){
    const first=g.variants[0];const d=blankProduct();
    d.name=g.name;d.description=first.description??'';d.ingredients=first.ingredients??'';d.allergens=first.allergens??'';d.isActive=this.sizeActive(g);
    d.sizes.s200.enabled=false;d.sizes.s650.enabled=false;
    for(const v of g.variants){const s=d.sizes[slotOf(v)];if(s.id)continue;s.id=v.id;s.enabled=v.isActive;s.wasActive=v.isActive;s.price=v.price;s.imageUrl=v.imageUrl??'';}
    this.draft=d;this.editKey=g.key;this.tab='products';window.scrollTo({top:0});
  }
  resetDraft(){this.editKey=null;this.draft=blankProduct();}
  selectImage(event:Event,key:SizeKey){const input=event.target as HTMLInputElement;const file=input.files?.[0];const s=this.draft.sizes[key];s.file=null;if(file&&(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5_000_000)){this.adminError=this.tr('Odaberite JPG, PNG ili WebP do 5 MB.');input.value='';return;}s.file=file??null;}
  async saveProduct(){
    if(this.adminBusy)return;const d=this.draft;this.adminError='';this.adminNotice='';
    const enabled=SIZES.filter(s=>d.sizes[s.key].enabled);
    if(!enabled.length){this.adminError=this.tr('Uključite barem jednu veličinu tegle.');return;}
    const noPrice=enabled.find(s=>d.sizes[s.key].price===null||d.sizes[s.key].price!<0);
    if(noPrice){this.adminError=this.tr('Unesite cijenu za teglu od')+' '+noPrice.grams+' g.';return;}
    this.adminBusy=true;try{
      for(const s of SIZES){const v=d.sizes[s.key];
        if(!v.enabled){if(v.id&&v.wasActive){await firstValueFrom(this.api.delete('/api/admin/shop/products/'+v.id));}continue;}
        const payload={name:d.name.trim(),description:d.description,price:v.price,imageUrl:v.imageUrl.trim()||null,isActive:d.isActive,weightGrams:s.grams,ingredients:d.ingredients,allergens:d.allergens};
        const p=await firstValueFrom(v.id?this.api.put<Product>('/api/admin/shop/products/'+v.id,payload):this.api.post<Product>('/api/admin/shop/products',payload));
        v.id=p.id;
        if(v.file){const form=new FormData();form.append('file',v.file);await firstValueFrom(this.api.post<Product>('/api/admin/shop/products/'+p.id+'/image',form));v.file=null;}
      }
      this.adminNotice=this.tr('Proizvod je sačuvan.');this.resetDraft();await this.loadAdmin();void this.refreshStore();
    }catch(e){this.adminError=errorText(e);this.adminNotice=this.tr('Ako je proizvod već sačuvan, pokušajte ponovo učitati sliku.');}finally{this.adminBusy=false;}
  }
  async hideGroup(g:ProductGroup){if(!confirm(this.tr('Ukloniti iz shopa puter')+' '+g.name+'?'))return;this.adminError='';try{for(const v of g.variants)if(v.isActive)await firstValueFrom(this.api.delete('/api/admin/shop/products/'+v.id));if(this.editKey===g.key)this.resetDraft();await this.loadAdmin();void this.refreshStore();}catch(e){this.adminError=errorText(e);}}
  async saveSettings(){if(this.adminBusy||this.settingsDraft.shippingPrice===null)return;this.adminBusy=true;this.adminError='';this.adminNotice='';try{await firstValueFrom(this.api.put('/api/admin/shop/settings',{...this.settingsDraft,freeShippingFrom:null,minimumOrderAmount:0}));this.adminNotice=this.tr('Postavke su sačuvane.');void this.refreshStore();}catch(e){this.adminError=errorText(e);}finally{this.adminBusy=false;}}
  orderId(_:number,o:Order){return o.id;}
  /** "Detalji" / "Zatvori" na redu narudžbe. Kliknuti red ostaje na istom mjestu na ekranu i kad se zatvori prethodna narudžba iznad njega. */
  async toggleOrder(o:Order,e:Event){
    if(this.activeOrder?.id===o.id){this.activeOrder=null;return;}
    const row=(e.currentTarget as HTMLElement).closest('tr'), before=row?.getBoundingClientRect().top??0;
    await this.viewOrder(o);
    setTimeout(()=>{if(row?.isConnected)window.scrollBy({top:row.getBoundingClientRect().top-before,behavior:'instant'});});
  }
  /** Klik bilo gdje van otvorenih detalja zatvara narudžbu (na elementu stranice, jer iPhone klikove ne šalje do document). */
  @HostListener('click',['$event']) closeOrderOutside(e:Event){
    if(!this.activeOrder)return;
    const t=e.target as Element;
    if(!t.isConnected||t.closest('.od-row,.o-row button')||window.getSelection()?.toString())return;
    this.activeOrder=null;
  }
  async viewOrder(o:Order){this.adminError='';try{this.activeOrder=await firstValueFrom(this.api.get<Order>('/api/admin/shop/orders/'+o.id));this.statusDraft=this.activeOrder.status;this.deliveryDraft=this.activeOrder.estimatedDeliveryDate??'';this.trackingDraft=this.activeOrder.trackingNumber??'';}catch(e){this.adminError=errorText(e);}}
  async saveStatus(){const o=this.activeOrder;if(!o||this.adminBusy)return;this.adminBusy=true;this.adminError='';this.adminNotice='';try{
    await firstValueFrom(this.api.patch('/api/admin/shop/orders/'+o.id+'/status',{status:this.statusDraft,estimatedDeliveryDate:this.deliveryDraft||null,trackingNumber:this.trackingDraft||null}));this.adminNotice=this.tr('Status sačuvan. Pri prvom slanju backend pokušava poslati email.');await this.loadAdmin();await this.viewOrder(o);
  }catch(e){this.adminError=errorText(e);}finally{this.adminBusy=false;}}
  async resend(){if(!this.activeOrder||this.adminBusy)return;this.adminBusy=true;this.adminError='';try{await firstValueFrom(this.api.post('/api/admin/shop/orders/'+this.activeOrder.id+'/resend-email',{}));this.adminNotice=this.tr('Email je prihvaćen za slanje.');}catch(e){this.adminError=errorText(e);}finally{this.adminBusy=false;}}
  print(){if(this.activeOrder)window.print();}
  statusLabel(s:string){return ({New:this.tr('Nova'),Shipped:this.tr('Poslana'),Completed:this.tr('Završena'),Cancelled:this.tr('Otkazana')} as Record<string,string>)[s]??s;}
}
