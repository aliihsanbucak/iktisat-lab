import { t as L } from "./dil.js";
import * as c from "./cekirdek.js";
import * as g from "./grafik.js";
import { RESMI_SERILER } from "./veri.js";

const el=id=>document.getElementById("ist"+id);
const ad=d=>g.donemEtiketi(d,true);
const fmt=(v,k=2)=>Number.isFinite(v)?c.sayiBicimle(v,k):"—";
const kac=x=>String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const yaz=x=>typeof x==="string"?kac(x):fmt(x);
const paket=["tufe","tufe_b","tufe_c","yiufe"].map((id,i)=>({
  ad:L(["TÜFE","TÜFE B","TÜFE C","Yİ-ÜFE"],["CPI","CPI B","CPI C","D-PPI"])[i],seri:RESMI_SERILER.find(s=>s.id===id).seri
}));

function tablo(bas,rows) {
  return `<table><thead><tr>${bas.map(v=>`<th scope="col">${kac(v)}</th>`).join("")}</tr></thead><tbody>`+
    rows.map(r=>`<tr>${r.map((v,i)=>i?`<td>${yaz(v)}</td>`:`<th scope="row">${yaz(v)}</th>`).join("")}</tr>`).join("")+"</tbody></table>";
}
function isi(v) {
  return v==null ? "" : `background:color-mix(in srgb, ${g.PALET[v<0?1:0]} ${Math.abs(v)*42}%, var(--sayfa))`;
}
function matris(liste) {
  const veriler=liste.map(x=>liste.map(y=>c.korelasyon(x.alan,y.alan)));
  const bas=[L("Seri","Series"),...liste.map(s=>s.ad)];
  const csv=[bas,...veriler.map((r,i)=>[liste[i].ad,...r.map(p=>p.r)]),[],[L("Ortak gözlem","Common observations"),...bas.slice(1)],...veriler.map((r,i)=>[liste[i].ad,...r.map(p=>p.n)])];
  const html=`<table class="isi"><thead><tr>${bas.map(x=>`<th scope="col">${kac(x)}</th>`).join("")}</tr></thead><tbody>`+
    veriler.map((r,i)=>`<tr><th scope="row">${kac(liste[i].ad)}</th>`+r.map(({r,n},j)=>
      `<td><button data-x="${liste[i].i}" data-y="${liste[j].i}" style="${isi(r)}" title="${L("Gecikmeleri incele","Inspect lags")}">${fmt(r,3)}<small>n = ${n}</small></button></td>`).join("")+"</tr>").join("")+"</tbody></table>";
  return {html,csv};
}

export function istatistikKur(okunan,aktar) {
  let tur="matris", veri=[], onceki=null, adet=0, yil=12;
  const dugmeler=el("Menu").querySelectorAll("button");
  function kur() {
    const kaynak=el("Kaynak").value==="tablo"?okunan():paket;
    if(kaynak!==onceki || kaynak.length!==adet){
      onceki=kaynak; adet=kaynak.length;
      if(adet===1 && tur==="matris") tur="mevsim";
      veri=kaynak.map((s,i)=>({...s,i}));
      yil=veri.length && c.seriSikligi(veri[0].seri)==="ceyrek"?4:12;
      const donem=[...new Set(veri.flatMap(s=>s.seri.map(p=>p.donem)))].sort();
      for(const id of ["Bas","Son"]) el(id).replaceChildren(...donem.map(d=>new Option(ad(d),d)));
      if(donem.length) el("Son").value=donem.at(-1);
      for(const id of ["X","Y"]) el(id).replaceChildren(...veri.map(s=>new Option(s.ad,s.i)));
      el("Y").selectedIndex=veri.length>1?(kaynak===paket?3:1):0;
      el("Bicim").value=kaynak===paket?"donem":"ham";
      el("Bicim").options[1].textContent=(yil===4?L("Çeyreklik","Quarterly"):L("Aylık","Monthly"))+L(" değişim (%)"," change (%)");
      el("Pencere").replaceChildren(...(yil===4?[2,4,8,12,20]:[3,6,12,24,36,60]).map(k=>new Option(k+(yil===4?L(" çeyrek"," quarters"):L(" ay"," months")),k)));
      el("Pencere").value=String(yil);
      el("Seriler").innerHTML=veri.map(s=>`<label><input type="checkbox" value="${s.i}" ${s.i<4?"checked":""}>${kac(s.ad)}</label>`).join("");
    }
    ciz();
  }
  function ciz(){
    const mat=tur==="matris", gec=tur==="gecikme", buy=tur==="buyume", ss=tur==="sapma";
    for(const b of dugmeler) b.ariaPressed=String(b.dataset.ist===tur);
    el("Ayar").hidden=!veri.length;
    const fark=tur==="fark";
    el("Seriler").hidden=(!mat && !fark) || !veri.length;
    for(const [id,gizle] of Object.entries({Ortak:!mat,X:mat||fark,Y:!gec,Bicim:buy,Pencere:!ss,Cizim:!ss})) el(id).parentElement.hidden=gizle;
    for(const id of ["Not","Grafik","Tablo","Yontem"]) el(id).textContent="";
    const hata=mesaj=>{el("Not").textContent=mesaj;aktar([],"");};
    if(!veri.length) return hata(L("Veri paneline tablo yapıştırıp Oku düğmesine bas. Ardından “Tabloyu istatistikte incele”yi seç.","Paste a table in the data panel and press Read. Then choose “Inspect table in statistics”."));
    const bas=el("Bas").value, son=el("Son").value;
    if(bas>son) return hata(L("Başlangıç bitişten sonra olamaz.","Start cannot be after end."));
    const bic=buy?"ham":el("Bicim").value;
    const aciklama=buy?L("Özgün seri","Original series"):el("Bicim").selectedOptions[0].textContent;
    const tarih=ad(bas)+" – "+ad(son);
    const birim=yil===4?L("çeyrek","quarter"):L("ay","month");
    const sec=s=>{
      const seri=bic==="ham"?s.seri:bic==="yil"?c.yillikDegisim(s.seri):c.aylikDegisim(s.seri);
      return {...s,alan:seri.filter(p=>p.donem>=bas && p.donem<=son)};
    };
    const x=sec(veri[Number(el("X").value)]),y=sec(veri[Number(el("Y").value)]);
    const kaynak=onceki===paket?L(`TÜİK · TÜFE, B, C ve Yİ-ÜFE · ${ad(paket[0].seri.at(-1).donem)} bültenleri`,`TurkStat · CPI, B, C and D-PPI · ${ad(paket[0].seri.at(-1).donem)} releases`):L("Kullanıcının okuduğu tablo","User's imported table");
    let not="",yontem="",csv=[],html="",etiket="";
    const uyari=L("Korelasyon nedensellik göstermez. ","Correlation does not imply causation. ")+(bic==="ham"?L("Ortak eğilimler düzey korelasyonunu yükseltebilir. ","Shared trends can inflate correlation in levels. "):"")+L("En az 3 ortak değer ve iki seride de değişkenlik gerekir.","Needs at least 3 common values and variation in both series.");
    if(fark){
      if(bas===son) return hata(L("Karşılaştırmak için iki farklı dönem seç.","Select two different periods to compare."));
      const liste=[...el("Seriler").querySelectorAll(":checked")].map(b=>sec(veri[Number(b.value)]));
      if(!liste.length) return hata(L("En az bir seri seç.","Select at least one series."));
      const satir=liste.map(s=>{
        const deger=d=>s.alan.find(p=>p.donem===d)?.deger ?? null;
        const a=deger(bas), b=deger(son), delta=a==null||b==null?null:b-a;
        return [s.ad,a,b,delta,...(bic==="ham"?[delta!==null&&a>0?100*delta/a:null]:[])];
      });
      etiket=L("İki dönem karşılaştırması","Two-period comparison");
      not=bic==="ham"?L("Fark, her serinin kendi birimindedir. Oransal değişim yalnız pozitif başlangıçta hesaplanır.","Differences are in each series' own unit. Percentage change is calculated only for a positive start value."):L("İki değişim oranının farkı yüzde puan olarak gösterilir.","The difference between two rates of change is shown in percentage points.");
      yontem=L("Eksik uç değerler boş bırakılır. Yakın bir dönemle ikame edilmez.","Missing endpoints are left blank, not replaced by a nearby period.");
      csv=[[L("Seri","Series"),ad(bas),ad(son),bic==="ham"?L("Fark","Difference"):L("Fark (puan)","Difference (pts)"),...(bic==="ham"?[L("Değişim (%)","Change (%)")]:[])],...satir];
    }else if(mat){
      const liste=[...el("Seriler").querySelectorAll(":checked")].map(b=>sec(veri[Number(b.value)]));
      if(liste.length<2 || liste.length>4) return hata(L("Matris için 2–4 seri seç. Tek seriyle diğer yöntemleri kullanabilirsin.","Select 2–4 series for the matrix. With one series, use the other methods."));
      const ortak=el("Ortak").value==="tum";
      if(ortak){
        const kumeler=liste.map(s=>new Set(s.alan.filter(p=>Number.isFinite(p.deger)).map(p=>p.donem)));
        for(const s of liste) s.alan=s.alan.filter(p=>kumeler.every(k=>k.has(p.donem)));
      }
      ({html,csv}=matris(liste));
      etiket=L("Pearson korelasyonu · ","Pearson correlation · ")+el("Ortak").selectedOptions[0].textContent;
      not=L("Gecikmeleri görmek için bir hücre seç. Mavi pozitif, turuncu negatif ilişkiyi gösterir.","Select a cell to see lags. Blue shows positive, orange negative association.");
      yontem=(ortak?L("Tüm hücrelerde aynı dönemler kullanılır. Gecikme görünümü seçilen çifti ayrıca eşleştirir. ","All cells use the same periods. The lag view matches the selected pair separately. "):L("Her hücrede aynı dönemde dolu olan çiftler kullanılır. ","Each cell uses pairs filled in the same period. "))+L("n, ortak gözlem sayısıdır. ","n is the number of common observations. ")+uyari;
    }else if(gec){
      const rows=Array.from({length:yil*2+1},(_,i)=>{const k=i-yil;return {k,...c.korelasyon(x.alan,y.alan,k)};});
      etiket=`Gecikmeli korelasyon · X = ${x.ad} · Y = ${y.ad}`;
      not=L(`Pozitif gecikmede X önce gelir. Örneğin +1, X ile bir ${birim} sonraki Y’yi eşleştirir.`,`With a positive lag X leads. For example, +1 pairs X with Y one ${birim} later.`);
      yontem=L("Her iki gözlem de seçili aralıkta kalır. ","Both observations stay within the selected range. ")+uyari;
      csv=[[`Gecikme (${birim})`,L("Pearson r","Pearson r"),L("Ortak gözlem","Common observations")],...rows.map(p=>[p.k,p.r,p.n])];
      html=rows.map(({k,r,n})=>`<div class="ist-gec"><span>${k>0?"+":""}${k} ${birim}</span><span class="eksen"><i style="left:${50+Math.min(0,r)*50}%;width:${Math.abs(r)*50}%;background:${g.PALET[r<0?1:0]}"></i></span><b>${fmt(r,3)}</b><small>n = ${n}</small></div>`).join("");
    }
    if(ss){
      const k=Number(el("Pencere").value);
      const bant=c.hareketliBant(x.alan,k);
      const p=bant.filter(r=>r.ss!==null).at(-1);
      if(!p) return hata(L(`Aralıkta ${k} ardışık dolu dönem yok. Aralığı genişlet veya pencereyi küçült.`,`The range has no ${k} consecutive filled periods. Widen the range or shorten the window.`));
      const tek=el("Cizim").value==="ss";
      const alanlar=tek?[["ss",L("Standart sapma","Standard deviation")]]:[["deger",L("Seri","Series")],["ort",L("Ortalama","Mean")],["alt",L("Alt sınır","Lower bound")],["ust",L("Üst sınır","Upper bound")]];
      const seriler=alanlar.map(([id,ad])=>({ad,seri:bant.map(p=>({donem:p.donem,deger:p[id]}))}));
      etiket=`${x.ad} · ${k} ${birim}`;
      el("Grafik").innerHTML=g.grafikCiz(seriler,{baslik:tek?L("Hareketli standart sapma","Rolling standard deviation"):L("Hareketli ortalama ve sapma bantları","Moving average and deviation bands"),altBaslik:etiket.slice(0,64)+" · "+aciklama,yukseklik:390}).svg;
      not=`${ad(p.donem)} · ${L("Son hesaplanan standart sapma","Latest standard deviation")} ${fmt(p.ss,3)}${bic==="ham"?"":L(" puan"," pts")}.`;
      yontem=L("Örneklem standart sapması (n − 1). Eksik pencereler boş bırakılır. Bantlar ortalamanın bir standart sapma altını ve üstünü gösterir. Güven aralığı olarak yorumlanamaz.","Sample standard deviation (n − 1). Incomplete windows are left blank. Bands show one standard deviation below and above the mean. They are not a confidence interval.");
      csv=[[L("Dönem","Period"),L("Seri","Series"),L("Ortalama","Mean"),L("Std. sapma","Std. dev."),L("Alt sınır","Lower bound"),L("Üst sınır","Upper bound")],...bant.reverse().map(p=>[ad(p.donem),p.deger,p.ort,p.ss,p.alt,p.ust])];
    }else if(buy){
      const b=c.bilesikBuyume(x.alan,bas,son);
      if(!b) return hata(L("Başlangıç ve bitiş için pozitif değerli iki farklı dönem seç.","Select two different periods with positive values for start and end."));
      etiket=x.ad+L(" · Bileşik yıllık büyüme"," · Compound annual growth");
      not=L(`${b.n} ${birim} boyunca toplam değişim %${fmt(b.toplam)}. Yıllık bileşik değişim %${fmt(b.yillik)}.`,`Total change over ${b.n} ${birim}s: ${fmt(b.toplam)}%. Compound annual change: ${fmt(b.yillik)}%.`);
      yontem=L(`100 × [(son / ilk)^(${yil} / dönem sayısı) − 1]. Ara değerler kullanılmaz. `,`100 × [(last / first)^(${yil} / number of periods) − 1]. Intermediate values are not used. `)+(b.n<yil?L("Bir yıldan kısa süre yıllıklandırılmıştır.","A period shorter than one year has been annualised."):"");
      csv=[[L("Gösterge","Indicator"),L("Değer","Value")],[ad(bas),b.ilk],[ad(son),b.son],[L("Geçen "+birim,birim[0].toUpperCase()+birim.slice(1)+"s elapsed"),b.n],[L("Toplam (%)","Total (%)"),b.toplam],[L("Yıllık bileşik (%)","Compound annual (%)"),b.yillik]];
    }else if(tur==="mevsim"){
      const p=c.mevsimProfili(x.alan);
      if(!p.some(r=>r.n)) return hata(L("Seçili dönemde kullanılabilir değer yok.","No usable values in the selected period."));
      const adlar=yil===4?L(["Ç1","Ç2","Ç3","Ç4"],["Q1","Q2","Q3","Q4"]):g.AYLAR_KISA;
      etiket=x.ad+L(" · Mevsim profili"," · Seasonal profile");
      not=L("Her sütun aynı takvim döneminin yıllar içindeki ortalamasını gösterir.","Each column shows the average of the same calendar period across years.");
      yontem=L("Her grup eldeki gözlemleri kullanır. n değerlerini karşılaştır. Bu özet mevsimsel arındırma yapmaz. Eğilim ve eksik yıllar karşılaştırmayı etkileyebilir.","Each group uses the available observations. Compare the n values. This summary does not seasonally adjust. Trend and missing years can affect the comparison.");
      const max=Math.max(...p.map(r=>Math.abs(r.ort)))||1;
      el("Grafik").innerHTML=`<div class="ist-mevsim">${p.map((r,i)=>`<div title="${adlar[i]} · ${fmt(r.ort)}"><div><i style="height:${Math.abs(r.ort)*50/max}%;bottom:${r.ort<0?50+r.ort*50/max:50}%;background:${g.PALET[r.ort<0?1:0]}"></i>${r.n?"":"—"}</div>${adlar[i]}</div>`).join("")}</div>`;
      csv=[[L("Dönem","Period"),"n",L("Ortalama","Mean"),L("Medyan","Median"),L("En düşük","Minimum"),L("En yüksek","Maximum")],...p.map((r,i)=>[adlar[i],r.n,r.ort,r.medyan,r.min,r.max])];
    }
    el("Not").textContent=not;
    el("Yontem").textContent=yontem+(bic!=="ham"?L(" Değişim için aralık öncesindeki baz dönem kullanılabilir."," Rates of change may use the base period before the range."):"");
    el("Tablo").innerHTML=html || tablo(csv[0],csv.slice(1));
    aktar(csv,[kaynak,tarih,aciklama,etiket].join(" · "));
}
  for(const b of dugmeler) b.onclick=()=>{tur=b.dataset.ist;ciz();};
  el("Kaynak").onchange=kur;
  el("Ayar").onchange=ciz;
  el("Seriler").onchange=ciz;
  el("Tablo").onclick=e=>{
    const btn=e.target.closest("[data-x]");
    if(!btn) return;
    el("X").value=btn.dataset.x;
    el("Y").value=btn.dataset.y;
    tur="gecikme";
    ciz();
    el("Menu").scrollIntoView({block:"start"});
  };
  return kur;
}
