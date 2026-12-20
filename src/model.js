import { t } from "./dil.js";
import { el, kac, fmt, kisa, tarih, tablo, csvIndir, secenek } from "./ortak.js";
import * as c from "./cekirdek.js";
import * as g from "./grafik.js";
import { ekk, orneklem, adf, kpss } from "./ekonometri.js";
import { kaynaklar } from "./karsilastir.js";

const $=id=>el("m"+id);
const n4=x=>x===null?"—":Math.abs(x)>=1e6||x!==0&&Math.abs(x)<.00005?x.toExponential(3):fmt(x,4);
const hataOlasi=p=>p!==null&&p<.0001?t("<0,0001","<0.0001"):n4(p);
const katsayiBas=()=>[t("Değişken","Variable"),t("Katsayı","Estimate"),t("Std. hata","Std. error"),"t","p",t("Alt %95","95% low"),t("Üst %95","95% high")];
const limit=n=>Array.from({length:n+1},(_,i)=>[String(i),String(i)]);
const ref=(url,ad)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${ad} ↗</a>`;
const adfRef="https://www.econ.queensu.ca/research/working-papers/1227";
const sm="https://www.statsmodels.org/stable/generated/";
const kaynakKpss=sm+"statsmodels.tsa.stattools.kpss.html";
const kaynakOls="https://www.itl.nist.gov/div898/handbook/pmd/section4/pmd431.htm";

function grafik(seriler){
  const dar=$("Grafik").clientWidth<500;
  return g.grafikCiz(seriler,{genislik:dar?450:840,yukseklik:dar?285:320,kompakt:true}).svg;
}
function sacilim(x,y,donem,k,adX,adY){
  const dar=$("Grafik").clientWidth<510,W=dar?430:840,H=dar?320:365;
  const ex=g.yEkseni(Math.min(...x),Math.max(...x));
  const hesap=v=>k[0].deger+v*k[1].deger;
  const ey=g.yEkseni(Math.min(...y,hesap(ex.alt),hesap(ex.ust)),Math.max(...y,hesap(ex.alt),hesap(ex.ust)));
  const l=Math.max(65,...ey.ticks.map(v=>fmt(v,ey.ondalik).length*7.5+15)),r=W-37;
  const u=39,a=H-56,px=v=>l+(v-ex.alt)*(r-l)/(ex.ust-ex.alt),py=v=>a-(v-ey.alt)*(a-u)/(ey.ust-ey.alt);
  const girdi=[`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${kac(adY)} / ${kac(adX)}" font-size="13" fill="currentColor">`];
  for(const y0 of ey.ticks)girdi.push(`<path d="M${l} ${py(y0)}H${r}" stroke="currentColor" opacity=".15"/><text x="${l-10}" y="${py(y0)+4}" text-anchor="end">${fmt(y0,ey.ondalik)}</text>`);
  let last=-Infinity;
  for(const x0 of ex.ticks){
    const v=fmt(x0,ex.ondalik);
    if(px(x0)-last<v.length*8+12)continue;
    last=px(x0);
    girdi.push(`<text x="${px(x0)}" y="${a+20}" text-anchor="middle">${v}</text>`);
  }
  girdi.push(`<text x="${l}" y="19">Y · ${kac(kisa(adY,32))}</text><text x="${(r+l)/2}" y="${H-9}" text-anchor="middle">X · ${kac(kisa(adX,32))}</text>`);
  x.forEach((v,i)=>girdi.push(`<circle cx="${px(v)}" cy="${py(y[i])}" r="4" fill="${g.PALET[0]}" opacity=".72"><title>${tarih(donem[i])} · X ${fmt(v)} · Y ${fmt(y[i])}</title></circle>`));
  girdi.push(`<path d="M${l} ${py(hesap(ex.alt))}L${r} ${py(hesap(ex.ust))}" fill="none" stroke="${g.PALET[1]}" stroke-width="2.5"/></svg>`);
  return girdi.join("");
}
function kartlar(liste){
  $("Kartlar").innerHTML=liste.map(([ad,v])=>`<div><span>${kac(ad)}</span><b>${kac(v)}</b></div>`).join("");
}
function yanit(baslik,aciklama,yorum,yontem,kaynak){
  $("Baslik").textContent=baslik;
  $("Aciklama").textContent=aciklama;
  $("Yorum").textContent=yorum;
  $("Yontem").textContent=yontem;
  $("Kaynak").innerHTML=kaynak;
}
function donustur(s,fark){
  if(!fark)return s;
  const h=new Map(s.seri.map(p=>[p.donem,p.deger]));
  const seri=s.seri.slice(1).map(({donem,deger})=>{
    const v=h.get(c.donemEkle(donem,-1));
    return {donem,deger:Number.isFinite(v)&&Number.isFinite(deger)?deger-v:null};
  });
  return {...s,ad:"Δ "+s.ad,seri};
}
export function modelKur(){
  let tur="ols",cizim="tahmin",veri=null,once="",csv=[],grafikYenile=null;
  secenek($("Gec"),limit(12),"0");
  secenek($("Bant"),limit(24),"3");
  secenek($("P"),[["bic",t("Otomatik · BIC","Auto · BIC")],["aic",t("Otomatik · AIC","Auto · AIC")],...limit(12)],"bic");
  secenek($("K"),[["auto",t("Kısa kural","Short rule")],...limit(24)],"auto");
  const girdi=()=>["Y","Gec","SH","Bant","P","Trend","K","Fark","Ortak"];
  function regresyon(liste){
    const gec=+$("Gec").value;
    const {y,xler,donemler,adlar}=orneklem(liste,+$("Y").value,gec);
    const yontem=$("SH").value,gecikme=+$("Bant").value;
    const r=ekk(y,xler,{yontem,gecikme,donemler});
    const ad=[t("Sabit","Constant"),...adlar.slice(1).map(x=>x+(gec?" (t−"+gec+")":""))];
    const sh=$("SH").selectedOptions[0].textContent+(yontem==="hac"?" ("+gecikme+")":"");
    const bas=katsayiBas();
    const rows=r.katsayilar.map(({deger,sh,t,p,alt,ust},i)=>[ad[i],deger,sh,t,p,alt,ust]);
    $("Sonuc").innerHTML=tablo(bas,rows.map(row=>row.map((v,i)=>i===0?v:i===4?hataOlasi(v):n4(v))));
    const olculer=[["n",r.n],["R²",r.r2],[t("Düzeltilmiş R²","Adjusted R²"),r.duzeltilmis],[t("Artık std. hata","Residual SE"),r.s],["Durbin–Watson",r.dw]];
    kartlar(olculer.map(([etiket,v],i)=>[etiket,i?n4(v):v]));
    const fark=liste[0].seri.length-r.n;
    const bilgi=t("Bağımlı seri","Outcome")+" · "+adlar[0]+"   /   "+sh+"   /   "+tarih(donemler[0])+" – "+tarih(donemler.at(-1))+
      "   /   "+t("Dışarıda kalan dönem","Excluded periods")+" "+fark;
    const yorum=[
      t("Birlikte hareket nedensellik göstermez. Ortak eğilimler ve örtüşen yıllık oranlar yanıltıcı olabilir.","Association is not causation. Common trends and overlapping annual rates may mislead."),
      yontem==="klasik"&&r.dw!==null&&r.dw<1?t("Artıklar art arda benzer yönde hareket ediyor. Klasik standart hataları Newey–West ile karşılaştır.","Residuals show persistence. Compare conventional standard errors with Newey–West."):"",
      r.tam?t("Tam uyumda istatistiksel çıkarım gösterilmez.","Inference is unavailable for an exact fit."):"",
      r.dw===null&&!r.tam?t("Takvimde boşluk olduğu için Durbin–Watson hesaplanmadı.","Calendar gaps prevent the Durbin–Watson calculation."):"",
      r.n<30?t("Küçük örneklemde sonuçlar hassas olabilir.","Results may be sensitive in small samples."):""
    ].filter(Boolean).join(" ");
    const yontemNot=t("Sabit terimli en küçük kareler. Yalnız Y ve tüm X değerlerinin bulunduğu dönemler kullanılır. Pozitif gecikme X’in geçmiş değerini kullanır. İki yönlü p ve %95 güven aralığı için Student t dağılımı kullanılır. Serbestlik derecesi ","Ordinary least squares with an intercept and complete cases. A positive lag uses earlier X values. Two-sided p-values and 95% intervals use Student’s t with residual degrees of freedom ")+r.df+". "+
      ({klasik:t("Klasik çıkarım bağımsız, sabit varyanslı ve normal hatalar varsayar.","Classical inference assumes independent normal errors of constant variance."),
        hc1:t("HC1 değişen varyansa dayanıklıdır. Seri korelasyonunu düzeltmez. Çıkarım yaklaşıktır.","HC1 allows heteroskedasticity, but assumes no serial correlation. Inference is approximate."),
        hac:t("Newey–West, Bartlett ağırlıklarıyla değişen varyansı ve seri korelasyonunu dikkate alır. n/(n−k) düzeltmesi kullanılır. Çıkarım yaklaşıktır.","Newey–West uses Bartlett weights and n/(n−k) scaling for heteroskedasticity and autocorrelation. Inference is approximate.")})[yontem];
    yanit(t("Doğrusal regresyon","Linear regression"),bilgi,yorum,yontemNot,ref(kaynakOls,"NIST · OLS")+ref(sm+"statsmodels.regression.linear_model.OLSResults.get_robustcov_results.html","HC1 / HAC")+ref(sm+"statsmodels.stats.stattools.durbin_watson.html","Durbin–Watson"));
    const hbas=[t("Dönem","Period"),adlar[0],t("Tahmin","Fitted"),t("Artık","Residual"),...ad.slice(1)];
    const gozlem=donemler.map((d,i)=>[d,y[i],r.tahmin[i],r.hata[i],...xler.map(x=>x[i])]);
    $("Satirlar").innerHTML=tablo(hbas,gozlem.map(([d,...v])=>[tarih(d),...v.map(n4)]).reverse());
    $("Gozlemler").hidden=false;
    if(xler.length!==1&&cizim==="sacilim")cizim="tahmin";
    $("Cizim").hidden=false;
    grafikYenile=()=>{
      for(const b of $("GrafikMenu").children){
        b.hidden=b.dataset.ciz==="sacilim"&&xler.length!==1;
        b.ariaPressed=String(cizim===b.dataset.ciz);
      }
      const sapma=cizim==="artik";
      const seri=(ad,a)=>({ad,seri:a.map((deger,i)=>({deger,donem:donemler[i]}))});
      $("GrafikBas").textContent=cizim==="sacilim"?t("Gözlemler ve EKK doğrusu","Observations and OLS line"):sapma?t("Artıklar · Y − Ŷ","Residuals · Y − Ŷ"):t("Gerçekleşen (mavi) ve tahmin (turuncu)","Observed (blue) and fitted (orange)");
      $("Grafik").innerHTML=cizim==="sacilim"?sacilim(xler[0],y,donemler,r.katsayilar,ad[1],adlar[0]):grafik(sapma?[seri("e",r.hata)]:[seri("Y",y),seri("Ŷ",r.tahmin)]);
    };
    grafikYenile();
    csv=[bas,...rows,[],...olculer,["df",r.df],["SSE",r.sse],[],hbas,...gozlem];
  }
  function duragan(liste){
    const secilen=liste[+$("Y").value],trend=$("Trend").value==="ct";
    const sec=$("P").value, bant=$("K").value;
    const a=adf(secilen.seri,{trend,gecikme:["bic","aic"].includes(sec)?sec:+sec});
    const k=kpss(secilen.seri,{trend,gecikme:bant==="auto"?bant:+bant});
    const bas=[t("Test","Test"),"n",t("Gecikme","Lags"),t("İstatistik","Statistic"),t("%1","1%"),t("%5","5%"),t("%10","10%"),t("H₀ · %5","H₀ · 5%")];
    const rows=[a,k].map((v,i)=>[i?"KPSS":"ADF",v.n,v.p,v.istatistik,...v.kritik,v.red?t("Reddedildi","Rejected"):t("Reddedilemedi","Not rejected")]);
    $("Sonuc").innerHTML=tablo(bas,rows.map(r=>r.map((v,i)=>i>=3&&i<=6?n4(v):v)));
    const terim=trend?t("trend etrafında","around a linear trend"):t("sabit etrafında","around a constant");
    const sonuc=a.red&&!k.red?t("İki sonuç da durağanlıkla uyumlu.","Both results are consistent with stationarity."):
      !a.red&&k.red?t("İki sonuç da durağan olmama yönünde.","Both tests point towards non-stationarity."):
      a.red?t("İki test de sıfır hipotezini reddetti. Sonuçlar çelişiyor.","Both null hypotheses were rejected. The results conflict."):
      t("İki test de sıfır hipotezini reddedemedi. Sonuç belirsiz.","Neither null was rejected. Evidence is inconclusive.");
    const metin=t("ADF için H₀ birim kök, KPSS için H₀ seçilen terim etrafında durağanlıktır. Karar düzeyi %5. ","ADF tests a unit root, KPSS tests stationarity about the chosen deterministic terms. Decisions use 5%. ")+sonuc+" "+t("Gecikme, kırılmalar ve örneklem uzunluğu sonucu etkiler.","Lag choices, breaks and sample size affect both tests.");
    const not=t("ADF · Kritik değerler MacKinnon (2010) tek seri yüzeyinden, etkin gözlem sayısıyla hesaplanır. Test istatistiği kritik değerden küçükse birim kök reddedilir. AIC/BIC seçiminde adaylar ortak örneklemde, son model seçilen gecikmeyle yeniden kestirilir. Bu aralık için en yüksek gecikme ","ADF · Finite-sample MacKinnon (2010) single-series critical values use the effective sample. Reject a unit root below the threshold. AIC/BIC compares a common sample then refits at the selected lag. Maximum lag for this window ")+a.enCok+". "+
      t("KPSS · Kısmi artık toplamlarının kareleri Bartlett uzun dönem varyansıyla ölçeklenir. Kısa kural ⌊4(n/100)¼⌋. İstatistik kritik değerden büyükse durağanlık reddedilir. İki test de kesintisiz veri gerektirir.","KPSS · Squared partial sums of residuals use a Bartlett long-run variance estimate. Short rule ⌊4(n/100)¼⌋. Reject stationarity above the threshold. Both tests require consecutive data.");
    yanit(t("Durağanlık testleri","Stationarity tests"),secilen.ad+" · "+terim+" · ADF "+$("P").selectedOptions[0].textContent+" · KPSS "+$("K").selectedOptions[0].textContent,metin,not,ref(adfRef,"MacKinnon (2010)")+ref(kaynakKpss,"KPSS"));
    $("Cizim").hidden=false;
    $("GrafikMenu").hidden=true;
    $("GrafikBas").textContent=secilen.ad;
    grafikYenile=()=>{$("Grafik").innerHTML=grafik([secilen]);};
    grafikYenile();csv=[bas,...rows,[],[t("Dönem","Period"),secilen.ad],...secilen.seri.map(p=>[p.donem,p.deger])];
  }

  function korelasyon(liste){
    if(liste.length<2)throw Error(t("Korelasyon için en az iki seri seç.","Select at least two series for correlation."));
    const gec=+$("Gec").value;
    if($("Ortak").value==="tum"){
      const dolu=liste[0].seri.map((p,i)=>liste.every(s=>Number.isFinite(s.seri[i].deger)));
      liste=liste.map(s=>({...s,seri:s.seri.filter((p,i)=>dolu[i])}));
    }
    const mat=liste.map(x=>liste.map(y=>c.korelasyon(x.seri,y.seri,gec)));
    const bas=[t("X ↓ / Y →","X ↓ / Y →"),...liste.map(s=>s.ad)];
    $("Sonuc").innerHTML=tablo(bas,mat.map((r,i)=>[liste[i].ad,...r.map(p=>n4(p.r))]));
    for(const [i,tr] of [...$("Sonuc").querySelectorAll("tbody tr")].entries()){
      [...tr.querySelectorAll("td")].forEach((td,j)=>{
        const {r,n}=mat[i][j];
        td.className="m-hucre";
        td.style.setProperty("--renk",g.PALET[r<0?1:0]);
        td.style.setProperty("--agirlik",(Math.abs(r)*31)+"%");
        const boyut=document.createElement("small");boyut.textContent="n = "+n;td.append(boyut);
      });
    }
    const not=gec===0?t("Aynı dönemdeki X ve Y eşleştirilir.","X and Y use the same period."):t("Satırdaki X, sütundaki Y’den ","Row X leads column Y by ")+gec+t(" dönem önce ölçülür."," periods.");
    yanit(t("Pearson korelasyonu","Pearson correlation"),not+" "+$("Ortak").selectedOptions[0].textContent,
      t("Korelasyon nedensellik göstermez. Eğilimler ve ortak mevsimsellik ilişkiyi güçlendirebilir.","Correlation is not causation. Trends or common seasonality may inflate the relationship."),
      t("Kovaryans iki serinin standart sapmalarının çarpımına bölünür. En az üç ortak gözlem ve iki değişkende de değişkenlik gerekir. Ortak örneklemde her iki tarihte tüm seriler dolu olmalıdır.","Covariance divided by the product of the standard deviations. At least three pairs and variation in both series are required. Common sampling requires all series on both dates."),ref("https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/correlat.htm","NIST · Pearson"));
    csv=[bas,...mat.map((r,i)=>[liste[i].ad,...r.map(p=>p.r)]),[],["n",...bas.slice(1)],...mat.map((r,i)=>[liste[i].ad,...r.map(p=>p.n)])];
  }
  function ciz(){
    if(!veri)return;
    const {liste,bas,son}=veri;
    for(const b of $("Menu").children)b.ariaPressed=String(b.dataset.model===tur);
    $("Ayar").querySelectorAll("[data-yontem]").forEach(n=>n.hidden=!n.dataset.yontem.split(" ").includes(tur));
    $("YBas").hidden=tur==="kor";
    $("YBas").querySelector("span").textContent=tur==="ols"?t("Bağımlı seri (Y)","Outcome (Y)"):t("Test serisi","Test series");
    $("BantKutu").hidden=tur!=="ols"||$("SH").value!=="hac";
    $("Hata").hidden=true;
    $("Cikti").hidden=false;
    $("GrafikMenu").hidden=false;
    $("Cizim").hidden=$("Gozlemler").hidden=true;
    $("Kartlar").replaceChildren();
    $("Sonuc").replaceChildren();
    $("Sonuc").classList.toggle("lab-dikey",tur!=="kor");
    $("Grafik").replaceChildren();
    $("Csv").disabled=$("Rapor").disabled=true;
    grafikYenile=null;
    const fark=$("Fark").value==="1";
    const ad=el("labAd").textContent;
    $("Donem").textContent=[ad,tarih(bas)+" – "+tarih(son),fark?t("Birinci fark","First difference"):""].filter(Boolean).join(" · ");
    try{
      ({ols:regresyon,adf:duragan,kor:korelasyon})[tur](liste.map(s=>donustur(s,fark)));
      $("Csv").disabled=$("Rapor").disabled=false;
    }catch(e){
      $("Cikti").hidden=true;$("Hata").hidden=false;$("Hata").textContent=e.message;
    }
  }
  function kur(v){
    veri=v;
    const kod=JSON.stringify(v.liste.map(x=>[x.id,x.ad]));
    if(kod!==once){
      const onceki=$("Y").selectedOptions[0]?.textContent;
      secenek($("Y"),v.liste.map((s,i)=>[i,s.ad]),v.liste.findIndex(s=>s.ad===onceki));
      once=kod;
    }
    ciz();
  }
  for(const b of $("Menu").children)b.onclick=()=>{tur=b.dataset.model;ciz();};
  for(const b of $("GrafikMenu").children)b.onclick=()=>{cizim=b.dataset.ciz;grafikYenile?.();};
  $("Ayar").onchange=ciz;
  $("Csv").onclick=()=>csvIndir([[$("Baslik").textContent],[$("Donem").textContent],[$("Aciklama").textContent],...csv,[],[$("Yorum").textContent],[$("Yontem").textContent],[kaynaklar(veri.liste)]],"model-"+tur);
  $("Rapor").onclick=()=>{el("kagitStil").textContent="@page{size:A4;margin:14mm}";document.body.classList.add("model-baski");window.print();};
  window.addEventListener("afterprint",()=>document.body.classList.remove("model-baski"));
  let gen=0;
  new ResizeObserver(([e])=>{
    const w=e.contentRect.width;
    if(w&&w!==gen){gen=w;grafikYenile?.();}
  }).observe($("Grafik"));
  return {kur,kayit:()=>({tur,cizim,alan:Object.fromEntries(girdi().map(k=>[k,$(k).value]))}),yukle:k=>{
    if(!k)return;
    if(["ols","kor","adf"].includes(k.tur))tur=k.tur;
    if(["tahmin","artik","sacilim"].includes(k.cizim))cizim=k.cizim;
    for(const id of girdi())if([...$(id).options].some(o=>o.value===k.alan?.[id]))$(id).value=k.alan[id];
    ciz();
  }};
}
