/* ============================================================
   OPĆINE U BiH + POŠTANSKI BROJ (za prijedloge u korpi)
   Poštanski broj je broj glavne pošte u sjedištu općine.
   Kupac ga uvijek može ispraviti (npr. ako živi u selu sa svojom poštom).
   Prazan broj ('') = kupac sam upisuje.
   ============================================================ */
export interface Municipality { name: string; postalCode: string; }

export const MUNICIPALITIES: Municipality[] = ([
  // Federacija BiH
  ['Bihać','77000'],['Bosanska Krupa','77240'],['Bosanski Petrovac','77250'],['Bužim','77245'],['Cazin','77220'],['Ključ','79280'],['Sanski Most','79260'],['Velika Kladuša','77230'],
  ['Domaljevac-Šamac','76233'],['Odžak','76290'],['Orašje','76270'],
  ['Banovići','75290'],['Čelić','75246'],['Doboj Istok','74207'],['Gračanica','75320'],['Gradačac','76250'],['Kalesija','75260'],['Kladanj','75280'],['Lukavac','75300'],['Sapna','75411'],['Srebrenik','75350'],['Teočak','75414'],['Tuzla','75000'],['Živinice','75270'],
  ['Breza','71370'],['Doboj Jug','74203'],['Kakanj','72240'],['Maglaj','74250'],['Olovo','71340'],['Tešanj','74260'],['Usora','74321'],['Vareš','71330'],['Visoko','71300'],['Zavidovići','72220'],['Zenica','72000'],['Žepče','72230'],
  ['Foča-Ustikolina','73250'],['Goražde','73000'],['Pale-Prača','73290'],
  ['Bugojno','70230'],['Busovača','72260'],['Dobretići','70210'],['Donji Vakuf','70220'],['Fojnica','71270'],['Gornji Vakuf-Uskoplje','70240'],['Jajce','70101'],['Kiseljak','71250'],['Kreševo','71260'],['Novi Travnik','72290'],['Travnik','72270'],['Vitez','72250'],
  ['Čapljina','88300'],['Čitluk','88260'],['Jablanica','88420'],['Konjic','88400'],['Mostar','88000'],['Neum','88390'],['Prozor-Rama','88440'],['Ravno','88370'],['Stolac','88360'],
  ['Grude','88340'],['Ljubuški','88320'],['Posušje','88240'],['Široki Brijeg','88220'],
  ['Sarajevo – Centar','71000'],['Sarajevo – Novi Grad','71000'],['Sarajevo – Novo Sarajevo','71000'],['Sarajevo – Stari Grad','71000'],['Hadžići','71240'],['Ilidža','71210'],['Ilijaš','71380'],['Trnovo','71220'],['Vogošća','71320'],
  ['Bosansko Grahovo','80270'],['Drvar','80260'],['Glamoč','80230'],['Kupres','80320'],['Livno','80101'],['Tomislavgrad','80240'],
  // Republika Srpska
  ['Banja Luka','78000'],['Berkovići','88363'],['Bijeljina','76300'],['Bileća','89230'],['Bratunac','75420'],['Brod','74450'],['Čajniče','73280'],['Čelinac','78240'],['Derventa','74400'],['Doboj','74000'],['Donji Žabar','76273'],
  ['Foča','73300'],['Gacko','89240'],['Gradiška','78400'],['Han Pijesak','71360'],['Istočna Ilidža','71123'],['Istočni Drvar',''],['Istočni Mostar',''],['Istočni Stari Grad',''],['Istočno Novo Sarajevo','71123'],
  ['Jezero','70206'],['Kalinovik','71230'],['Kneževo','78230'],['Kostajnica','79224'],['Kotor Varoš','78220'],['Kozarska Dubica','79240'],['Krupa na Uni',''],['Kupres (RS)',''],['Laktaši','78250'],['Lopare','75240'],['Ljubinje','88380'],
  ['Milići','75446'],['Modriča','74480'],['Mrkonjić Grad','70260'],['Nevesinje','88280'],['Novi Grad','79220'],['Novo Goražde','73110'],['Osmaci','75406'],['Oštra Luka','76279'],['Pale','71420'],['Pelagićevo','76256'],['Petrovac (Drinić)','79290'],['Petrovo','74317'],
  ['Prijedor','79101'],['Prnjavor','78430'],['Ribnik','79283'],['Rogatica','73220'],['Rudo','73260'],['Sokolac','71350'],['Srbac','78420'],['Srebrenica','75430'],['Stanari','74208'],['Šamac','76230'],['Šekovići','75450'],['Šipovo','70270'],
  ['Teslić','74270'],['Trebinje','89101'],['Trnovo (RS)',''],['Ugljevik','76330'],['Višegrad','73240'],['Vlasenica','75440'],['Vukosavlje','74470'],['Zvornik','75400'],
  // Brčko distrikt
  ['Brčko','76100']
] as [string,string][]).map(([name,postalCode])=>({name,postalCode}));

/** Za pretragu bez kvačica: "cazin" nađe "Cazin", "zepce" nađe "Žepče". */
export const plain = (s:string) => s.toLocaleLowerCase('bs').replace(/[čć]/g,'c').replace(/š/g,'s').replace(/ž/g,'z').replace(/đ/g,'dj').replace(/[–-]/g,' ').replace(/\s+/g,' ').trim();
