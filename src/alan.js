import { t, dil } from "./dil.js";
import { el, kac, secenek, indir, kisa } from "./ortak.js";
import { bosDepo, birlestir, dosyaDogrula, kayitDogrula, varsayilan, depoAnahtar, panoKodlari } from "./depo.js";
import { YERLESIK_TUFE } from "./veri.js";
import { katalog } from "./karsilastir.js";
const $=id=>el("alan"+id);
const sayfalar=()=>({lab:t("Karşılaştırma","Comparison"),ana:t("Genel bakış","Overview"),atolye:t("Seri Atölyesi","Series Studio"),analiz:t("Analiz","Analysis"),kesit:t("Enflasyon","Inflation")});
export function alanKur({al,ac,pano}){
  let depo=bosDepo(),aday,okunamadi=false;
  const adlar=new Map([...katalog("ay"),...katalog("ceyrek").filter(s=>s.id.startsWith("q"))].map(s=>[s.id,s.ad]));
  const hata=t("Tarayıcı kaydına erişilemedi. Boş alanı ve tarayıcı izinlerini kontrol et.","Storage unavailable. Check browser permissions and free space.");
  const durum=m=>{$("Durum").textContent=m;};
  function oku(){
    try{
      const s=localStorage.getItem(depoAnahtar);
      depo=s?dosyaDogrula(JSON.parse(s)):bosDepo();
      okunamadi=false;
    }catch{okunamadi=true;durum(hata);}
  }
  function yaz(yeni,msj){
    if(okunamadi){durum(hata);return false;}
    try{
      const dogru=dosyaDogrula(yeni);
      localStorage.setItem(depoAnahtar,JSON.stringify(dogru));
      depo=dogru;
    }catch(e){durum(e.name==="Error"?e.message:hata);return false;}
    ciz();durum(msj);
    return true;
  }
  function sec(tur){
    for(const b of $("Menu").children){
      const id=b.dataset.alan;
      b.ariaPressed=String(id===tur);
      $(id[0].toUpperCase()+id.slice(1)).hidden=id!==tur;
    }
    durum(okunamadi?hata:"");
  }
  function acKayit(i){
    const k=depo.kayitlar[i];
    if(!k)return;
    const not=k.surumAy===YERLESIK_TUFE.son?"":t("Bülten ayı farklı. Analizler yerleşik güncel serilerle tekrar hesaplanır. ","This file uses a different release. Analyses use the embedded data. ");
    if(!confirm(not+t("Açık oturum bu kayıtla değişecek. Kaydetmediğin değişiklikleri kaybedebilirsin. Devam edilsin mi?","This will replace the current session. Unsaved changes may be lost. Continue?")))return;
    $("").close();
    ac(structuredClone(k));
  }
  function kayitListe(){
    const q=$("Ara").value.trim().toLocaleLowerCase(dil);
    const liste=depo.kayitlar.map((k,i)=>({...k,i})).filter(k=>(k.ad+" "+k.not).toLocaleLowerCase(dil).includes(q))
      .sort((a,b)=>Number(b.favori)-Number(a.favori)||b.zaman.localeCompare(a.zaman));
    $("Sayi").textContent=t("Çalışmalar","Studies")+" · "+liste.length;
    $("Liste").innerHTML=liste.map(k=>{
      const adi=k.lab?.model?t("Ekonometri","Econometrics"):sayfalar()[k.sayfa];
      const star=k.favori?t("Favorilerden çıkar","Unpin"):t("Genel bakışa sabitle","Pin to overview");
      return `<article data-kayit="${k.i}"><div><b>${kac(k.ad)}</b><small>${adi} · ${new Date(k.zaman).toLocaleString(dil,{dateStyle:"medium",timeStyle:"short"})}</small>${k.not?`<small>${kac(k.not)}</small>`:""}</div>
        <div class="lab-butonlar">
          <button class="yildiz" aria-label="${star} · ${kac(k.ad)}" aria-pressed="${k.favori}" title="${star}" data-k="star">${k.favori?"★":"☆"}</button>
          <button data-k="open">${t("Aç","Open")}</button><button data-k="edit">${t("Ad ve not","Edit info")}</button>
          <button data-k="del">${t("Sil","Delete")}</button>
        </div></article>`;
    }).join("")||`<p>${q?t("Eşleşen çalışma yok.","No matching study."):t("İlk çalışmanı kaydet. Yıldızla işaretlediğin çalışmalar genel bakışta görünür.","Save your first study. Star a study to pin it on the overview.")}</p>`;
  }
  function ciz(){
    kayitListe();
    const favori=el("anaFavori");
    favori.replaceChildren();
    depo.kayitlar.forEach((k,i)=>{
      if(!k.favori)return;
      const b=document.createElement("button");b.textContent="★ "+kisa(k.ad,35);b.title=k.ad;b.onclick=()=>acKayit(i);
      favori.append(b);
    });
    favori.hidden=!favori.children.length;
    $("Kartlar").replaceChildren();
    for(const [i,id] of depo.panom.entries()){
      const label=document.createElement("label"),sec=document.createElement("select");
      label.textContent=t("Gösterge ","Indicator ")+(i+1);
      secenek(sec,panoKodlari.map(k=>[k,adlar.get(k)]),id);
      label.append(sec);$("Kartlar").append(label);
    }
    pano(depo.panom,adlar);
  }
  function goster(tur){
    oku();ciz();sec(tur);
    $("Isim").value="";$("Not").value="";$("Onay").hidden=true;
    $("").showModal();$("").scrollTop=0;
    if(tur==="kayit")$("Isim").focus();
  }
  el("btnAlan").onclick=()=>goster("kayit");
  el("panoAc").onclick=()=>goster("pano");
  $("Kapat").onclick=()=>$("").close();
  for(const b of $("Menu").children)b.onclick=()=>sec(b.dataset.alan);
  $("Ara").oninput=kayitListe;
  $("Form").onsubmit=e=>{
    e.preventDefault();
    const ad=$("Isim").value.trim(),not=$("Not").value.trim();
    if(!ad){durum(t("Bir çalışma adı gir.","Enter a study name."));return;}
    const i=depo.kayitlar.findIndex(k=>k.ad===ad);
    if(i>=0&&!confirm(t("Aynı ada sahip kayıt güncellensin mi?","Replace the study with this name?")))return;
    const kayitlar=depo.kayitlar.slice();
    try{
      kayitlar[i<0?kayitlar.length:i]=kayitDogrula({...al(),zaman:new Date().toISOString(),ad,not,favori:kayitlar[i]?.favori||false});
    }catch{durum(t("Geçerli bir görünüm seç ve girişleri kontrol et.","Select a valid view and check the inputs."));return;}
    $("Ara").value="";
    if(yaz({...depo,kayitlar},t("Çalışma kaydedildi.","Study saved."))){
      $("Isim").value="";$("Not").value="";
    }
  };
  $("Liste").onclick=e=>{
    const b=e.target.closest("[data-k]");if(!b)return;
    const i=+b.closest("article").dataset.kayit;
    const kayitlar=depo.kayitlar.slice(),k={...kayitlar[i]};kayitlar[i]=k;
    if(b.dataset.k==="open")return acKayit(i);
    if(b.dataset.k==="star"){
      if(!k.favori&&kayitlar.filter(x=>x.favori).length>=6)return durum(t("En fazla altı çalışmayı sabitleyebilirsin.","Pin up to six studies."));
      k.favori=!k.favori;
    }
    if(b.dataset.k==="edit"){
      const ad=prompt(t("Çalışma adı","Study name"),k.ad)?.trim();if(!ad)return;
      if(kayitlar.some((x,j)=>j!==i&&x.ad===ad))return durum(t("Bu ad kullanılıyor.","Name in use."));
      const not=prompt(t("Çalışma notu","Note"),k.not);if(not===null)return;
      k.ad=ad;k.not=not.trim();
    }
    if(b.dataset.k==="del"){
      if(!confirm(t("Bu çalışma silinsin mi? ","Delete this study? ")+k.ad))return;
      kayitlar.splice(i,1);
    }
    yaz({...depo,kayitlar},t("Kayıtlar güncellendi.","Library updated."));
  };
  el("panoSifir").onclick=()=>[...$("Kartlar").querySelectorAll("select")].forEach((s,i)=>s.value=varsayilan[i]);
  el("panoKaydet").onclick=()=>{
    const panom=[...$("Kartlar").querySelectorAll("select")].map(s=>s.value);
    if(new Set(panom).size!==4)return durum(t("Dört farklı gösterge seç.","Choose four different indicators."));
    if(yaz({...depo,panom},"")){$("").close();el("btnAna").click();}
  };
  $("Dis").onclick=()=>indir(new Blob([JSON.stringify(depo)],{type:"application/json"}),"iktisat-lab-"+new Date().toISOString().slice(0,10)+".json");
  $("Ic").onclick=()=>$("Dosya").click();
  $("Dosya").onchange=async e=>{
    const dosya=e.target.files[0];if(!dosya)return;
    e.target.value="";aday=null;$("Onay").hidden=true;
    try{
      if(dosya.size>10*1024*1024)throw Error();
      aday=dosyaDogrula(JSON.parse(await dosya.text()));
      $("Onay").hidden=false;$("PanoAl").checked=false;
      $("Bilgi").textContent=aday.kayitlar.length+t(" çalışma bulundu. Aynı adlı farklı kayıtlar yeni adla eklenir."," studies found. Different studies with the same name get a new name.");
      durum("");
    }catch{durum(t("Geçersiz İktisat Lab yedeği veya dosya 10 MB sınırını aşıyor.","Invalid İktisat Lab backup or file larger than 10 MB."));}
  };
  $("Vazgec").onclick=()=>{aday=null;$("Onay").hidden=true;};
  $("Birlestir").onclick=()=>{
    if(!aday)return;
    try{
      const yeni=birlestir(depo,aday);
      if($("PanoAl").checked)yeni.panom=aday.panom;
      if(yaz(yeni,t("Yedek birleştirildi.","Backup merged.")))$("Vazgec").click();
    }catch(e){durum(e.message);}
  };
  $("Temizle").onclick=()=>{
    if(!confirm(t("Tüm adlandırılmış çalışmalar ve gösterge seçimleri silinsin mi?","Delete all named studies and dashboard preferences?")))return;
    try{localStorage.removeItem(depoAnahtar);depo=bosDepo();okunamadi=false;ciz();durum(t("Kayıtlar silindi.","Library cleared."));}catch{durum(hata);}
  };
  window.addEventListener("storage",e=>{if(e.key===depoAnahtar){oku();ciz();}});
  oku();ciz();
}
