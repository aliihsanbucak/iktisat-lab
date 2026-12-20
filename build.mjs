// Derleme: src/*.js modüllerini ve stili tek, çevrimdışı çalışan dist/index.html'e gömer.
// (file:// altında ES modülleri yüklenmediği için tek dosya.) Ayrıca resmî serileri
// resmî CSV'den src/veri.js'e yazar — sayılar elle kopyalanmaz.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

import { dogrula, panel, donemAdi, kunye, tarih } from "./bulten.mjs";
const kok = new URL("./", import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), "utf8");

const b = JSON.parse(oku("dogrulama/resmi/bultenler.json"));
// 1) Resmî CSV'lerden, yayımlanan hassasiyetle (kaynak: dogrulama/resmi/KAYNAK.md).
function csvSerisi(dosya, sutun) {
  const [baslik, ...satirlar] = oku(`dogrulama/resmi/${dosya}`).trim().split(/\r?\n/);
  const i = baslik.split(",").indexOf(sutun);
  if (i < 1) throw new Error(`${dosya}: ${sutun} sütunu yok`);
  return satirlar.flatMap((l) => {
    const hucreler = l.split(","), deger = hucreler[i]?.trim();
    if (deger === "") return [];
    if (deger === undefined || !Number.isFinite(Number(deger))) throw new Error(`${dosya}: bozuk değer (${hucreler[0]})`);
    return [{ donem: hucreler[0], deger: Number(deger) }];
  });
}
function resmiSeri(id, ad, birim, dosya, sutun, kaynakKisa, kaynak) {
  const seri = csvSerisi(dosya, sutun);
  if (!seri.length) throw new Error(`${id}: boş seri`);
  const meta=id==="yiufe"?b.yiufe:b.tufe;
  kaynakKisa=kaynakKisa.replace("{ay}",donemAdi(meta.donem));
  kaynak=kaynak.replace("{bulten}",kunye(meta)).replace("{erisim}",tarih(meta.erisim));
  return { id, ad, birim, siklik: "ay", kaynakKisa, kaynak, son: seri.at(-1).donem, seri };
}
const tufe = resmiSeri("tufe", "TÜFE (2025=100)", "Endeks", "tuik_tufe_2025bazli.csv", "endeks",
  "TÜİK, Tüketici Fiyat Endeksi (2025=100), {ay} bülteni",
  "TÜİK Veri Portalı, 'Tüketici fiyat endeksi (TÜFE) ve değişim oranları' tablosu, Tüketici Fiyat Endeksi {bulten} Erişim {erisim}.");
// Tam gösterge adları: resmî xlsx, B11 ve B12 (B10, mevsimlik ürünler hariç A göstergesidir).
const cekirdekAdlari = {
  B: "İşlenmemiş gıda ürünleri, enerji, alkollü içkiler ve tütün ile altın hariç TÜFE",
  C: "Enerji, gıda ve alkolsüz içecekler, alkollü içkiler ile tütün ürünleri ve altın hariç TÜFE",
};
const cekirdek = Object.entries(cekirdekAdlari).map(([kod, ad]) => resmiSeri(
  `tufe_${kod.toLowerCase()}`, `TÜFE ${kod} (2025=100): ${ad}`, "Endeks", "tuik_ozel_kapsamli_2025bazli.csv", `${kod}_endeks`,
  "TÜİK, Özel Kapsamlı TÜFE Göstergeleri (2025=100), {ay} bülteni",
  `TÜİK Veri Portalı, 'Özel Kapsamlı TÜFE Göstergeleri' tablosu (2025=100), ${kod}: ${ad}. Tüketici Fiyat Endeksi, {bulten} Erişim {erisim}.`));
const yiufe = resmiSeri("yiufe", "Yİ-ÜFE (2003=100)", "Endeks", "tuik_yiufe_2003bazli.csv", "yiufe_endeks",
  "TÜİK, Yurt İçi Üretici Fiyat Endeksi (2003=100), {ay} bülteni",
  "TÜİK Veri Portalı, 'Yurt içi üretici fiyat endeksi ve değişim oranı' tablosu (2003=100), Yurt İçi Üretici Fiyat Endeksi, {bulten} Erişim {erisim}.");
// Arındırılmış endekslerden yeniden oran hesaplanmaz. Özellikle eski yıllarda yuvarlama farkı vardır.
const arindirilmis = ["genel", "B", "C"].map((kod) => resmiSeri(
  `ma_${kod.toLowerCase()}`, `Mevsimsellikten arındırılmış TÜFE${kod === "genel" ? "" : ` ${kod}`}, aylık %`, "%",
  "tuik_tufe_mevsim_arindirilmis.csv", `${kod}_aylik`,
  "TÜİK, Mevsim etkisinden arındırılmış TÜFE göstergeleri, {ay} bülteni",
  "TÜİK Veri Portalı, 'Mevsim etkisinden arındırılmış TÜFE göstergeleri' tablosu (2025=100), yayımlanan aylık değişim oranları. Tüketici Fiyat Endeksi, {bulten} Her ay geriye dönük revize edilir. Erişim {erisim}."));
// COICOP 2018 ana harcama grupları (13 grup). Adlar resmî tablonun başlık satırından (tuik_tufe_harcama_gruplari_adlar.csv).
const grupAdlari = oku("dogrulama/resmi/tuik_tufe_harcama_gruplari_adlar.csv").trim().split(/\r?\n/).slice(1)
  .map((l) => /^(\d+),(?:"(.*)"|(.*))$/.exec(l)).map((m) => ({ kod: m[1], ad: (m[2] ?? m[3]).replace(/""/g, '"') }))
  .filter((g) => g.kod !== "0");
if (grupAdlari.length !== 13) throw new Error(`Harcama grubu sayısı 13 değil: ${grupAdlari.length}`);
const gruplar = grupAdlari.map(({ kod, ad }) => resmiSeri(
  `hg${kod}`, `TÜFE ${kod} ${ad} (2025=100)`, "Endeks", "tuik_tufe_harcama_gruplari_2025bazli.csv", `g${kod}`,
  "TÜİK, Tüketici Fiyat Endeksi, ana harcama grupları (COICOP 2018, 2025=100), {ay} bülteni",
  `TÜİK Veri Portalı, 'Harcama gruplarına göre endeks sonuçları' tablosu, Düzey 2, ${kod} ${ad} (COICOP 2018, 2025=100). Tüketici Fiyat Endeksi, {bulten} Erişim {erisim}.`));
const gsyh = oku("dogrulama/resmi/tuik_gsyh_harcama_zincirlenmis.csv").trim().split(/\r?\n/).slice(1).map(l=>{
  const [ad,donem,,,y]=l.split(",");
  if (!ad || !/^\d{4}-Q[1-4]$/.test(donem) || !y || !Number.isFinite(Number(y))) throw new Error("Geçersiz GSYH satırı");
  return {ad,donem,deger:Number(y)};
});
const veriler = [tufe, ...cekirdek, yiufe, ...arindirilmis, ...gruplar];
// İngilizce sürüm için aynı seriler: adlar TÜİK'in iki dilli tablolarından (özel kapsamlı ve arındırılmış
// TÜFE xlsx'lerinin "Coverage" sütunu, harcama grubu kesit CSV'sinin İngilizce adı). Tırnak içindeki tablo
// başlıkları portaldaki Türkçe adıyla bırakılır; sayılar değişmez.
const CEKIRDEK_EN = { B: "CPI excluding unprocessed food, energy, alcoholic beverages, tobacco and gold",
  C: "CPI excluding energy, food and non-alcoholic beverages, alcoholic beverages, tobacco and gold" };
const grupEn = Object.fromEntries(oku("dogrulama/resmi/tuik_tufe_ana_gruplar_kesit_Kasim2026.csv").trim().split(/\r?\n/).slice(1).map(l=>{
  const m=/^(\d+),(?:"([^"]*)"|([^,]*)),/.exec(l); return [m[1], (m[2]??m[3])];
}).map(([kod,tam])=>{
  const tr=grupAdlari.find(g=>g.kod===kod)?.ad;
  return [kod, tr && tam.startsWith(tr) ? tam.slice(tr.length).trim() : tam];
}));
if (grupAdlari.some(g=>!grupEn[g.kod] || /[çğıöşüÇĞİÖŞÜ]/.test(grupEn[g.kod]))) throw new Error("Harcama grubu İngilizce adı ayrıştırılamadı");
const AY_TR = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
const AY_EN = ["January","February","March","April","May","June","July","August","September","October","November","December"];
function enMetin(m) {
  return m.split(/('[^']*')/).map((p,i)=>i%2 ? p : p
    .replace(/TÜİK Veri Portalı, $/,"TurkStat Data Portal, table ").replace(/^ tablosu/,"")
    .replace(/TÜİK/g,"TurkStat").replace(/Tüketici Fiyat Endeksi/g,"Consumer Price Index").replace(/Yurt İçi Üretici Fiyat Endeksi/g,"Domestic Producer Price Index")
    .replace(/Özel Kapsamlı TÜFE Göstergeleri/g,"CPI indicators with specified coverages").replace(/Mevsim etkisinden arındırılmış TÜFE göstergeleri/g,"Seasonally adjusted CPI indicators")
    .replace(/ana harcama grupları/g,"main expenditure groups").replace(/yayımlanan aylık değişim oranları/g,"published monthly rates of change")
    .replace(/Düzey 2/g,"Level 2").replace(/ bülteni \(sayı (\d+), /g," release (no. $1, ").replace(/ bülteni/g," release")
    .replace(/Her ay geriye dönük revize edilir\./g,"Revised back in time every month.").replace(/Erişim /g,"Accessed ")
    .replace(new RegExp(AY_TR.join("|"),"g"),a=>AY_EN[AY_TR.indexOf(a)])
    .replace(/(B|C): [^.]*hariç TÜFE/g,(_,k)=>k+": "+CEKIRDEK_EN[k])
    .replace(/(\d\d) ([^(]+?) \(COICOP/g,(_,k)=>k+" "+grupEn[k]+" (COICOP")
  ).join("");
}
function enAd(s) {
  if (s.id==="tufe") return "CPI (2025=100)";
  if (s.id==="yiufe") return "D-PPI (2003=100)";
  if (s.id.startsWith("tufe_")) { const k=s.id.slice(5).toUpperCase(); return `CPI ${k} (2025=100): ${CEKIRDEK_EN[k]}`; }
  if (s.id.startsWith("ma_")) { const k=s.id.slice(3); return `Seasonally adjusted CPI${k==="genel"?"":" "+k.toUpperCase()}, monthly %`; }
  if (s.id.startsWith("hg")) return `CPI ${s.id.slice(2)} ${grupEn[s.id.slice(2)]} (2025=100)`;
  throw new Error("İngilizce ad yok: "+s.id);
}
const verilerEn = veriler.map(s=>({...s, ad:enAd(s), birim:s.birim==="Endeks"?"Index":s.birim, kaynakKisa:enMetin(s.kaynakKisa), kaynak:enMetin(s.kaynak)}));
for (const s of verilerEn) if (/[çğıöşüÇĞİÖŞÜ]/.test((s.ad+s.kaynakKisa+s.kaynak).replace(/'[^']*'/g,""))) throw new Error("İngilizce kaynakta Türkçe kaldı: "+s.id+" · "+s.kaynak);
dogrula(b,veriler,gsyh,oku("dogrulama/resmi/KAYNAK.md"));
const veriMetni = (liste) => `// OTOMATİK ÜRETİLDİ (build.mjs) — elle değiştirme. Kaynak: dogrulama/resmi/KAYNAK.md\nexport const BULTEN = ${JSON.stringify(b)};\nexport const RESMI_SERILER = ${JSON.stringify(liste)};\nexport const YERLESIK_TUFE = RESMI_SERILER[0];\nexport const GSYH = ${JSON.stringify(gsyh)};\n`;
writeFileSync(new URL("src/veri.js", kok), veriMetni(veriler));
// 2) Modülleri birleştir: her modül bir IIFE içinde, dışa aktardıkları nesne olarak
const moduller = ["dil","cekirdek","veri","ortak","grafik","karsilastir","istatistik","analiz","excel","rapor","ekonometri","model","yayin","lab","depo","alan","sozluk","arayuz","takvim"];
const DEGISKEN = Object.fromEntries(moduller.map(k=>["./"+k+".js","__"+k]));
function sar(dosya, ad, en = false) {
  let kod = en && dosya === "veri.js" ? veriMetni(verilerEn) : oku(`src/${dosya}`);
  const disa = [];
  kod = kod.replace(/^import \* as (\w+) from "([^"]+)";$/gm, (_, v, yol) => `const ${v} = ${DEGISKEN[yol]};`);
  kod = kod.replace(/^import \{([^}]+)\} from "([^"]+)";$/gm, (_, adlar, yol) => `const {${adlar.replace(/\b(\w+) as (\w+)\b/g,"$1: $2")}} = ${DEGISKEN[yol]};`);
  if (/^import /m.test(kod)) throw new Error(`${dosya}: çözülemeyen import`);
  kod = kod.replace(/^export (function|const|let|class) (\w+)/gm, (_, tur, n) => { disa.push(n); return `${tur} ${n}`; });
  if (/^export /m.test(kod)) throw new Error(`${dosya}: desteklenmeyen export`);
  return ad ? `const ${ad} = (() => {\n${kod}\nreturn { ${disa.join(", ")} };\n})();` : `(() => {\n${kod}\n})();`;
}
const betikYap = (en) => ['"use strict";',...moduller.map(k=>sar(k+".js","__"+k,en))].join("\n\n");
const betik = betikYap(false), betikEn = betikYap(true);
if (/<\/script/i.test(betik + betikEn)) throw new Error("Betikte </script geçiyor; gömülemez");

// HTML iskeleti: Türkçe kaynak + İngilizce için src/en.json sözlüğü (görünen metin ve erişilebilirlik öznitelikleri).
const iskelet = (en) => oku("src/index.html").replace("<!--LAB-->",()=>oku("src/lab.html")).replace("<!--BULTENLER-->",()=>panel(b,JSON.parse(oku("dogrulama/resmi/takvim.json")),en)).replace("<!--LOGO-->", () => oku("src/iktisat-lab.svg"));
const varlik = (s) => s.replace(/&nbsp;/g,"\u00a0").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n));
const sade = (s) => varlik(s).replace(/\s+/g," ").trim();
const kacir = (s) => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
function ingilizce(html) {
  const sozluk = JSON.parse(oku("src/en.json")), eksik = new Set();
  const cevir = (ham, oz) => {
    const k = sade(ham);
    if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(k)) return null;
    if (k in sozluk) return sozluk[k];
    if (/[çğıöşüÇĞİÖŞÜ]/.test(k)) eksik.add(k);
    return null;
  };
  let h = html.replace('<html lang="tr">','<html lang="en">');
  // Birim alanının varsayılanı ve öneri listesi (value öznitelikleri sözlükle çevrilmez).
  for (const [tr, en] of [["Endeks","Index"],["Milyon TL","TL million"],["ABD doları","US dollars"],["Kişi","Persons"]]) h = h.replaceAll(`value="${tr}"`, `value="${en}"`);
  // betik ve stil bloklarına dokunma
  h = h.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>)/).map((p,i)=>i%2 ? p : p
    .replace(/>([^<]+)</g,(m,ic)=>{ const c=cevir(ic); if(c===null) return m; const [, on, , son] = /^(\s*)([\s\S]*?)(\s*)$/.exec(ic); return ">"+on+kacir(c)+son+"<"; })
    .replace(/\b(title|aria-label|placeholder|alt|content)="([^"]*)"/g,(m,a,v)=>{ const c=cevir(v); return c===null ? m : `${a}="${kacir(c).replace(/"/g,"&quot;")}"`; })
  ).join("");
  if (eksik.size) throw new Error("en.json'da karşılığı olmayan metin:\n" + [...eksik].join("\n"));
  return h;
}
// OFL 1.1 şart 2: gömülü yazı tiplerinin telif satırı ve lisans metni her kopyada bulunmalı.
const fontLisans = () => "/*\n" + ["OFL-LibreFranklin.txt","OFL-SourceSerif4.txt"].map(f => oku("src/fonts/" + f).replaceAll("*/", "* /")).join("\n\n") + "\n*/\n";
const stil = () => fontLisans() + (oku("src/stil.css")+"\n"+oku("src/lab.css")).replace(/url\("fonts\/([^"]+)"\)/g, (_, f) => `url("data:font/woff2;base64,${readFileSync(new URL("src/fonts/" + f, kok)).toString("base64")}")`);
// Dil düğmesi öbür dildeki dosyayı açar (aynı klasörde).
const sayfa = (en, hedef) => (en ? ingilizce(iskelet(true)) : iskelet(false)).replace('id="btnDil" hidden', `id="btnDil" data-hedef="${hedef}"`).replace("/*STIL*/", stil).replace("/*BETIK*/", () => en ? betikEn : betik);
mkdirSync(new URL("dist/", kok), { recursive: true });
const html = sayfa(false, "en.html"), htmlEn = sayfa(true, "index.html");
writeFileSync(new URL("dist/index.html", kok), html);
writeFileSync(new URL("dist/en.html", kok), htmlEn);
writeFileSync(new URL("deneme/Iktisat-Lab.html", kok), sayfa(false, "Iktisat-Lab-EN.html"));
writeFileSync(new URL("deneme/Iktisat-Lab-EN.html", kok), sayfa(true, "Iktisat-Lab.html"));
writeFileSync(new URL("deneme/Seri-Atolyesi.html", kok), sayfa(false, "Iktisat-Lab-EN.html"));
console.log(`dist/index.html (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB) ve dist/en.html (${(Buffer.byteLength(htmlEn) / 1024).toFixed(0)} KB) yazıldı, tek dosya ve çevrimdışı.`);
for (const s of veriler) console.log(`${s.id}: ${s.seri[0].donem}–${s.son}, ${s.seri.length} ay`);
