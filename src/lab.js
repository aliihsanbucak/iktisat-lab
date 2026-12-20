import { modelKur } from "./model.js";
import { en, t } from "./dil.js";
import { el, kac, fmt, kisa, tarih, tablo, csvIndir, secenek } from "./ortak.js";
import { katalog, hazirla, uyumlu, karsilastir, kaynaklar } from "./karsilastir.js";
import { BULTEN } from "./veri.js";
import * as g from "./grafik.js";
import * as c from "./cekirdek.js";

export function labKur({okunan,atolye,veriAc}){
  const $=id=>el("lab"+id);
  const modeller=modelKur();
  const paketler=[
    ["fiyat",t("TÜFE ve Yİ-ÜFE","CPI and D-PPI"),"ay","yil",["tufe","yiufe"]],
    ["cekirdek",t("Manşet ve çekirdek","Headline and core"),"ay","yil",["tufe","tufe_b","tufe_c"]],
    ["gida",t("Gıda, konut ve ulaştırma","Food, housing and transport"),"ay","yil",["tufe","hg01","hg04","hg07"]],
    ["ma",t("Mevsim etkisinden arındırılmış","Seasonally adjusted"),"ay","donem",["ma_genel","ma_b","ma_c"]],
    ["makro",t("Enflasyon ve reel büyüme","Inflation and real growth"),"ceyrek","yil",["tufe","q0"]],
    ["hacim",t("Büyüme ve harcama","Growth and expenditure"),"ceyrek","yil",["q0","q1","q4"]],
    ["tablo",t("Kendi tablom","My table")],["ozel",t("Özel seçim","Custom selection")]
  ];
  secenek($("Set"),paketler);
  let secili=[],havuz=[],veri=null,sonuc=null,yer=null,aktif=0,sonGirdi,model=false,acilis=true;
  const olcu=()=>$("Tur").selectedOptions[0].textContent;
  const birim=()=>veri.tur==="ham"?$("Birim").value.trim():veri.tur==="baz"?t("Endeks","Index"):"%";
  const oran=t("Yüzde puan","Percentage points");
  const bas=()=>$("Bas").value,son=()=>$("Son").value;
  const ceyrek=()=>$("Siklik").value==="ceyrek";
  function olculeriKur(tur){
    const liste=[["yil",t("Yıllık %","Annual %")],["donem",ceyrek()?t("Çeyreklik %","Quarterly %"):t("Aylık %","Monthly %")],["baz",t("Başlangıç 100","Start = 100")]];
    if(havuz.some(s=>s.tip==="kisisel"))liste.push(["ham",t("Kendi birimi","Original unit")]);
    secenek($("Tur"),liste,tur);
  }
  function hata(metin){
    sonuc=null;
    $("Hata").hidden=false;
    $("Hata").textContent=metin;
    for(const id of ["Kiyas","Ozet","Meta","Model"]) $(id).hidden=true;
  }
  function paketSec(id){
    if(id==="ozel")return;
    const girdiler=okunan();
    if(id==="tablo"&&!girdiler.length){$("Set").value="ozel";veriAc();return;}
    const [, ,siklik,tur,ids]=paketler.find(p=>p[0]===id);
    $("Set").value=id;
    $("Siklik").value=siklik||c.seriSikligi(girdiler[0].seri);
    havuz=katalog($("Siklik").value,girdiler);
    olculeriKur(tur||"ham");
    secili=(ids||girdiler.slice(0,4).map((s,i)=>"u"+i)).map(id=>({id,oran:false}));
    $("Birim").value="";
    hazirlik(false);
  }
  function secimCiz(){
    const tur=$("Tur").value;
    $("BirimKutu").hidden=tur!=="ham";
    const uygun=havuz.filter(s=>uyumlu(s,tur));
    const kullanilan=new Set(secili.map(x=>x.id));
    $("Seri").replaceChildren();
    secili.forEach((v,i)=>{
      const satir=document.createElement("div");
      const sec=document.createElement("select");
      sec.ariaLabel=t("Seri ","Series ")+(i+1);
      let grup;
      for(const s of uygun){
        if(!grup||grup.label!==s.grup){
          grup=document.createElement("optgroup");grup.label=s.grup;sec.append(grup);
        }
        const opt=new Option(s.ad,s.id);
        opt.title=s.tam;
        opt.disabled=s.id!==v.id&&kullanilan.has(s.id);
        grup.append(opt);
      }
      sec.value=v.id;
      sec.onchange=()=>{secili[i]={id:sec.value,oran:false};ozel();$("Seri").children[i]?.querySelector("select").focus();};
      satir.innerHTML=`<i class="lab-dot" style="background:${g.PALET[i]}"></i>`;
      satir.append(sec);
      const sil=document.createElement("button");
      sil.textContent="×";sil.ariaLabel=t("Çıkar ","Remove ")+sec.selectedOptions[0]?.textContent;
      sil.disabled=secili.length===1;
      sil.onclick=()=>{secili.splice(i,1);ozel();$("Ekle").focus();};
      satir.append(sil);
      if(v.id.startsWith("u")&&["yil","donem"].includes(tur)){
        const etiket=document.createElement("label");
        const oran=document.createElement("input");
        oran.type="checkbox";oran.checked=!!v.oran;
        oran.onchange=()=>{v.oran=oran.checked;ozel();$("Seri").children[i]?.querySelector("input")?.focus();};
        etiket.append(oran,t("Tablodaki değer zaten %","Values are already in %"));satir.append(etiket);
      }
      $("Seri").append(satir);
    });
    $("Ekle").hidden=secili.length>=4||secili.length===uygun.length;
    $("Ekle").onclick=()=>{const v=uygun.find(s=>!kullanilan.has(s.id));if(!v)return;
      secili.push({id:v.id,oran:false});ozel();$("Seri").lastChild.querySelector("select").focus();};
    $("Veri").textContent=okunan().length?t("Okunan tabloyu seç","Use imported table"):t("Kendi tablomu kullan ↗","Import a table ↗");
  }
  function ozel(koru=true){$("Set").value="ozel";hazirlik(koru);}
  function hazirlik(koru,aralik){
    const tur=$("Tur").value;
    const uygun=havuz.filter(s=>uyumlu(s,tur));
    secili=secili.filter(x=>uygun.some(s=>x.id===s.id));
    if(!["yil","donem"].includes(tur))secili.forEach(x=>x.oran=false);
    if(!secili.length)secili=uygun.slice(0,2).map(s=>({id:s.id,oran:false}));
    secimCiz();
    const eski=aralik||[bas(),son()];
    veri=null;
    for(const id of ["Bas","Son","Sure"]) $(id).replaceChildren();
    try{
      veri=hazirla(secili.map(x=>({...havuz.find(s=>s.id===x.id),...x})),tur);
      const d=veri.donemler,donemSec=d.map(d=>[d,tarih(d)]);
      const sonD=koru&&d.includes(eski[1])?eski[1]:d.at(-1);
      const ilkD=koru&&d.includes(eski[0])&&eski[0]<=sonD?eski[0]:d[Math.max(0,d.indexOf(sonD)-(ceyrek()?19:59))];
      secenek($("Bas"),donemSec,ilkD);
      secenek($("Son"),donemSec,sonD);
      for(const yil of [1,3,5,0]){
        const n=yil*(ceyrek()?4:12);
        if(n>=d.length)continue;
        const b=document.createElement("button");
        b.textContent=n?yil+t(" yıl","Y"):t("Tümü","All");
        b.dataset.bas=n?d.at(-n):d[0];
        b.onclick=()=>{$("Bas").value=b.dataset.bas;$("Son").value=d.at(-1);ciz();};
        $("Sure").append(b);
      }
      ciz();
    }catch(e){hata(e.message);}
  }
  function degis(){
    const siklikDegisti=havuz[0]?.siklik!==$("Siklik").value;
    havuz=katalog($("Siklik").value,okunan());
    olculeriKur($("Tur").value);
    ozel(!siklikDegisti);
  }
  function yontem(){
    const acik={
      yil:t("Her düzey serisi bir yıl önceki aynı dönemle karşılaştırılır.","Each level is compared with the same period a year earlier."),
      donem:t("Değişim önceki döneme göre hesaplanır.","Changes are relative to the previous period."),
      baz:t("Seçilen ilk dönem her seride 100 kabul edilir.","Each series starts at 100 in the first selected period."),
      ham:t("Tablodaki değerler olduğu gibi kullanılır. Seçilen serilerin birimlerinin aynı olduğunu kontrol et.","Original values are used. Verify the units are the same.")
    };
    const l=sonuc.liste;
    return [acik[sonuc.tur],ceyrek()&&l.some(s=>s.tip==="endeks")?t("Fiyat endeksleri önce üç tam ayın ortalamasına çevrilir.","Price indices are first averaged across three complete months."):"",
      l.some(s=>s.tip===sonuc.tur||s.oran)?t("Yüzde olarak gelen seriler yeniden dönüştürülmez.","Rates are used directly."):"",
      t("Eksik dönemler doldurulmaz.","Missing periods are not filled.")].filter(Boolean).join(" ");
  }
  function kaynakCiz(){
    $("Not").textContent=yontem();
    const l=sonuc.liste;
    $("Tanim").innerHTML=l.map(s=>`<li>${kac(s.tam)}${s.oran?t(" · doğrudan yüzde"," · percentage as supplied"):""}</li>`).join("");
    const numaralar=[...new Set(l.map(s=>s.bulten))];
    $("Kaynak").innerHTML=numaralar.map(k=>{
      if(!k)return t("Kullanıcının okuduğu tablo","User-provided table");
      const b=BULTEN[k];
      const ad={tufe:t("TÜFE","CPI"),yiufe:t("Yİ-ÜFE","D-PPI"),gsyh:t("GSYH","GDP")}[k];
      return `<div><a href="https://veriportali.tuik.gov.tr/tr/press/${b.no}" target="_blank" rel="noopener noreferrer">${t("TÜİK","TurkStat")} · ${ad} · ${b.no} ↗</a> · ${tarih(b.donem,true)} · ${t("Erişim","Accessed")} ${b.erisim}</div>`;
    }).join("");
  }
  function goster(i,isaret=true){
    if(!sonuc||!yer)return;
    const satir=sonuc.satirlar[i];
    if(!satir)return;
    aktif=i;
    $("Anlik").innerHTML=`<b>${tarih(satir[0],true)}</b>`+sonuc.liste.map((s,j)=>
      `<span><i class="lab-dot" style="background:${g.PALET[j]}"></i>${kac(kisa(s.ad,24))} <b>${fmt(satir[j+1])}</b></span>`).join("");
    const imlec=$("Ciz").querySelector("i");
    imlec.hidden=!isaret||satir[0]<yer.ilk||satir[0]>yer.son;
    imlec.style.left=g.donemdenX(yer,satir[0])*100/yer.W+"%";
  }
  function ciz(){
    if(!veri)return;
    try{
      const d=veri.donemler;
      for(const b of $("Sure").children)b.ariaPressed=String(b.dataset.bas===bas()&&son()===d.at(-1));
      sonuc=karsilastir(veri,bas(),son());
      const {liste,satirlar,ortak,tur}=sonuc;
      $("Hata").hidden=true;
      $("Meta").hidden=false;
      $("Model").hidden=!model;
      $("Kiyas").hidden=$("Ozet").hidden=model;
      kaynakCiz();
      const olcuAd=tur==="ham"?(birim()||olcu()):tur==="baz"?tarih(bas())+" = 100":olcu();
      $("Ad").textContent=olcuAd;
      $("Aralik").textContent=tarih(bas())+" – "+tarih(son());
      $("Ortak").textContent=ortak.length+" / "+satirlar.length+t(" ortak gözlem"," common observations");
      $("Olcu").textContent=olcuAd;
      if(model){modeller.kur(sonuc);return;}
      const fark=["yil","donem"].includes(tur)?oran:t("Fark","Difference");
      $("Deger").innerHTML=tablo([t("Seri","Series"),tarih(bas()),tarih(son()),fark,"n"],liste.map(s=>[s.ad,fmt(s.bas),fmt(s.bitis),fmt(s.fark),s.n]));
      $("Tablo").innerHTML=tablo([t("Dönem","Period"),...liste.map(s=>s.ad)],[...satirlar].reverse().map(([d,...r])=>[tarih(d),...r.map(v=>fmt(v))]));
      cizGrafik();
    }catch(e){hata(e.message);}
  }
  function cizGrafik(){
    if(!sonuc||model)return;
    const dar=$("Ciz").clientWidth<520;
    const {svg,yerlesim}=g.grafikCiz(sonuc.liste.map(s=>({...s,etiket:kisa(s.ad,dar?15:28)})),{genislik:dar?Math.max(340,$("Ciz").clientWidth):890,yukseklik:dar?248:356,kompakt:true});
    yer=yerlesim;
    $("Ciz").innerHTML=svg+"<i hidden></i>";
    if(!yer)return;
    const imlec=$("Ciz").querySelector("i");
    imlec.style.top=yer.ust*100/yer.H+"%"; imlec.style.height=yer.ph*100/yer.H+"%";
    goster(sonuc.satirlar.length-1,false);
  }
  $("Ciz").onpointermove=e=>{
    if(!yer||!sonuc)return;
    const kutu=$("Ciz").getBoundingClientRect();
    const d=g.xtenDonem(yer,(e.clientX-kutu.left)*yer.W/kutu.width);
    goster(c.donemFarki(bas(),d));
  };
  $("Ciz").onpointerleave=()=>{if(sonuc)goster(sonuc.satirlar.length-1,false);};
  $("Ciz").onkeydown=e=>{
    if(!sonuc)return;
    const son=sonuc.satirlar.length-1,i=({ArrowLeft:aktif-1,ArrowRight:aktif+1,Home:0,End:son})[e.key];
    if(i!==undefined){e.preventDefault();goster(Math.max(0,Math.min(son,i)));}
  };
  let gen=0;
  new ResizeObserver(([entry])=>{
    const w=entry.contentRect.width;
    if(w&&w!==gen){gen=w;cizGrafik();}
  }).observe($("Ciz"));
  $("Ac").onclick=()=>{$("Ac").ariaExpanded=String($("Ac").ariaExpanded!=="true");};
  $("Don").onclick=()=>{
    $("Ac").ariaExpanded="false";
    $("Ac").focus({preventScroll:true});$("Ac").scrollIntoView({block:"start"});
  };
  $("Set").onchange=()=>paketSec($("Set").value);
  $("Siklik").onchange=$("Tur").onchange=degis;
  $("Bas").onchange=$("Son").onchange=ciz;
  $("Birim").oninput=ciz;
  $("Veri").onclick=()=>paketSec("tablo");
  function cikti(){
    if(!sonuc)return;
    const {liste}=sonuc;
    const baslik=liste.map(s=>s.ad).join(" · ");
    const kaynak=kaynaklar(liste);
    const alt=$("Ad").textContent+" · "+$("Aralik").textContent;
    return {baslik,alt,kaynak,not:yontem(),liste:liste.map(s=>({ad:s.ad,birim:birim()||t("Düzey","Level"),seri:s.seri,siklik:s.siklik,formul:s.oran?t("Tablodaki oran","Supplied rate"):yontem(),alt}))};
  }
  $("Csv").onclick=()=>{
    const r=cikti();if(!r)return;
    csvIndir([[t("Dönem","Period"),...r.liste.map(s=>s.ad+" ("+s.birim+")")],...sonuc.satirlar,[],[r.alt],[r.kaynak],[r.not]],"comparison");
  };
  $("Atolye").onclick=()=>{if(sonuc)atolye(cikti());};
  function ac(paket){
    const girdi=okunan();
    const degisti=sonGirdi!==girdi;
    sonGirdi=girdi;
    if(paket||acilis){acilis=false;paketSec(paket||"fiyat");}
    else if(degisti){
      if(secili.some(s=>s.id.startsWith("u")))paketSec(girdi.length?"tablo":"fiyat");
      else degis();
    }else ciz();
  }
  function mod(secim){
    model=secim;
    el("btnModel").ariaPressed=String(model);
    el("btnKiyas").ariaPressed=String(!model);
    $("Baslik").textContent=model?t("Ekonometri","Econometrics"):t("Seri karşılaştırması","Compare series");
    ciz();
  }
  el("btnKiyas").onclick=()=>mod(false);
  el("btnModel").onclick=()=>mod(true);
  function kayit(){
    if(!sonuc)return null;
    return {siklik:$("Siklik").value,tur:$("Tur").value,birim:$("Birim").value,bas:bas(),son:son(),secili:secili.map(s=>({...s})),model,ayar:modeller.kayit()};
  }
  function yukle(k){
    if(!k)return;
    sonGirdi=okunan();acilis=false;
    $("Siklik").value=k.siklik;
    havuz=katalog(k.siklik,sonGirdi);
    olculeriKur(k.tur);
    $("Birim").value=k.birim;
    $("Set").value="ozel";
    secili=k.secili.map(s=>({...s}));
    model=k.model;
    hazirlik(true,[k.bas,k.son]);
    mod(model);
    if(model)modeller.yukle(k.ayar);
  }
  return {ac,cikti,mod,kayit,yukle};
}
