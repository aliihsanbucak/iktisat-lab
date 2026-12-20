// Taşınabilir dosyada uygulama kodu, HTML veya harici adresler çalıştırılmaz.
// Yalnız desteklenen kayıt biçimini ve arayüzün kullandığı alanları alır.
import { t } from "./dil.js";
import { donemFarki, seriSikligi } from "./cekirdek.js";
export const varsayilan=["tufe","yiufe","tufe_c","q0"];
export const panoKodlari=["tufe","yiufe","tufe_b","tufe_c",...Array.from({length:13},(_,i)=>"hg"+String(i+1).padStart(2,"0")),...Array.from({length:7},(_,i)=>"q"+i)];
export const depoAnahtar="iktisat-lab-kitaplik-v1";
export const bosDepo=()=>({surum:1,panom:[...varsayilan],kayitlar:[]});
function denetle(kosul){
  if(!kosul)throw Error(t("Dosya biçimi veya kayıt içeriği geçersiz.","Invalid file format or record."));
}
function metin(v,n=4096){
  denetle(typeof v==="string"&&v.length<=n);
  return v;
}
function kod(v,liste){denetle(liste.includes(v));return v;}
function alanlar(o){
  denetle(o&&typeof o==="object"&&!Array.isArray(o));
  const yeni={};
  for(const [k,v] of Object.entries(o)){
    denetle(/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(k));
    yeni[k]=metin(v);
  }
  return yeni;
}
function seri(s){
  denetle(s&&Array.isArray(s.seri)&&s.seri.length>=1&&s.seri.length<=12000);
  let son="";
  const veri=s.seri.map(p=>{
    denetle(p&&typeof p.donem==="string"&&/^\d{4}-(0[1-9]|1[012]|Q[1-4])$/.test(p.donem)&&p.donem>son);
    denetle(p.deger===null||(Number.isFinite(p.deger)&&Math.abs(p.deger)<1e100));
    son=p.donem;
    return {donem:son,deger:p.deger};
  });
  denetle(veri.some(p=>p.deger!==null)&&donemFarki(veri[0].donem,son)<12000);
  return {ad:metin(s.ad),...(s.etiket?{etiket:metin(s.etiket,200)}:{}),siklik:seriSikligi(veri),seri:veri,birim:metin(s.birim??""),alt:metin(s.alt??""),formul:metin(s.formul??""),islemAd:metin(s.islemAd??"")};
}
export function oturumDogrula(a){
  denetle(a?.surum===1&&Array.isArray(a.grafik)&&a.grafik.length<=4);
  const grafik=a.grafik.map(seri);
  denetle(grafik.every(s=>s.siklik===grafik[0].siklik&&s.birim===grafik[0].birim));
  if(grafik.length){
    denetle(grafik.some(s=>s.seri.some(p=>p.donem===a.basD))&&grafik.some(s=>s.seri.some(p=>p.donem===a.sonD)));
    denetle(a.basD<=a.sonD);
    const donemler=grafik.flatMap(s=>[s.seri[0].donem,s.seri.at(-1).donem]).sort();
    denetle(donemFarki(donemler[0],donemler.at(-1))<12000);
  }
  const ek=a.ek||[];
  denetle(Array.isArray(ek)&&ek.length<=100);
  return {surum:1,zaman:metin(a.zaman,45),girdi:metin(a.girdi,2500000),ondalik:kod(a.ondalik,["virgul","nokta","otomatik"]),
    birim:metin(a.birim),baslik:metin(a.baslik),altBaslik:metin(a.altBaslik),kaynak:metin(a.kaynak),otoKaynak:metin(a.otoKaynak??""),
    sablon:kod(a.sablon,["standart","rapor","kare"]),tur:kod(a.tur,["cizgi","cubuk"]),
    basD:metin(a.basD,12),sonD:metin(a.sonD,12),ondalikGoster:kod(a.ondalikGoster,["0","1","2","3","4"]),
    grafik,ek:ek.map(seri),okundu:a.okundu!==false};
}
function labDogrula(l){
  if(!l)return null;
  denetle(l.secili.length>=1&&l.secili.length<=4);
  const secili=l.secili.map(s=>{
    denetle(/^(?:tufe(?:_[bc])?|yiufe|hg(?:0[1-9]|1[0-3])|q[0-6]|ma_(?:b|c|genel)|u\d{1,4})$/.test(metin(s.id,30)));
    return {id:s.id,oran:s.oran===true};
  });
  denetle(new Set(secili.map(s=>s.id)).size===secili.length);
  return {secili,siklik:kod(l.siklik,["ay","ceyrek"]),tur:kod(l.tur,["yil","donem","baz","ham"]),birim:metin(l.birim),
    bas:metin(l.bas,12),son:metin(l.son,12),model:l.model===true,
    ayar:{tur:kod(l.ayar.tur,["ols","adf","kor"]),cizim:kod(l.ayar.cizim,["tahmin","artik","sacilim"]),alan:alanlar(l.ayar.alan)}};
}
export function kayitDogrula(k){
  denetle(k&&k.ad?.trim()&&Number.isFinite(Date.parse(k.zaman)));
  const veri={ad:metin(k.ad,100),not:metin(k.not,700),zaman:metin(k.zaman,45),favori:k.favori===true,
    sayfa:kod(k.sayfa,["ana","lab","atolye","kesit","analiz"]),oturum:oturumDogrula(k.oturum),lab:labDogrula(k.lab),
    analiz:alanlar(k.analiz),surumAy:metin(k.surumAy,12)};
  if(veri.sayfa==="lab")denetle(veri.lab);
  return veri;
}
export function dosyaDogrula(o){
  denetle(o?.surum===1&&Array.isArray(o.panom)&&o.panom.length===4&&new Set(o.panom).size===4&&o.panom.every(k=>panoKodlari.includes(k)));
  denetle(Array.isArray(o.kayitlar)&&o.kayitlar.length<=100);
  return {surum:1,panom:[...o.panom],kayitlar:o.kayitlar.map(kayitDogrula)};
}
export function birlestir(eski,yeni){
  const liste=eski.kayitlar.slice();
  for(const k of yeni.kayitlar){
    const ad=k.ad.trim();
    if(liste.some(x=>x.ad===ad&&JSON.stringify(x)===JSON.stringify(k)))continue;
    let isim=ad,i=2;
    while(liste.some(x=>x.ad===isim))isim=ad.slice(0,89)+" ("+(i++)+")";
    liste.push({...k,ad:isim});
  }
  if(liste.length>100)throw Error(t("Bir kitaplıkta en fazla 100 çalışma tutulur.","A library can contain at most 100 studies."));
  return {...eski,kayitlar:liste};
}
