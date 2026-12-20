import { t as L } from "./dil.js";
import { istatistikKur } from "./istatistik.js";
import * as c from "./cekirdek.js";
import * as g from "./grafik.js";
import { RESMI_SERILER, YERLESIK_TUFE, GSYH } from "./veri.js";

const el = id => document.getElementById(id);
const fmt = v => c.sayiBicimle(v,2);
const yuzde = v => L("%" + fmt(v), fmt(v) + "%");
const HACIM_EN = {"GSYH":"GDP","Hanehalkı tüketimi":"Household consumption","HHKAOK tüketimi":"NPISH consumption","Devlet tüketimi":"Government consumption","Sabit sermaye yatırımı":"Fixed capital formation","İhracat":"Exports","İthalat":"Imports"};
const puan = v => (c.yuvarla(v,2)>0 ? "+" : "") + fmt(v);
const ay = d => g.donemEtiketi(d,true);
const isim = [L("Temel","Baseline"),L("Alternatif A","Alternative A"),L("Alternatif B","Alternative B")];
const son = YERLESIK_TUFE.son;
const aylar = Array.from({length:12},(_,i)=>c.ayEkle(son,i+1));
let yollar = [], panel = "bazPanel", cikti = [];

function tablo(baslik, satirlar) {
  return `<table><thead><tr>${baslik.map(x=>`<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>` +
    satirlar.map(r=>`<tr>${r.map((x,i)=>i ? `<td>${x}</td>` : `<th scope="row">${x}</th>`).join("")}</tr>`).join("") + "</tbody></table>";
}

function sonuc(id,baslik,satirlar,kaynak) {
  el(id).innerHTML = satirlar.length ? tablo(baslik,satirlar.map(r=>r.map(x=>typeof x==="number" ? fmt(x) : x))) : "";
  el("analizKaynak").textContent = kaynak;
  el("analizCsv").disabled = !satirlar.length;
  cikti = [baslik,...satirlar,[],[kaynak]];
}

function bazCiz(veri) {
  const d = el("bazAy").value;
  const r = veri.find(x=>x.donem===d);
  const kart = (etiket,v)=>`<div>${etiket}<strong>${v}</strong></div>`;
  el("bazOzet").innerHTML = `<div class="analiz-satir kartlar">${kart(ay(c.ayEkle(d,-1)),yuzde(r.onceki))}${kart(ay(d),yuzde(r.yillik))}${kart(L("Yıllık orandaki fark","Change in annual rate"),puan(r.fark)+L(" puan"," pts"))}</div>
    <p>${L(`Hesaptan çıkan ${ay(c.ayEkle(d,-12))} aylık değişimi <b>${yuzde(r.cikan)}</b>. Hesaba giren ${ay(d)} aylık değişimi <b>${yuzde(r.giren)}</b>.`,`Dropping out: ${ay(c.ayEkle(d,-12))} monthly change <b>${yuzde(r.cikan)}</b>. Coming in: ${ay(d)} monthly change <b>${yuzde(r.giren)}</b>.`)}</p>`;
  const max = Math.max(Math.abs(r.cari),Math.abs(r.baz),Math.abs(r.fark)) || 1;
  el("bazDetay").innerHTML = [[L("Baz etkisi","Base effect"),r.baz],[L("Cari ay etkisi","Current month effect"),r.cari],[L("Toplam","Total"),r.fark]].map(([ad,v])=>{
    const w = Math.abs(v)*50/max;
    return `<div class="etki"><span>${ad}</span><span class="eksen"><i style="left:${v<0?50-w:50}%;width:${w}%;background:${g.PALET[v<0?1:0]}"></i></span><b>${puan(v)}</b></div>`;
  }).join("");
  sonuc("bazTablo",[L("Ay","Month"),L("Çıkan (%)","Dropped (%)"),L("Giren (%)","Added (%)"),L("Baz (puan)","Base (pts)"),L("Cari (puan)","Current (pts)"),L("Fark (puan)","Change (pts)"),L("Yıllık (%)","Annual (%)")],
    veri.filter(x=>x.donem<=d && x.donem>=c.ayEkle(d,-11)).reverse().map(x=>[ay(x.donem),x.cikan,x.giren,x.baz,x.cari,x.fark,x.yillik]),
    L("Kaynak: ","Source: ")+YERLESIK_TUFE.kaynakKisa+L(". İktisat Lab hesaplaması.",". İktisat Lab calculation."));
}

function oku(id, tutar=false) {
  const input = el(id), metin = input.value.trim();
  const deger = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(metin) ? Number(metin.replace(",",".")) : NaN;
  const hata = metin!=="" && (!Number.isFinite(deger) || (tutar ? deger<=0 || deger>Number.MAX_SAFE_INTEGER : deger<=-100 || deger>10000));
  input.setAttribute("aria-invalid",String(hata));
  return !metin ? null : hata ? NaN : deger;
}
const uyari = L("İşaretli alanlarda −100’den büyük, en fazla 10.000 olan bir oran gir. Binlik ayırıcı kullanma.","In the marked fields enter a rate above −100 and at most 10,000. Do not use a thousands separator.");

function yolCiz() {
  yollar = [];
  const notlar = [];
  for (let i=0;i<isim.length;i++) {
    const sabit = oku("sabit"+i);
    const oranlar = aylar.map((d,j)=>oku(`ay${i}_${j}`) ?? sabit);
    if (Number.isNaN(sabit) || oranlar.some(Number.isNaN)) { notlar.push(uyari); continue; }
    if (oranlar.every(x=>x===null)) continue;
    if (oranlar.includes(null)) { notlar.push(isim[i]+L(" için eksik ayları veya sabit oranı doldur.",": fill in the missing months or the constant rate.")); continue; }
    yollar.push({ad:isim[i],veri:c.enflasyonYolu(YERLESIK_TUFE.seri,oranlar)});
  }
  if (!yollar.length && !notlar.length) notlar.push(L("Grafiği görmek için en az bir senaryoya aylık oran gir.","Enter monthly rates for at least one scenario to see the chart."));
  el("yolDurum").textContent = [...new Set(notlar)].join(" ");
  const seriler = yollar.map(x=>({ad:x.ad,birim:"%",seri:x.veri.map(p=>({donem:p.donem,deger:p.yillik}))}));
  el("yolGrafik").innerHTML = yollar.length ? g.grafikCiz(seriler,{
    baslik:L("Yıllık TÜFE senaryoları","Annual CPI scenarios"),altBaslik:L("Yıllık değişim (%)","Annual change (%)")+(yollar.length===1?" · "+yollar[0].ad:""),
    kaynak:L("Kullanıcı varsayımları · Son gerçekleşme: ","User assumptions · Latest actual: ")+ay(son)+L(" · TÜİK TÜFE"," · TurkStat CPI"),yukseklik:400
  }).svg : "";
  const aralik = aylar.findIndex(x=>x.endsWith("-12"));
  el("yolOzet").innerHTML = yollar.map(x=>`<div><b>${x.ad}</b><strong>${yuzde(x.veri[aralik].yillik)}</strong>${ay(aylar[aralik])} ${L("yıllık","annual")}<br>${L("12 ay sonra","12 months ahead")} <b>${yuzde(x.veri[11].yillik)}</b></div>`).join("");
  sonuc("yolSonuc",[L("Ay","Month"),...yollar.flatMap(x=>[x.ad+L(" aylık (%)"," monthly (%)"),x.ad+L(" yıllık (%)"," annual (%)")])],
    yollar.length ? aylar.map((d,i)=>[ay(d),...yollar.flatMap(x=>[x.veri[i].aylik,x.veri[i].yillik])]) : [],
    L("Kullanıcı varsayımları. Son gerçekleşme: ","User assumptions. Latest actual: ")+YERLESIK_TUFE.kaynakKisa+".");
}

function faizCiz() {
  const nominal = oku("faizNominal"), beklenen = oku("faizBeklenen"), gercek = oku("faizGercek");
  const hata = [nominal,beklenen,gercek].some(Number.isNaN);
  const secimler = [[L("Beklenen","Expected"),beklenen],[L("Gerçekleşen","Actual"),gercek],...yollar.map(x=>[x.ad+" · "+ay(aylar[11]),x.veri[11].yillik])].filter(x=>Number.isFinite(x[1]));
  const satirlar = hata || nominal===null ? [] : secimler.map(([ad,v])=>[ad,nominal,v,c.reelFaiz(nominal,v)]);
  el("faizDurum").textContent = hata ? uyari : !satirlar.length ? L("Nominal faiz ile en az bir enflasyon oranı veya senaryo gerekli.","Enter a nominal rate and at least one inflation rate or scenario.") : "";
  sonuc("faizTablo",[L("Hesap","Calculation"),L("Nominal (%)","Nominal (%)"),L("Enflasyon (%)","Inflation (%)"),L("Reel faiz (%)","Real interest (%)")],satirlar,
    L("Kullanıcı girdileri · 12 aylık efektif oranlar","User inputs · 12-month effective rates")+(yollar.length ? L(" · Senaryoların başlangıcı: "," · Scenarios start: ")+ay(son) : ""));
}

function csvKaydet() {
  const hucre = x => {
    const s = String(x ?? "").replace(/[\r\n\t]/g," ").trim();
    return (/^[=+@-]/.test(s) ? "'" + s : s).replaceAll('"','""');
  };
  const metin = cikti.map(r=>r.map(v=>typeof v==="number" ? String(v).replace(".",",") : '"'+hucre(v)+'"').join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff"+metin],{type:"text/csv;charset=utf-8"}));
  a.download = "iktisat-lab-"+({makroPanel:"makro-gorunum",istatPanel:"istatistik-"+(el("istMenu").querySelector('[aria-pressed="true"]')?.dataset.ist || "seri"),bazPanel:"baz-etkisi",yolPanel:"enflasyon-senaryolari",faizPanel:"reel-faiz",payPanel:"grup-yayilimi",ucretPanel:"reel-ucret"})[panel]+".csv";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}

function makroCiz() {
  const ceyrek=GSYH.map(r=>r.donem).sort().at(-1);
  const onceki=c.ayEkle(ceyrek,-1);
  const tutar=(v,d)=>v.find(x=>x.donem===d)?.deger ?? null;
  const fiyat=["tufe","tufe_b","tufe_c","yiufe"].map((id,i)=>{
    const seri=RESMI_SERILER.find(r=>r.id===id).seri;
    const y=c.yillikDegisim(seri);
    return [L(["TÜFE","TÜFE B","TÜFE C","Yİ-ÜFE"],["CPI","CPI B","CPI C","D-PPI"])[i],tutar(c.aylikDegisim(seri),son),tutar(y,son),tutar(y,c.ayEkle(son,-1))];
  });
  const hacim=GSYH.filter(r=>r.donem===ceyrek).map(r=>{
    const eski=tutar(GSYH.filter(x=>x.ad===r.ad),onceki);
    return [L(r.ad,HACIM_EN[r.ad]||r.ad),r.deger,eski,eski===null?null:r.deger-eski];
  });
  const kart=(ad,v,d,od=2)=>`<div>${ad}<strong>${v===null?"—":L("%"+c.sayiBicimle(v,od),c.sayiBicimle(v,od)+"%")}</strong>${ay(d)} · ${L("yıllık","annual")}</div>`;
  el("makroOzet").innerHTML=kart(L("TÜFE","CPI"),fiyat[0][2],son)+kart(L("Yİ-ÜFE","D-PPI"),fiyat[3][2],son)+kart(L("Reel GSYH","Real GDP"),hacim.find(r=>r[0]===L("GSYH","GDP"))[1],ceyrek,1); // GSYH manşeti TÜİK bülteni gibi tek ondalık
  const fb=[L("Endeks","Index"),ay(son)+L(" aylık (%)"," monthly (%)"),ay(son)+L(" yıllık (%)"," annual (%)"),ay(c.ayEkle(son,-1))+L(" yıllık (%)"," annual (%)")];
  const hb=[L("Bileşen","Component"),ay(ceyrek)+" (%)",ay(onceki)+" (%)",L("Fark (puan)","Change (pts)")];
  const bas=rows=>rows.map(r=>r.map(v=>typeof v==="string"?v:v===null?"—":fmt(v)));
  el("makroFiyat").innerHTML=tablo(fb,bas(fiyat));
  el("makroHacim").innerHTML=tablo(hb,bas(hacim));
  const kaynak=L(`Kaynak: TÜİK · ${ay(son)} TÜFE, özel kapsamlı TÜFE ve Yİ-ÜFE endeksleri · ${ay(ceyrek)} GSYH, zincirlenmiş hacim (2009=100).`,`Source: TurkStat · ${ay(son)} CPI, special CPI aggregates and D-PPI indices · ${ay(ceyrek)} GDP, chain-linked volume (2009=100).`);
  el("analizKaynak").textContent=kaynak;
  el("analizCsv").disabled=false;
  cikti=[fb,...fiyat,[],hb,...hacim,[],[kaynak]];
}
function payCiz(veri) {
  const d=el("payAy").value;
  const satirlar=veri.filter(x=>x.donem<=d && x.donem>=c.ayEkle(d,-11));
  const x=satirlar.at(-1);
  el("payOzet").innerHTML=`<h3>${ay(d)} · ${L(`${x.artan} grupta artış`,`${x.artan} groups rising`)} (${yuzde(x.pay)})</h3>
    <div class="pay-iz">${Array.from({length:13},(_,i)=>`<i style="background:${i<x.artan?g.PALET[0]:i<x.artan+x.azalan?g.PALET[1]:"var(--mm-kalin)"}"></i>`).join("")}</div>
    <p>${L(`Mavi · ${x.artan} artan &nbsp; Turuncu · ${x.azalan} azalan &nbsp; Gri · ${x.sabit} sabit`,`Blue · ${x.artan} rising &nbsp; Orange · ${x.azalan} falling &nbsp; Grey · ${x.sabit} unchanged`)}</p>`;
  sonuc("payTablo",[L("Ay","Month"),L("Artan","Rising"),L("Azalan","Falling"),L("Sabit","Unchanged"),L("Artan payı (%)","Share rising (%)")],satirlar.reverse().map(r=>[ay(r.donem),r.artan,r.azalan,r.sabit,r.pay]),
    L("Kaynak: TÜİK, 13 ana harcama grubu · ","Source: TurkStat, 13 main expenditure groups · ")+YERLESIK_TUFE.kaynakKisa+L(". Eşit ağırlıklı hesap.",". Equal-weighted calculation."));
}

function ucretCiz() {
  const ilk=el("ilkAy").value, sonAy=el("sonAy").value;
  const a=oku("ilkUcret",true), b=oku("sonUcret",true);
  const endeks=d=>YERLESIK_TUFE.seri.find(p=>p.donem===d).deger;
  const rows=[];
  let not=L("İki ücret için de sıfırdan büyük bir tutar gir.","Enter an amount above zero for both wages.");
  if (ilk>=sonAy) not=L("Son ay, ilk aydan sonra olmalı.","The end month must come after the start month.");
  else if (a>0 && b>0) {
    const r=c.ucretFarki(a,b,endeks(ilk),endeks(sonAy));
    not=L(`${ay(ilk)} alım gücünü ${ay(sonAy)} döneminde koruyan ücret ${fmt(r.esdeger)} TL. Reel değişim ${yuzde(r.reel)}.`,`The wage that keeps ${ay(ilk)} purchasing power in ${ay(sonAy)} is ${fmt(r.esdeger)} TL. Real change ${yuzde(r.reel)}.`);
    rows.push([ay(ilk)+L(" ücreti (TL)"," wage (TL)"),a],[ay(sonAy)+L(" ücreti (TL)"," wage (TL)"),b],[L("Nominal değişim (%)","Nominal change (%)"),r.nominal],
      [L("TÜFE değişimi (%)","CPI change (%)"),r.fiyat],[L("Reel değişim (%)","Real change (%)"),r.reel],[L("Eşdeğer ücret (TL)","Equivalent wage (TL)"),r.esdeger],[L("Eşdeğer ücretle fark (TL)","Gap to equivalent wage (TL)"),r.fark]);
  }
  el("ucretDurum").textContent=not;
  sonuc("ucretTablo",[L("Gösterge","Indicator"),L("Değer","Value")],rows,L("Kullanıcının ücretleri ve ","User wages and ")+YERLESIK_TUFE.kaynakKisa);
}
export function analizKur(okunan) {
  const istatistik = istatistikKur(okunan,(satirlar,kaynak)=>{
    el("analizKaynak").textContent=kaynak;
    el("analizCsv").disabled=!satirlar.length;
    cikti=[...satirlar,[],[kaynak]];
  });
  const pay=c.grupYayilimi(RESMI_SERILER.filter(r=>r.id.startsWith("hg")).map(r=>r.seri));
  const secenek=seri=>[...seri].reverse().map(x=>`<option value="${x.donem}">${ay(x.donem)}</option>`).join("");
  el("payAy").innerHTML=secenek(pay);
  el("ilkAy").innerHTML=el("sonAy").innerHTML=secenek(YERLESIK_TUFE.seri);
  el("ilkAy").value=c.ayEkle(son,-12);
  const veri = c.bazAyrisimi(YERLESIK_TUFE.seri);
  el("bazAy").innerHTML = [...veri].reverse().map(x=>`<option value="${x.donem}">${ay(x.donem)}</option>`).join("");
  el("yolTarih").textContent = L(`Son gerçekleşme ${ay(son)}. ${ay(aylar[0])} – ${ay(aylar[11])} için aylık TÜFE değişimini yüzde olarak gir. Sonuçlar senin varsayımlarına dayanır.`,`Latest actual ${ay(son)}. Enter monthly CPI changes in percent for ${ay(aylar[0])} – ${ay(aylar[11])}. Results rest on your assumptions.`);
  el("yolGirdi").innerHTML = isim.map((ad,i)=>`<label>${ad} · ${L("aylık (%)","monthly (%)")}<input inputmode="decimal" id="sabit${i}" placeholder="${L("Sabit oran","Constant rate")}"></label>`).join("");
  el("yolAylar").innerHTML = tablo([L("Ay","Month"),...isim],aylar.map((d,j)=>[ay(d),...isim.map((ad,i)=>`<input inputmode="decimal" id="ay${i}_${j}" aria-label="${ad} ${ay(d)} ${L("aylık yüzde","monthly percent")}" placeholder="${L("Varsayılan","Default")}">`)]));
  const ciz = () => {
    if (panel==="makroPanel") makroCiz();
    else if (panel==="istatPanel") istatistik();
    else if (panel==="bazPanel") bazCiz(veri);
    else if (panel==="yolPanel") yolCiz();
    else if (panel==="payPanel") payCiz(pay);
    else if (panel==="ucretPanel") ucretCiz();
    else faizCiz();
  };
  const dugmeler = el("analiz").querySelectorAll("[data-hesap]");
  for (const btn of dugmeler) btn.onclick = () => {
    panel = btn.dataset.hesap;
    for (const b of dugmeler) {
      b.ariaPressed = String(b===btn);
      el(b.dataset.hesap).hidden = b!==btn;
    }
    ciz();
  };
  for(const id of ["bazAy","payAy","ilkAy","sonAy"]) el(id).onchange=ciz;
  // Senaryo yolları faiz görünümüne de aktarılır. Ücretleri saklama.
  const alanlar = [...el("yolPanel").querySelectorAll("input"),...el("faizPanel").querySelectorAll("input")];
  try {
    const kayit=JSON.parse(localStorage.getItem("seri-analiz-v1"));
    if(kayit?.son===son) for(const a of alanlar) a.value=kayit.veri[a.id] || "";
  } catch {}
  yolCiz();
  el("analiz").oninput = e=>{
    if(panel==="istatPanel" || e.target.tagName!=="INPUT") return;
    ciz();
    if (alanlar.includes(e.target)) try {
      localStorage.setItem("seri-analiz-v1",JSON.stringify({son,veri:Object.fromEntries(alanlar.map(a=>[a.id,a.value]))}));
    } catch {}
  };
  el("analizCsv").onclick = csvKaydet;
  ciz();
  return ()=>{ if(panel==="istatPanel") istatistik(); };
}