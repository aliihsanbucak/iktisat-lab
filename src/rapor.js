import { t as L } from "./dil.js";
const el=id=>document.getElementById(id);
export function raporKur(){
  const dialog=el("raporSec"), kok=el("baski");
  let tur;
  const ekle=(tag,v)=>{
    const n=document.createElement(tag);
    n.textContent=v;
    kok.append(n);
    return n;
  };
  function kopya(node){
    if(!node || node.hidden || !node.textContent.trim() && !node.querySelector("svg")) return;
    const x=node.cloneNode(true);
    x.querySelectorAll("details,input,select,button:not([data-x]):not([data-grup]),label,[hidden],.analiz-menu,#istMenu,#istAyar,#istSeriler,#yolGirdi,.ucret-girdi").forEach(n=>n.remove());
    for(const b of x.querySelectorAll("button")){
      const d=document.createElement(b.hasAttribute("data-grup")?"div":"span");
      d.className=b.className;
      d.style.cssText=b.style.cssText;
      d.append(...b.childNodes);
      b.replaceWith(d);
    }
    for(const n of [x,...x.querySelectorAll("[id]")]){
      if(n.id)n.classList.add("b-"+n.id);
      n.removeAttribute("id");
    }
    kok.append(x);
  }
  for(const b of document.querySelectorAll("[data-rapor]")){
    b.onclick=()=>{
      tur=b.dataset.rapor;
      if(tur==="analiz" && el("analizCsv").disabled){
        alert(L("Rapor için önce geçerli bir analiz sonucu oluştur.","Create a valid analysis result before making a report."));return;
      }
      dialog.returnValue="";
      dialog.showModal();
    };
  }
  dialog.onclose=async()=>{
    if(dialog.returnValue!=="yaz")return;
    const slayt=el("raporBoyut").value==="slayt";
    kok.replaceChildren();
    kok.className=slayt?"sunum":"a4";
    const kurum=el("raporAd").value.trim();
    const ust=ekle("header","");
    const logo=el("imza").querySelector("svg").cloneNode(true);
    const marka=document.createElement("strong");
    marka.textContent="İktisat Lab";
    ust.append(logo,marka,document.createTextNode([kurum,new Date().toLocaleDateString(L("tr-TR","en-GB"))].filter(Boolean).join("   /   ")));
    const panel=document.querySelector("#analiz > div[id]:not([hidden])");
    const ad=tur==="kesit"?L("Enflasyonun dağılımı","Distribution of inflation"):tur==="grafik"?el("baslik").value||L("Seri analizi","Series analysis"):
      panel.id==="istatPanel"?document.querySelector('#istMenu [aria-pressed="true"]').textContent:panel.querySelector("h2").textContent;
    ekle("h1",ad);
    const bilgi=tur==="kesit"?["kesitAy","kesitTur"].map(id=>el(id).selectedOptions[0].textContent).join(" · "):
      tur==="grafik"?el("okumaDonem").textContent:el("analizKaynak").textContent;
    if(bilgi) ekle("p",bilgi).className="b-meta";
    if(el("raporNot").value.trim())ekle("blockquote",el("raporNot").value.trim());
    if(tur==="grafik"){
      kopya(el("grafik"));
      if(!slayt) kopya(el("okumaTablo"));
      kopya(el("taslakMetin"));
      const kaynak=el("kaynak").value.replace(/^\s*Kaynak:\s*/i,"").trim();
      ekle("footer","Kaynak: "+(kaynak || "Belirtilmedi"));
    }else if(tur==="kesit"){
      kopya(el("kesitOzet"));
      kopya(document.querySelector(".kesit-bas"));
      kopya(el("kesitListe"));
      ekle("footer",el("kesitKaynak").textContent+L(" Farklar katkıyı göstermez. Mini grafiklerin ölçekleri ayrıdır."," Gaps do not show contributions. Mini charts use separate scales."));
    }else{
      for(const n of panel.children){
        if(n.matches("header,h2,details,.ucret-girdi,#istMenu,#istAyar,#istSeriler,#yolGirdi"))continue;
        if(n.id==="istNot" && el("istTablo").querySelector(".isi"))continue;
        if(n.id==="yolTarih") {ekle("p",L("Senaryo sonuçları kullanıcı varsayımlarına dayanır.","Scenario results rest on user assumptions.")); continue;}
        if(panel.id==="ucretPanel" && n.tagName==="P" && !n.id)continue;
        if(n.classList.contains("analiz-satir") && !n.classList.contains("kartlar"))continue;
        kopya(n);
      }
      const yontem=panel.querySelector("details:last-child p");
      if(yontem && !slayt)ekle("footer",yontem.textContent);
    }
    if(slayt && tur==="analiz" && panel.id==="makroPanel"){
      const grid=document.createElement("div");
      grid.className="makro-iki";
      const sol=kok.querySelector(".b-makroFiyat"), sag=kok.querySelector(".b-makroHacim");
      const dip=sag.nextElementSibling;
      kok.querySelector(".b-makroOzet").after(grid);
      for(const tablo of [sol,sag]){
        const blok=document.createElement("div");
        blok.append(tablo.previousElementSibling,tablo);
        grid.append(blok);
      }
      grid.firstChild.append(dip);
    }
    el("kagitStil").textContent=slayt?"@page {size:320mm 180mm;margin:10mm 15mm}":"@page {size:A4;margin:13mm 14mm}";
    document.body.classList.add("raporlu");
    await document.fonts.ready;
    window.print();
  };
  window.addEventListener("afterprint",()=>{
    document.body.classList.remove("raporlu");
    kok.replaceChildren();
    el("kagitStil").textContent="";
  });
}