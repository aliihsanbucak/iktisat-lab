// Sabit terimli EKK. Sayısal yöntem, kaynaklar ve sınırlamalar YONTEM.md'de.
// Model girdilerine yuvarlama yapılmaz. Eksik tarihlerin iki yanı bitişik sayılmaz.
import { t } from "./dil.js";
import { donemFarki, donemEkle } from "./cekirdek.js";

function toplam(a) {
  let s=0,duzelt=0;
  for(const x of a){
    const y=x-duzelt,b=s+y;
    duzelt=(b-s)-y;
    s=b;
  }
  return s;
}
const ort=a=>toplam(a)/a.length;
const carp=(a,b)=>toplam(a.map((v,i)=>v*b[i]));
const kare=a=>carp(a,a);
const sabitHata=()=>Error(t("Sabit veya doğrusal bağımlı seri var. Bir değişkeni çıkar ya da aralığı değiştir.","A series is constant or linearly dependent. Remove a variable or change the range."));
const ardarda=d=>d.every((x,i)=>!i||donemFarki(d[i-1],x)===1);
const siraHata=()=>Error(t("Kesintisiz dönemler gerekli. Eksik gözlemleri dışarıda bırakan bir aralık seç.","Consecutive dates are required. Select an interval without gaps."));

// Student t için düzenlenmiş eksik beta. log Γ için yineleme ve Stirling açılımı.
function logGama(z){
  let r=0;
  while(z<12){r-=Math.log(z);z++;}
  const q=1/(z*z);
  return r+(z-.5)*Math.log(z)-z+.5*Math.log(2*Math.PI)+
    (1/12-q*(1/360-q*(1/1260-q*(1/1680-q/1188))))/z;
}
function kesir(a,b,x){
  const koru=v=>Math.abs(v)<1e-290?1e-290:v;
  let d=1/koru(1-(a+b)*x/(a+1)),c=1,f=d;
  for(let j=1;j<=512;j++){
    const h=a+2*j;
    for(const m of [j*(b-j)*x/((h-1)*h),-(a+j)*(a+b+j)*x/(h*(h+1))]){
      d=1/koru(1+m*d);
      c=koru(1+m/c);
      f*=c*d;
    }
    if(Math.abs(c*d-1)<5e-14)return f;
  }
  throw Error(t("Olasılık hesabı yakınsamadı.","Probability calculation did not converge."));
}
export function tOlasilik(v,df){
  if(!Number.isInteger(df)||df<=0||!Number.isFinite(v))return null;
  const a=df/2,b=.5,x=df/(df+v*v);
  if(x===0||x===1)return x;
  const f=Math.exp(logGama(a+b)-logGama(a)-logGama(b)+a*Math.log(x)+b*Math.log1p(-x));
  return Math.max(0,Math.min(1,x<(a+1)/(a+b+2)?f*kesir(a,b,x)/a:1-f*kesir(b,a,1-x)/b));
}
function t95(df){
  let alt=0,ust=16;
  for(let i=0;i<45;i++){
    const z=(alt+ust)/2;
    if(tOlasilik(z,df)>.05)alt=z;else ust=z;
  }
  return (alt+ust)/2;
}
// Bartlett ağırlıklarıyla uzun dönem kareler toplamı.
function bartlett(v,l){
  let s=kare(v);
  for(let j=1;j<=l;j++)s+=2*(1-j/(l+1))*carp(v.slice(j),v);
  return s;
}
function kontrolGecikme(j,n){
  if(!Number.isInteger(j)||j<0||j>=n)throw Error(t("Gecikme 0 ile gözlem sayısının bir eksiği arasında olmalı.","Lag must be between zero and the sample size minus one."));
}

// İki geçişli değiştirilmiş Gram–Schmidt. Girdi sütunlarını ortalayıp
// birim norma getirir. R tersinden özgün ölçekteki etki ağırlıkları elde edilir.
export function ekk(y,xler,{yontem="klasik",gecikme=0,donemler}={}){
  const n=y.length,k=xler.length+1,df=n-k;
  if(k<2||df<=0)throw Error(t("En az bir açıklayıcı seri ve tahmin edilen katsayı sayısından fazla gözlem gerekli.","Select a predictor and more observations than coefficients."));
  if(xler.some(x=>x.length!==n)||[y,...xler].some(x=>!x.every(Number.isFinite)))throw Error(t("Modelde eksik veya geçersiz değer var.","Missing or invalid model data."));
  if(!["klasik","hc1","hac"].includes(yontem))throw Error(t("Standart hata seçimi geçersiz.","Invalid covariance type."));
  const kesintisiz=!donemler||(donemler.length===n&&ardarda(donemler));
  if(yontem==="hac"){kontrolGecikme(gecikme,n);if(!kesintisiz)throw siraHata();}
  const my=ort(y),dy=y.map(v=>v-my),sy=Math.sqrt(kare(dy));
  if(!(sy>0)||!Number.isFinite(sy)||y.every(v=>v===y[0]))throw sabitHata();
  const mx=xler.map(ort),sx=[];
  const q=[],r=[],b=[],p=xler.length;
  for(let j=0;j<p;j++){
    const x=xler[j],w=x.map(v=>v-mx[j]);
    const s=Math.sqrt(kare(w));
    if(!(s>0)||!Number.isFinite(s)||x.every(v=>v===x[0]))throw sabitHata();
    sx.push(s);
    const u=w.map(v=>v/s);
    r.push(Array(p).fill(0));
    for(let z=0;z<2;z++){
      for(let i=0;i<j;i++){
        const a=carp(u,q[i]);
        r[i][j]+=a;
        for(let h=0;h<n;h++)u[h]-=a*q[i][h];
      }
    }
    r[j][j]=Math.sqrt(kare(u));
    if(!(r[j][j]>1e-10))throw sabitHata();
    q.push(u.map(v=>v/r[j][j]));
  }
  const inv=Array.from({length:p},()=>Array(p).fill(0));
  for(let i=p-1;i>=0;i--){
    for(let j=i;j<p;j++){
      let v=i===j?1:0;
      for(let h=i+1;h<=j;h++)v-=r[i][h]*inv[h][j];
      inv[i][j]=v/r[i][i];
    }
  }
  const etki=inv.map((row,j)=>y.map((_,h)=>{
    let v=0;
    for(let i=j;i<p;i++)v+=row[i]*q[i][h];
    return v/sx[j];
  }));
  for(let j=0;j<p;j++)b.push(carp(etki[j],dy));
  const katsayi=[my-carp(mx,b),...b];
  etki.unshift(y.map((_,i)=>1/n-toplam(mx.map((m,j)=>m*etki[j][i]))));
  const hata=dy.map((v,i)=>v-toplam(b.map((a,j)=>a*(xler[j][i]-mx[j]))));
  const tahmin=hata.map((v,i)=>y[i]-v);
  const sse=kare(hata),mse=sse/df,tam=sse<=1e-24*sy*sy;
  if(![...katsayi,sse,...tahmin].every(Number.isFinite))throw Error(t("Veri ölçeğini küçült.","Rescale the data."));
  const r2=1-sse/(sy*sy),esik=t95(df);
  const katsayilar=katsayi.map((deger,i)=>{
    const w=etki[i];
    const varyans=yontem==="klasik"?mse*kare(w):n/df*bartlett(w.map((v,j)=>v*hata[j]),yontem==="hc1"?0:gecikme);
    const sh=!tam&&varyans>0&&Number.isFinite(varyans)?Math.sqrt(varyans):null;
    const ist=sh?deger/sh:null;
    return {deger,sh,t:ist,p:tOlasilik(ist,df),alt:sh?deger-esik*sh:null,ust:sh?deger+esik*sh:null};
  });
  const dw=kesintisiz&&!tam?kare(hata.slice(1).map((v,i)=>v-hata[i]))/sse:null;
  return {n,df,r2,duzeltilmis:1-(1-r2)*(n-1)/df,sse,s:Math.sqrt(mse),tam,katsayilar,tahmin,hata,dw};
}

// X'in t−j değeri Y'nin t değeriyle eşleşir. Aralık dışından satır alınmaz.
export function orneklem(liste,yIndex,gecikme=0){
  if(!liste[yIndex]||liste.length<2)throw Error(t("Regresyon için en az iki seri seç.","Select at least two series for regression."));
  const y=liste[yIndex],x=liste.filter((s,i)=>i!==yIndex);
  kontrolGecikme(gecikme,y.seri.length);
  const harita=x.map(s=>new Map(s.seri.map(p=>[p.donem,p.deger])));
  const satirlar=[];
  for(const {donem,deger} of y.seri){
    const once=donemEkle(donem,-gecikme);
    const v=harita.map(h=>h.get(once));
    if(Number.isFinite(deger)&&v.every(Number.isFinite))satirlar.push({donem,y:deger,x:v});
  }
  return {y:satirlar.map(s=>s.y),xler:x.map((_,i)=>satirlar.map(s=>s.x[i])),donemler:satirlar.map(s=>s.donem),adlar:[y.ad,...x.map(s=>s.ad)]};
}

// MacKinnon (2010), Ek tablolar, N=1. Satırlar %1, %5 ve %10 için.
// Sayılar statsmodels/tsa/adfvalues.py tau_c_2010 ve tau_ct_2010 ile doğrulandı.
const MAC={"c":[[-3.43035,-6.5393,-16.786,-79.433],[-2.86154,-2.8903,-4.234,-40.04],[-2.56677,-1.5384,-2.809,0]],"ct":[[-3.95877,-9.0531,-28.428,-134.155],[-3.41049,-4.3904,-9.036,-45.374],[-3.12705,-2.5856,-3.925,-22.38]]};
// Kwiatkowski vd. (1992), Tablo 1. Sıra %10, %5, %2,5 ve %1.
const KP={"c":[0.347,0.463,0.574,0.739],"ct":[0.119,0.146,0.176,0.216]};
function adfReg(v,p,trend,bas=p+1){
  const y=[],seviye=[],zaman=[],gec=Array.from({length:p},()=>[]);
  for(let i=bas;i<v.length;i++){
    y.push(v[i]-v[i-1]);
    seviye.push(v[i-1]);
    zaman.push(i);
    for(let j=1;j<=p;j++)gec[j-1].push(v[i-j]-v[i-j-1]);
  }
  const r=ekk(y,[seviye,...gec,...(trend?[zaman]:[])]);
  if(r.tam||r.katsayilar[1].t==null)throw Error(t("ADF yardımcı regresyonunda artık varyansı yok.","No residual variance in the ADF regression."));
  return r;
}
function dizi(seri,fark){
  if(!ardarda(seri.map(s=>s.donem))||seri.some(p=>!Number.isFinite(p.deger)))throw siraHata();
  const x=seri.map(s=>s.deger);
  const v=fark?x.slice(1).map((u,i)=>u-x[i]):x;
  if(v.length<20)throw Error(t("Kararlı bir rapor için en az 20 kesintisiz gözlem seç.","Select at least 20 consecutive observations for this report."));
  if(v.every(a=>a===v[0]))throw sabitHata();
  return v;
}
export function adf(seri,{trend=false,fark=false,gecikme="bic",ust=12}={}){
  const v=dizi(seri,fark);
  if(!Number.isInteger(ust)||ust<0||ust>24)throw Error(t("Üst gecikme sınırı 0–24 olmalı.","Maximum lag must be 0–24."));
  const enCok=Math.min(ust,Math.floor((v.length-1-(trend?3:2))/3),v.length-21);
  if(enCok<0)throw Error(t("ADF için en az 21 gözlem seç.","Select at least 21 observations for ADF."));
  const otomatik=["bic","aic"].includes(gecikme);
  let p=gecikme;
  if(otomatik){
    let iyi=Infinity;
    for(let j=0;j<=enCok;j++){
      // Aday modeller aynı tarihler üzerinde karşılaştırılır. Sabit terimler ölçütü değiştirmez.
      let r;
      try {r=adfReg(v,j,trend,enCok+1);}catch{continue;}
      const bilgi=r.n*Math.log(r.sse/r.n)+(gecikme==="bic"?Math.log(r.n):2)*(r.n-r.df);
      if(bilgi<iyi){iyi=bilgi;p=j;}
    }
    if(!Number.isFinite(iyi))throw sabitHata();
  }
  if(!Number.isInteger(p)||p<0||p>enCok)throw Error(t("Bu aralıkta ADF için en fazla ","Maximum ADF lag for this range is ")+enCok+t(" gecikme seçilebilir.",".")); 
  const reg=adfReg(v,p,trend),n=reg.n;
  const kritik=MAC[trend?"ct":"c"].map(([a,b,c,d])=>a+(b+(c+d/n)/n)/n);
  const istatistik=reg.katsayilar[1].t;
  return {n,p,enCok,istatistik,kritik,red:istatistik<kritik[1]};
}
export function kpss(seri,{trend=false,fark=false,gecikme="auto"}={}){
  const v=dizi(seri,fark),n=v.length;
  const l=gecikme==="auto"?Math.floor(4*(n/100)**.25):gecikme;
  kontrolGecikme(l,n);
  const m=ort(v);
  let hata=v.map(x=>x-m);
  if(trend){
    const r=ekk(v,[v.map((_,i)=>i+1)]);
    if(r.tam)throw sabitHata();
    hata=r.hata;
  }
  const s2=bartlett(hata,l)/n;
  if(!(s2>0)||!Number.isFinite(s2))throw sabitHata();
  let s=0;
  const istatistik=kare(hata.map(e=>s+=e))/(n*n*s2);
  if(!Number.isFinite(istatistik))throw sabitHata();
  const tablo=KP[trend?"ct":"c"],kritik=[tablo[3],tablo[1],tablo[0]];
  return {n,p:l,istatistik,kritik,red:istatistik>kritik[1]};
}
