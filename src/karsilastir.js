import * as c from "./cekirdek.js";
import { t } from "./dil.js";
import { tarih } from "./ortak.js";
import { RESMI_SERILER, GSYH, BULTEN } from "./veri.js";

const kisaAd={
  tufe:t("TÜFE","CPI"),tufe_b:t("TÜFE B","Core CPI B"),tufe_c:t("TÜFE C","Core CPI C"),yiufe:t("Yİ-ÜFE","D-PPI"),
  ma_genel:t("TÜFE (MA)","CPI (SA)"),ma_b:t("TÜFE B (MA)","Core CPI B (SA)"),ma_c:t("TÜFE C (MA)","Core CPI C (SA)")
};
const gruplar=t(["Gıda","Alkol ve tütün","Giyim","Konut","Ev eşyası","Sağlık","Ulaştırma","Bilgi ve iletişim","Eğlence ve kültür","Eğitim","Lokanta ve konaklama","Sigorta ve finans","Kişisel bakım"],
  ["Food","Alcohol & tobacco","Clothing","Housing","Furnishings","Health","Transport","Information & communication","Recreation & culture","Education","Restaurants & hotels","Insurance & financial services","Personal care"]);
const hacimAd=["GSYH","Hanehalkı tüketimi","HHKAOK tüketimi","Devlet tüketimi","Sabit sermaye yatırımı","İhracat","İthalat"];
const hacimEn=["GDP","Household consumption","NPISH consumption","Government consumption","Fixed capital formation","Exports","Imports"];
export function katalog(siklik,girdiler=[]){
  const ceyrek=siklik==="ceyrek", liste=[];
  for(const s of RESMI_SERILER){
    const ma=s.id.startsWith("ma_"), hg=s.id.startsWith("hg");
    if(ceyrek&&ma) continue;
    const ad=hg?gruplar[+s.id.slice(2)-1]:kisaAd[s.id];
    liste.push({id:s.id,ad,tam:s.ad,grup:hg?t("Harcama grupları","Expenditure groups"):ma?t("Arındırılmış aylık oran","Seasonally adjusted monthly rate"):t("Fiyat endeksleri","Price indices"),
      tip:ma?"donem":"endeks",siklik,seri:ceyrek?c.ceyregeCevir(s.seri):s.seri,bulten:s.id==="yiufe"?"yiufe":"tufe"});
  }
  if(ceyrek)hacimAd.forEach((ad,i)=>{
    liste.push({id:"q"+i,ad:t(ad,hacimEn[i]),tam:t(ad,hacimEn[i]),tip:"yil",grup:t("Reel yıllık büyüme","Real annual growth"),siklik,bulten:"gsyh",seri:GSYH.filter(p=>p.ad===ad).map(({donem,deger})=>({donem,deger}))});
  });
  girdiler.forEach((s,i)=>{
    if(!s.seri.length||c.seriSikligi(s.seri)!==siklik)return;
    liste.push({id:"u"+i,ad:s.ad,tam:s.ad,grup:t("Okunan tablo","Imported table"),siklik,tip:"kisisel",seri:s.seri});
  });
  return liste;
}
export function kaynaklar(liste){
  const kodlar=[...new Set(liste.map(s=>s.bulten).filter(Boolean))];
  const kaynak=kodlar.map(k=>t({tufe:"TÜFE",yiufe:"Yİ-ÜFE",gsyh:"GSYH"}[k],{tufe:"CPI",yiufe:"D-PPI",gsyh:"GDP"}[k])+" "+tarih(BULTEN[k].donem)+" · "+BULTEN[k].no);
  return [kaynak.length?t("TÜİK","TurkStat")+" · "+kaynak.join(" / "):"",liste.some(s=>s.tip==="kisisel")?t("Kullanıcı tablosu","User table"):""].filter(Boolean).join(" + ");
}
// Yayımlanmış oranlar ikinci kez dönüştürülmez. Kişisel sütunların birimi kullanıcı tarafından belirtilir.
export function uyumlu(s,tur){
  if(s.tip==="kisisel")return true;
  if(s.tip==="endeks")return tur!=="ham";
  return s.tip===tur;
}
export function hazirla(liste,tur){
  if(!liste.length||liste.length>4||new Set(liste.map(s=>s.id)).size!==liste.length) throw Error(t("Birbirinden farklı 1–4 seri seç.","Select 1–4 distinct series."));
  if(!["yil","donem","baz","ham"].includes(tur)||liste.some(s=>!uyumlu(s,tur)))throw Error(t("Seriler seçili ölçüyle uyuşmuyor.","Incompatible units for this measure."));
  const siklik=c.seriSikligi(liste[0].seri);
  const seriler=liste.map(s=>{
    if(c.seriSikligi(s.seri)!==siklik)throw Error(t("Serilerin sıklıkları aynı olmalı.","Series must share a frequency."));
    const dogrudan=s.tip===tur || (s.tip==="kisisel"&&s.oran);
    if(dogrudan&&tur==="baz")throw Error(t("Oran tekrar bazlanamaz.","A rate cannot be rebased."));
    const seri=dogrudan?s.seri:tur==="yil"?c.yillikDegisim(s.seri):tur==="donem"?c.aylikDegisim(s.seri):s.seri;
    const dolu=seri.filter(p=>Number.isFinite(p.deger)).map(p=>p.donem).sort();
    if(!dolu.length) throw Error(s.ad+" · "+t("Dönüşüm için yeterli gözlem yok. Ölçüyü değiştir.","Insufficient observations. Change the measure."));
    return {...s,seri,ilk:dolu[0],son:dolu.at(-1)};
  });
  const ilk=seriler.map(s=>s.ilk).sort().at(-1), son=seriler.map(s=>s.son).sort()[0];
  if(ilk>son)throw Error(t("Serilerin tarih aralıkları kesişmiyor.","Series have no overlapping dates."));
  const sayi=c.donemFarki(ilk,son)+1;
  if(sayi>12000) throw Error(t("Dönem aralığını daralt.","Narrow the date range."));
  return {seriler,tur,siklik,donemler:Array.from({length:sayi},(_,i)=>c.donemEkle(ilk,i))};
}
export function karsilastir(veri,bas,son){
  const {seriler,tur,donemler}=veri;
  if(!donemler.includes(bas)||!donemler.includes(son)||bas>son)throw Error(t("Başlangıç ve bitiş tarihlerini kontrol et.","Check the start and end dates."));
  const d=donemler.filter(x=>x>=bas&&x<=son);
  const liste=seriler.map(s=>{
    if(tur==="baz" && !(s.seri.find(p=>p.donem===bas)?.deger>0))throw Error(s.ad+" · "+t("İlk dönemde pozitif bir baz değeri gerekli.","The starting value must be positive."));
    const sonuc=tur==="baz"?c.bazDegistir(s.seri,{donem:bas}):s.seri;
    const map=new Map(sonuc.map(p=>[p.donem,p.deger]));
    const seri=d.map(donem=>({donem,deger:Number.isFinite(map.get(donem))?map.get(donem):null}));
    const n=seri.filter(p=>p.deger!==null).length;
    if(!n)throw Error(s.ad+" · "+t("Aralıkta veri yok.","No observations in range."));
    const ilk=seri[0].deger, bitis=seri.at(-1).deger;
    return {...s,seri,bas:ilk,bitis,fark:ilk==null||bitis==null?null:bitis-ilk,n};
  });
  const satirlar=d.map((donem,i)=>[donem,...liste.map(s=>s.seri[i].deger)]);
  const ortak=satirlar.filter(r=>r.slice(1).every(Number.isFinite));
  return {liste,bas,son,satirlar,ortak,tur,siklik:veri.siklik};
}
