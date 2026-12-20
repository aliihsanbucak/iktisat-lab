// Seri Atölyesi — arayüz. Hesapların tamamı cekirdek.js'de; burada yalnız bağlantı ve gösterim.
import { t as L, en, dil } from "./dil.js";
import { yayinKur } from "./yayin.js";
import { labKur } from "./lab.js";
import { dosyaKur } from "./excel.js";
import { raporKur } from "./rapor.js";
import { analizKur } from "./analiz.js";
import { alanKur } from "./alan.js";
import { sozlukKur } from "./sozluk.js";
import * as c from "./cekirdek.js";
import * as g from "./grafik.js";
import { YERLESIK_TUFE, RESMI_SERILER, GSYH } from "./veri.js";

const $ = (id) => document.getElementById(id);
const durum = { okunan: null, grafik: [], kaynakOrnek: false, sonCizim: null, otoKaynak: "" };
const MAKS_SERI = 4;
let istYenile;

// ---------------------------------------------------------------- 1. veri

function girdiDegisti() {
  durum.okunan = null;
  $("btnTabloLab").hidden = $("btnVeriIstatistik").hidden = true;
  istYenile?.();
  $("adimIslem").hidden = true;
  $("okumaOzet").textContent = "";
  $("resmiNot").hidden = true;
  $("islemMesaj").textContent = "";
}
function oku() {
  girdiDegisti();
  $("resmiNot").hidden = true;
  const metin = $("girdi").value;
  const ozet = $("okumaOzet");
  if (!metin.trim()) { ozet.innerHTML = `<p class="mesaj hata">${L("Önce bir tablo yapıştır ya da dosya seç.","Paste a table or choose a file first.")}</p>`; return; }
  let sonuc;
  try { sonuc = c.tabloOku(metin, $("ondalik").value); }
  catch (e) { ozet.innerHTML = `<p class="mesaj hata">${kac(e.message)}</p>`; $("adimIslem").hidden = true; return; }
  const seriler = sonuc.seriler.filter((s) => s.seri.some((p) => p.deger !== null));
  if (!seriler.length) {
    ozet.innerHTML = `<p class="mesaj hata">${L("Okunabilir seri bulunamadı. İlk sütunda dönem (ör. 2024-01, 2024-Q1), diğer sütunlarda sayı olmalı.","No readable series found. The first column must hold periods (e.g. 2024-01, 2024-Q1), the others numbers.")}</p>` + uyariHtml(sonuc.uyarilar);
    $("adimIslem").hidden = true;
    return;
  }
  gorunumSec(false);
  durum.okunan = { ...sonuc, seriler };
  $("btnTabloLab").hidden = $("btnVeriIstatistik").hidden = false;
  const donemler = seriler.flatMap((s) => s.seri.filter((p) => p.deger !== null).map((p) => p.donem)).sort();
  const ayiriciAd = { "\t": L("sekme","tab"), ";": L("noktalı virgül","semicolon"), ",": L("virgül","comma") }[sonuc.ayirici];
  ozet.innerHTML =
    `<p class="bilgi">${okumaCumlesi(seriler, donemler)} <span class="ipucu">${L(`Sütunları ${ayiriciAd} ile ayırdım.`,`Columns split by ${ayiriciAd}.`)}</span></p>` +
    onizlemeHtml(seriler) +
    `<p class="bilgi">${L("İlk ve son satırlar tablonla aynı mı? Değilse ondalık ayırıcıyı değiştir, yeniden okurum.","Do the first and last rows match your table? If not, change the decimal separator and I will read it again.")}</p>` +
    uyariHtml(sonuc.uyarilar) + kaliteHtml(seriler);
  const sec = $("seriSec");
  sec.innerHTML = seriler.map((s, i) => `<option value="${i}">${kac(s.ad)}</option>`).join("");
  $("adimIslem").hidden = false;
  parametreleriKur();
}

// Okunan veriyi bir insanın anlatacağı gibi özetler
function okumaCumlesi(seriler, donemler) {
  const ilk = g.donemEtiketi(donemler[0], true), son = g.donemEtiketi(donemler[donemler.length - 1], true);
  const ay = g.ayFarki(donemler[0], donemler[donemler.length - 1]) + 1;
  const donemAd = ceyreklik(seriler[0]) ? L("çeyrek","quarters") : L("ay","months");
  if (seriler.length === 1) {
    const dolu = seriler[0].seri.filter((p) => p.deger !== null);
    const sonP = dolu[dolu.length - 1];
    return L(`<b>${ilk} – ${son}</b> arası ${ay} ${donemAd} okudum. Son değer ${g.donemEtiketi(sonP.donem, true)}: <b>${c.sayiBicimle(sonP.deger, 2)}</b>.`,`Read ${ay} ${donemAd}, <b>${ilk} – ${son}</b>. Latest value ${g.donemEtiketi(sonP.donem, true)}: <b>${c.sayiBicimle(sonP.deger, 2)}</b>.`);
  }
  return L(`<b>${seriler.length} seri</b> okudum, <b>${ilk} – ${son}</b> arası (${ay} ${donemAd}).`,`Read <b>${seriler.length} series</b>, <b>${ilk} – ${son}</b> (${ay} ${donemAd}).`);
}
function onizlemeHtml(seriler) {
  const tumD = [...new Set(seriler.flatMap((s) => s.seri.map((p) => p.donem)))].sort();
  const harita = seriler.map((s) => new Map(s.seri.map((p) => [p.donem, p.deger])));
  const satir = (d) => `<tr><td>${d}</td>${harita.map((h) => `<td>${hamBicim(h.get(d))}</td>`).join("")}</tr>`;
  const goster = tumD.length <= 6 ? tumD.map(satir).join("") :
    tumD.slice(0, 3).map(satir).join("") + `<tr class="atla"><td colspan="${seriler.length + 1}">… ${tumD.length - 6} ${L("satır daha","more rows")} …</td></tr>` + tumD.slice(-3).map(satir).join("");
  return `<table><thead><tr><th>${L("Dönem","Period")}</th>${seriler.map((s) => `<th>${kac(kisalt(s.ad, 18))}</th>`).join("")}</tr></thead><tbody>${goster}</tbody></table>`;
}

function hamBicim(v) {
  if (v === null || v === undefined) return "—";
  const ondalik = Math.min(6, (String(v).split(".")[1] || "").length);
  return c.sayiBicimle(v, ondalik);
}

function uyariHtml(uyarilar) {
  if (!uyarilar || !uyarilar.length) return "";
  const ilk = uyarilar.slice(0, 6).map((u) => `<li>${kac(u)}</li>`).join("");
  const kalan = uyarilar.length > 6 ? `<li>… ${L(`ve ${uyarilar.length - 6} uyarı daha`,`and ${uyarilar.length - 6} more warnings`)}</li>` : "";
  return `<div class="uyari"><b>${L("Şunlara bir bak:","Please check:")}</b><ul>${ilk}${kalan}</ul></div>`;
}

// Ana harcama grupları: lejantta grup adı (TÜFE kodu ve baz künyede); uzun adlar grafikte kısaltılır, tam ad künyede kalır.
const GRUP_KISA = Object.fromEntries(RESMI_SERILER.filter((r) => r.id.startsWith("hg")).map((r) => [r.id,
  ({ hg02: L("Alkollü içecekler ve tütün","Alcohol and tobacco"), hg04: L("Konut, su, elektrik, gaz","Housing, water, electricity, gas"), hg05: L("Mobilya ve ev ekipmanı","Furnishings and household equipment"), hg09: L("Eğlence ve kültür","Recreation and culture"), hg11: L("Lokanta ve konaklama","Restaurants and accommodation"), hg13: L("Kişisel bakım ve çeşitli","Personal care and miscellaneous") })[r.id] || r.ad.replace(/^TÜFE \d+ /, "").replace(/ \(2025=100\)$/, "")]));

const fiyatAyi = new Date(YERLESIK_TUFE.son+"-01").toLocaleDateString(dil,{month:"long",year:"numeric",timeZone:"UTC"});
const RESMI_PAKETLER = {
  tufe: { ids: ["tufe"] },
  cekirdek: {
    ids: ["tufe", "tufe_b", "tufe_c"],
    kaynakKisa: L("TÜİK, Tüketici Fiyat Endeksi ve Özel Kapsamlı TÜFE Göstergeleri (2025=100), ","TurkStat, Consumer Price Index and CPI indicators with specified coverages (2025=100), ") + fiyatAyi + L(" bülteni"," release"),
  },
  yiufe: { ids: ["yiufe"] },
  tufe_yiufe: {
    ids: ["tufe", "yiufe"],
    kaynakKisa: L("TÜİK, TÜFE (2025=100) ve Yİ-ÜFE (2003=100), ","TurkStat, CPI (2025=100) and D-PPI (2003=100), ") + fiyatAyi + L(" bültenleri"," releases"),
    not: L("Yİ-ÜFE Ocak 2010'da başlar. Önceki aylarda hücreler boştur. TÜFE 2025=100, Yİ-ÜFE 2003=100 bazındadır. Bu serilerin değişim oranlarını karşılaştır. Endeks düzeyleri farklı bazlara aittir.","D-PPI starts in January 2010; earlier cells are blank. CPI is 2025=100 and D-PPI 2003=100. Compare the rates of change of these series; the index levels use different bases."),
  },
  gruplar: {
    ids: ["tufe", ...RESMI_SERILER.filter((r) => r.id.startsWith("hg")).map((r) => r.id)],
    kaynakKisa: L("TÜİK, Tüketici Fiyat Endeksi, ana harcama grupları (COICOP 2018, 2025=100), ","TurkStat, Consumer Price Index, main expenditure groups (COICOP 2018, 2025=100), ") + fiyatAyi + L(" bülteni"," release"),
    not: L("Genel TÜFE ve 13 ana harcama grubu tabloya geldi. \"Ne hesaplayalım?\" bölümündeki Seri kutusundan grubu seç. Grafiğe en fazla dört seri girer.","Headline CPI and the 13 main expenditure groups are in the table. Pick a group in the Series box under \"What shall we calculate?\". A chart holds up to four series."),
  },
  ma: {
    ids: ["ma_genel", "ma_b", "ma_c"],
    not: L('Bu seriler zaten yüzde. "Seriyi olduğu gibi göster" ile çiz. Oranlar TÜİK tarafından yayımlanır, araç mevsimsellikten arındırma hesaplamaz. TÜİK her ay geçmiş değerleri revize eder. Gömülü sürüm ' + fiyatAyi + ' TÜFE bültenidir.', 'These series are already in percent; plot them with "Show series as is". The rates are published by TurkStat; the tool does not seasonally adjust. TurkStat revises past values every month. The embedded vintage is the ' + fiyatAyi + ' CPI release.'),
  },
};

function kaynakOtomatikMi() {
  const v = $("kaynak").value.trim();
  return !v || v === "Kaynak:" || v === durum.otoKaynak;
}
function kaynakYaz(metin) { $("kaynak").value = metin; durum.otoKaynak = metin; }

function resmiSeriYukle(id = $("resmiSeri").value) {
  const paket = RESMI_PAKETLER[id];
  if (!paket) return;
  const seriler = paket.ids.map((sid) => RESMI_SERILER.find((s) => s.id === sid));
  const donemler = [...new Set(seriler.flatMap((s) => s.seri.map((p) => p.donem)))].sort();
  const haritalar = seriler.map((s) => new Map(s.seri.map((p) => [p.donem, p.deger])));
  const satirlar = [[L("Dönem","Period"), ...seriler.map((s) => s.ad)].join("\t"),
    ...donemler.map((d) => [d, ...haritalar.map((h) => h.has(d) ? String(h.get(d)).replace(".", ",") : "")].join("\t"))];
  $("resmiSeri").value = id;
  $("girdi").value = satirlar.join("\n");
  $("ondalik").value = "otomatik";
  durum.kaynakOrnek = true;
  // Kaynak satırını yalnız boşsa ya da araç doldurmuşsa (kullanıcı değiştirmemişse) güncelle;
  // böylece önceki paketin kaynağı yeni grafikte kalmaz, kullanıcının yazdığı kaynak da ezilmez.
  // Grafikte başka seriler duruyorsa onların kaynağı düşmesin: yeni kaynak eskisine eklenir.
  if (kaynakOtomatikMi()) {
    const yeniKaynak = paket.kaynakKisa || [...new Set(seriler.map((s) => s.kaynakKisa))].join("; ");
    const eski = durum.grafik.length ? $("kaynak").value.replace(/^\s*Kaynak:\s*/i, "").trim() : "";
    kaynakYaz(`Kaynak: ${eski && !eski.includes(yeniKaynak) ? `${eski}; ${yeniKaynak}` : (eski || yeniKaynak)}`);
  }
  $("birim").value = seriler[0].birim;
  if (id === "ma") $("islem").value = "ham";
  oku();
  $("resmiNot").textContent = paket.not || "";
  $("resmiNot").hidden = !paket.not;
}

function ornekYukle() { resmiSeriYukle("tufe"); }

// ---------------------------------------------------------------- 2. dönüştür

const ISLEMLER = {
  ham: { aciklama: L("Seriyi dönüştürmeden çizer.","Plots the series without transforming it."), formul: "", birim: (b) => b, ek: "" },
  yillik: { aciklama: L("Her ayı geçen yılın aynı ayıyla karşılaştırır. Manşet enflasyon budur.","Compares each month with the same month a year earlier. This is headline inflation."), formul: L("Yıllık % = (Iₜ / Iₜ₋₁₂ − 1) × 100","Annual % = (Iₜ / Iₜ₋₁₂ − 1) × 100"), birim: () => "%", ek: L("yıllık %","annual %"), alt: L("Yıllık % değişim (önceki yılın aynı ayına göre)","Annual % change (vs same month a year earlier)") },
  aylik: { aciklama: L("Her ayı bir önceki ayla karşılaştırır. Mevsim etkisini de içerir.","Compares each month with the previous month. Includes seasonal effects."), formul: L("Aylık % = (Iₜ / Iₜ₋₁ − 1) × 100","Monthly % = (Iₜ / Iₜ₋₁ − 1) × 100"), birim: () => "%", ek: L("aylık %","monthly %"), alt: L("Aylık % değişim (önceki aya göre)","Monthly % change (vs previous month)") },
  aralik: { aciklama: L("Yılbaşından bu yana değişim: her ayı geçen yılın Aralık ayıyla karşılaştırır.","Change since the start of the year: compares each month with the previous December."), formul: L("(Iₜ / önceki yılın Aralık değeri − 1) × 100","(Iₜ / previous December value − 1) × 100"), birim: () => "%", ek: L("Aralık'a göre %","% vs December"), alt: L("Önceki yılın Aralık ayına göre % değişim","% change vs previous December") },
  ort12: { aciklama: L("Son 12 ayın ortalamasını önceki 12 ayınkiyle karşılaştırır. Aylık iniş çıkışları yumuşatır.","Compares the average of the last 12 months with the previous 12. Smooths monthly swings."), formul: L("(son 12 ay ortalaması / önceki 12 ay ortalaması − 1) × 100 · 24 ayın tamamı gerekir","(average of last 12 months / average of previous 12 − 1) × 100 · needs all 24 months"), birim: () => "%", ek: L("12 ay ort. %","12-month avg. %"), alt: L("On iki aylık ortalamalara göre % değişim","% change vs 12-month averages") },
  birikimli: { aciklama: L("Seçtiğin aydan bu yana toplam değişim. Bir yılın tamamı için bir önceki yılın Aralık ayını seç.","Total change since the month you choose. For a full year, choose the previous December."), formul: L("Birikimli % = (Iₜ / I_başlangıç − 1) × 100","Cumulative % = (Iₜ / I_start − 1) × 100"), birim: () => "%", ek: L("birikimli %","cumulative %") },
  reel: { aciklama: L("Tutarı seçtiğin dönemin fiyatlarına çevirir. O para bugün ne eder, onu gösterir.","Converts the amount to the prices of the period you choose. Shows what that money is worth."), formul: L("Reel = Nominal × P_baz / Pₜ (P: fiyat endeksi)","Real = Nominal × P_base / Pₜ (P: price index)"), birim: (b) => b, ek: L("reel","real") },
  baz: { aciklama: L("Seçtiğin dönemi 100 yapar. Düzey değişir, oranlar değişmez.","Sets the period you choose to 100. The level changes, rates do not."), formul: L("Yeni endeks = Iₜ / B × 100 · B: seçilen ayın değeri ya da yılın 12 aylık ortalaması","New index = Iₜ / B × 100 · B: value of the chosen month or the year's 12-month average"), birim: () => L("Endeks","Index"), ek: "" },
  ho: { aciklama: L("Son birkaç ayın ortalamasını alır. Kısa dalgaları düzler ama dönüşleri biraz geç gösterir.","Averages the last few months. Smooths short swings but shows turning points a little late."), formul: L("Hareketli ortalama = son k ayın ortalaması (k ayın tamamı gerekir)","Moving average = average of the last k months (needs all k months)"), birim: (b) => b, ek: "" },
  zincir: { aciklama: L("Eski ve yeni bazlı iki seriyi tek bir seride birleştirir.","Joins an old-base and a new-base series into one series."), formul: L("k = Yeni(R) / Eski(R) · yeni serinin olduğu yerde yeni değer, öncesinde Eski × k","k = New(R) / Old(R) · new values where the new series exists, Old × k before"), birim: () => L("Endeks","Index"), ek: L("bağlanmış","spliced") },
};

const CEYREK_ISLEMLER = {
  yillik: { ad: L("Yıllık % (önceki yılın aynı çeyreğine göre)","Annual % (vs same quarter a year earlier)"), aciklama: L("Her çeyreği geçen yılın aynı çeyreğiyle karşılaştırır. En az 5 çeyrek gerekir.","Compares each quarter with the same quarter a year earlier. Needs at least 5 quarters."), formul: L("Yıllık % = (Iₜ / Iₜ₋₄ − 1) × 100","Annual % = (Iₜ / Iₜ₋₄ − 1) × 100"), alt: L("Yıllık % değişim (önceki yılın aynı çeyreğine göre)","Annual % change (vs same quarter a year earlier)") },
  aylik: { ad: L("Çeyreklik % (önceki çeyreğe göre)","Quarterly % (vs previous quarter)"), aciklama: L("Her çeyreği bir önceki çeyrekle karşılaştırır. Mevsim etkisini de içerir.","Compares each quarter with the previous quarter. Includes seasonal effects."), formul: L("Çeyreklik % = (Iₜ / Iₜ₋₁ − 1) × 100","Quarterly % = (Iₜ / Iₜ₋₁ − 1) × 100"), ek: L("çeyreklik %","quarterly %"), alt: L("Çeyreklik % değişim (önceki çeyreğe göre)","Quarterly % change (vs previous quarter)") },
  aralik: { ad: L("Önceki yılın 4. çeyreğine göre %","% vs previous Q4"), aciklama: L("Her çeyreği geçen yılın 4. çeyreğiyle karşılaştırır.","Compares each quarter with Q4 of the previous year."), formul: L("(Iₜ / önceki yılın 4. çeyrek değeri − 1) × 100","(Iₜ / previous Q4 value − 1) × 100"), ek: L("4. çeyreğe göre %","% vs Q4"), alt: L("Önceki yılın 4. çeyreğine göre % değişim","% change vs previous Q4") },
  ort12: { ad: L("Son 4 çeyreğin ortalamasının önceki 4 çeyreğe göre %","% change of the last 4 quarters' average vs the previous 4"), aciklama: L("Son 4 çeyreğin ortalamasını önceki 4 çeyreğin ortalamasıyla karşılaştırır. 8 çeyreğin tamamı gerekir.","Compares the average of the last 4 quarters with the previous 4. Needs all 8 quarters."), formul: L("(son 4 çeyrek ortalaması / önceki 4 çeyrek ortalaması − 1) × 100","(average of last 4 quarters / average of previous 4 − 1) × 100"), ek: L("4 çeyrek ort. %","4-quarter avg. %"), alt: L("Son 4 çeyreğin ortalamasının önceki 4 çeyreğe göre %","% change of the last 4 quarters' average vs the previous 4") },
  birikimli: { aciklama: L("Seçtiğin çeyrekten bu yana toplam değişim. Bir yılın tamamı için önceki yılın 4. çeyreğini seç.","Total change since the quarter you choose. For a full year, choose the previous Q4.") },
  baz: { formul: L("Yeni endeks = Iₜ / B × 100 · B seçilen çeyreğin değeri ya da yılın 4 çeyrek ortalaması","New index = Iₜ / B × 100 · B is the chosen quarter's value or the year's 4-quarter average") },
  ho: { aciklama: L("Son k çeyreğin ortalamasını alır. Kısa dalgaları düzler ama dönüşleri biraz geç gösterir.","Averages the last k quarters. Smooths short swings but shows turning points a little late."), formul: L("Hareketli ortalama = son k çeyreğin ortalaması (k çeyreğin tamamı gerekir)","Moving average = average of the last k quarters (needs all k quarters)") },
};
const AYLIK_ADLAR = Object.fromEntries(Array.from($("islem").options, (o) => [o.value, o.textContent]));
function ceyreklik(s) { return s && (s.siklik || c.seriSikligi(s.seri)) === "ceyrek"; }
function islemTanimi(islem, s) { return { ...ISLEMLER[islem], ...(ceyreklik(s) ? CEYREK_ISLEMLER[islem] : {}) }; }
function islemAdlariniKur(s) {
  for (const o of $("islem").options) o.textContent = islemTanimi(o.value, s).ad || AYLIK_ADLAR[o.value];
  document.querySelectorAll("[data-hizli]").forEach((b) => {
    const ad = b.dataset.hizli;
    b.textContent = ad === "aylik" ? (ceyreklik(s) ? L("Çeyreklik %","Quarterly %") : L("Aylık %","Monthly %")) : ad === "ort12" ? (ceyreklik(s) ? L("4 çeyrek ort. %","4-quarter avg. %") : L("12 ay ort. %","12-month avg. %")) : ad === "aralik" ? L("Yılbaşından beri %","Year-to-date %") : L("Yıllık %","Annual %");
  });
}

function seciliSeri() {
  return durum.okunan?.seriler[Number($("seriSec").value)];
}

function donemSecenekleri(seri, secili) {
  return seri.seri.filter((p) => p.deger !== null).map((p) => `<option value="${p.donem}"${p.donem === secili ? " selected" : ""}>${g.donemEtiketi(p.donem, true)}</option>`).join("");
}

function tamYillar(seri) {
  const sayac = new Map();
  for (const p of seri.seri) if (p.deger !== null) { const y = p.donem.slice(0, 4); sayac.set(y, (sayac.get(y) || 0) + 1); }
  return [...sayac].filter(([, n]) => n === (ceyreklik(seri) ? 4 : 12)).map(([y]) => y);
}

function parametreleriKur() {
  const islem = $("islem").value, s = seciliSeri(), kutu = $("parametreler");
  islemAdlariniKur(s);
  $("aciklama").textContent = islemTanimi(islem, s).aciklama;
  $("formul").textContent = islemTanimi(islem, s).formul;
  if (!s) { kutu.innerHTML = ""; return; }
  const donemAd = ceyreklik(s) ? L("çeyrek","quarter") : L("ay","month"), yilAdet = ceyreklik(s) ? 4 : 12;
  const dolu = s.seri.filter((p) => p.deger !== null);
  const digerSeriler = durum.okunan.seriler.map((x, i) => `<option value="s${i}">${kac(x.ad)}</option>`).join("");
  if (islem === "birikimli") {
    kutu.innerHTML = `<div class="alan"><label for="pBas">${L("Başlangıç dönemi","Start period")}</label><select id="pBas">${donemSecenekleri(s, dolu[0]?.donem)}</select></div>`;
  } else if (islem === "baz") {
    const yillar = tamYillar(s);
    kutu.innerHTML = `<div class="param-satir"><div class="alan"><label for="pBazTur">${L("Baz","Base")}</label><select id="pBazTur"><option value="yil">${L("Bir yılın ortalaması","Average of a year")}</option><option value="ay">${L(`Tek bir ${donemAd}`,`A single ${donemAd}`)}</option></select></div>
      <div class="alan"><label for="pBazDeger">${L("Dönem","Period")}</label><select id="pBazDeger"></select></div></div>`;
    const doldur = () => {
      $("pBazDeger").innerHTML = $("pBazTur").value === "yil"
        ? (yillar.length ? yillar.map((y) => `<option value="${y}"${y === yillar[yillar.length - 1] ? " selected" : ""}>${y} = 100</option>`).join("") : `<option value="">${L(`${ceyreklik(s) ? "4 çeyreği" : "12 ayı"} tam yıl yok`,`No year with all ${ceyreklik(s) ? "4 quarters" : "12 months"}`)}</option>`)
        : donemSecenekleri(s, dolu[dolu.length - 1]?.donem);
    };
    $("pBazTur").addEventListener("change", doldur); doldur();
  } else if (islem === "reel") {
    kutu.innerHTML = `<div class="alan"><label for="pFiyat">${L("Fiyat endeksi","Price index")}</label><select id="pFiyat"><option value="yerlesik">${L("Yerleşik TÜFE (TÜİK, 2025=100, son veri ","Built-in CPI (TurkStat, 2025=100, latest ")}${g.donemEtiketi(YERLESIK_TUFE.son, true)})</option>${digerSeriler}</select></div>
      <div class="alan"><label for="pReelBaz">${L("Hangi dönemin fiyatlarıyla?","At which period's prices?")}</label><select id="pReelBaz"></select></div><p class="ipucu" id="pFiyatNot"></p>`;
    const doldur = () => {
      const f = fiyatSerisi();
      const fd = f.seri.filter((p) => p.deger !== null);
      $("pFiyatNot").textContent = f.cevrildi ? L("Aylık fiyat endeksi çeyrek ortalamasına çevrildi. Üç ayı tamamlanmayan çeyrekler boş kalır.","The monthly price index was converted to quarterly averages. Quarters without all three months stay blank.") : L("Fiyat endeksi aynı sıklıkta doğrudan kullanılır.","The price index is used directly at the same frequency.");
      $("pReelBaz").innerHTML = (fd.length ? `<option value="son">${L(`Fiyat endeksinin son ${ceyreklik(s) ? "çeyreği" : "ayı"}`,`Latest ${ceyreklik(s) ? "quarter" : "month"} of the price index`)} (${g.donemEtiketi(fd[fd.length - 1].donem, true)})</option>` : `<option value="">${L("Tam fiyat dönemi yok","No complete price period")}</option>`) +
        tamYillar(f).reverse().map((y) => `<option value="y${y}">${L(`${y} yılı ortalama fiyatları`,`${y} average prices`)}</option>`).join("") +
        fd.slice().reverse().map((p) => `<option value="${p.donem}">${g.donemEtiketi(p.donem, true)} ${L("fiyatları","prices")}</option>`).join("");
    };
    $("pFiyat").addEventListener("change", doldur); doldur();
  } else if (islem === "ho") {
    kutu.innerHTML = `<div class="alan"><label for="pK">Pencere (${donemAd})</label><select id="pK">${(ceyreklik(s) ? [2, 3, 4, 8] : [3, 6, 12, 24]).map((k) => `<option${k === yilAdet ? " selected" : ""}>${k}</option>`).join("")}</select></div>`;
  } else if (islem === "zincir") {
    const n = durum.okunan.seriler.length;
    kutu.innerHTML = `<p class="ipucu">${L('"Seri" kutusundaki seri eski baz kabul edilir. Yeni baz serisini aşağıdan seç; iki serinin en az bir ortak dönemi olmalı.','The series in the "Series" box is treated as the old base. Choose the new-base series below; the two must share at least one period.')}</p>
      <div class="alan"><label for="pYeni">Yeni baz serisi</label><select id="pYeni">${durum.okunan.seriler.map((x, i) => `<option value="${i}"${i === Math.min(1, n - 1) ? " selected" : ""}>${kac(x.ad)}</option>`).join("")}</select></div>
      <div class="param-satir"><div class="alan"><label for="pRefTur">${L("Bağlama noktası","Splice point")}</label><select id="pRefTur"><option value="ilk">${L(`İlk ortak ${donemAd}`,`First common ${donemAd}`)}</option><option value="yil">${L("Ortak bir yılın ortalaması","Average of a common year")}</option></select></div>
      <div class="alan"><label for="pRefYil">${L("Yıl","Year")}</label><input id="pRefYil" type="number" min="1900" max="2100" placeholder="${L("ör. 2025","e.g. 2025")}"></div></div>`;
  } else kutu.innerHTML = "";
}

function fiyatSerisi() {
  const v = $("pFiyat")?.value || "yerlesik";
  const f = v === "yerlesik" ? YERLESIK_TUFE : durum.okunan.seriler[Number(v.slice(1))];
  if (ceyreklik(seciliSeri()) && !ceyreklik(f)) return { ...f, seri: c.ceyregeCevir(f.seri, "ortalama"), siklik: "ceyrek", cevrildi: true };
  return f;
}

function hesapla() {
  const mesaj = $("islemMesaj");
  mesaj.className = "mesaj"; mesaj.textContent = "";
  try {
    const s = seciliSeri(), islem = $("islem").value, birimGirdi = $("birim").value.trim() || L("Değer","Value");
    const tanim = islemTanimi(islem, s), donemAd = ceyreklik(s) ? L("çeyrek","quarter") : L("ay","month");
    let seri, ad = s.ad, alt = tanim.alt || "";
    switch (islem) {
      case "ham": seri = s.seri; alt = birimGirdi; break;
      case "yillik": seri = c.yillikDegisim(s.seri); break;
      case "aylik": seri = c.aylikDegisim(s.seri); break;
      case "aralik": seri = c.aralikaGoreDegisim(s.seri); break;
      case "ort12": seri = c.onIkiAylikOrtDegisim(s.seri); break;
      case "birikimli": { const b = $("pBas").value; seri = c.birikimliDegisim(s.seri, b); alt = L(`${g.donemEtiketi(b, true)}'den bu yana birikimli % değişim`,`Cumulative % change since ${g.donemEtiketi(b, true)}`); break; }
      case "baz": {
        const tur = $("pBazTur").value, d = $("pBazDeger").value;
        if (!d) throw new Error(L(`Bu seride ${ceyreklik(s) ? "4 çeyreği" : "12 ayı"} tam olan bir yıl yok. Tek bir dönem seç.`,`This series has no year with all ${ceyreklik(s) ? "4 quarters" : "12 months"}. Choose a single period.`));
        const baz = tur === "yil" ? { yil: Number(d) } : { donem: d };
        seri = c.bazDegistir(s.seri, baz);
        const bazAd = tur === "yil" ? `${d}=100` : `${g.donemEtiketi(d, true)}=100`;
        ad = `${s.ad} (${bazAd})`; alt = `Endeks, ${bazAd}`; break;
      }
      case "reel": {
        const f = fiyatSerisi(), v = $("pReelBaz").value;
        const fd = f.seri.filter((p) => p.deger !== null);
        if (!fd.length) throw new Error(L("Fiyat endeksinde tam dönem yok.","The price index has no complete period."));
        const baz = v === "son" ? { donem: fd[fd.length - 1].donem } : v.startsWith("y") ? { yil: Number(v.slice(1)) } : { donem: v };
        seri = c.reelDeger(s.seri, f.seri, baz);
        const bazAd = baz.yil ? L(`${baz.yil} yılı ortalama fiyatlarıyla`,`at ${baz.yil} average prices`) : L(`${g.donemEtiketi(baz.donem, true)} fiyatlarıyla`,`at ${g.donemEtiketi(baz.donem, true)} prices`);
        ad = `${s.ad}, reel`; alt = `${birimGirdi}, ${bazAd} (fiyat endeksi: ${f.ad})`;
        if (f.cevrildi) alt += L(". Aylık fiyat endeksi çeyrek ortalamasına çevrildi",". Monthly price index converted to quarterly averages");
        if (!seri.some((p) => p.deger !== null)) throw new Error(L("Seri ile fiyat endeksinin ortak dönemi yok.","The series and the price index have no common period."));
        const eksik = seri.filter((p) => p.deger === null && s.seri.find((q) => q.donem === p.donem)?.deger !== null).length;
        mesaj.dataset.ek = (f.cevrildi ? L("Aylık fiyat endeksi çeyrek ortalamasına çevrildi. ","Monthly price index converted to quarterly averages. ") : "") + (eksik ? L(`${eksik} dönemde fiyat endeksi olmadığı için reel değer boş kaldı.`,`Real value left blank in ${eksik} periods with no price index.`) : "");
        break;
      }
      case "ho": { const k = Number($("pK").value); seri = c.hareketliOrtalama(s.seri, k); ad = L(`${s.ad}, ${k} ${donemAd}lık ort.`,`${s.ad}, ${k}-${donemAd} avg.`); alt = L(`${birimGirdi}, ${k} ${donemAd}lık hareketli ortalama`,`${birimGirdi}, ${k}-${donemAd} moving average`); break; }
      case "zincir": {
        const yeni = durum.okunan.seriler[Number($("pYeni").value)];
        if (yeni === s) throw new Error(L("Eski ve yeni seri aynı olamaz.","The old and new series cannot be the same."));
        const ref = $("pRefTur").value === "yil" ? { yil: Number($("pRefYil").value) } : undefined;
        if (ref && !Number.isInteger(ref.yil)) throw new Error(L("Bağlama yılını yaz (ör. 2025).","Enter the splicing year (e.g. 2025)."));
        const z = c.zincirle(s.seri, yeni.seri, ref ? { referans: ref } : {});
        seri = z.seri; ad = `${yeni.ad} (${L("bağlanmış","spliced")})`;
        const refAd = z.referans.yil ? L(`${z.referans.yil} yılı ortalaması`,`${z.referans.yil} average`) : g.donemEtiketi(z.referans.donem, true);
        alt = L(`Endeks, yeni baz ölçeğinde. Bağlama noktası ${refAd}, katsayı ${c.sayiBicimle(z.katsayi, 6)}`,`Index on the new-base scale. Splice point ${refAd}, factor ${c.sayiBicimle(z.katsayi, 6)}`);
        if (z.gecisFarki !== null && Math.abs(z.gecisFarki) >= 0.005) {
          mesaj.dataset.ek = L(`Geçiş döneminde (${g.donemEtiketi(z.gecis, true)}) bağlanmış serinin ${donemAd}lık değişimi eski seriden ${c.sayiBicimle(z.gecisFarki, 2)} puan farklı. Bu bağlamanın ürettiği bir sıçrama olabilir. "İlk ortak ${donemAd}" ile bağlamayı dene.`,`At the switch (${g.donemEtiketi(z.gecis, true)}) the spliced series' ${donemAd}ly change differs from the old series by ${c.sayiBicimle(z.gecisFarki, 2)} pts. The splice may have created a jump. Try splicing at "First common ${donemAd}".`);
        }
        break;
      }
    }
    if (tanim.ek && islem !== "birikimli" && islem !== "zincir" && islem !== "reel") ad = `${s.ad}, ${tanim.ek}`;
    if (!seri.some((p) => p.deger !== null)) {
      const gereken = {
        yillik: L("Yıllık değişim için 5 çeyrek gerekir.","Annual change needs 5 quarters."),
        aylik: L("Çeyreklik değişim için 2 ardışık çeyrek gerekir.","Quarterly change needs 2 consecutive quarters."),
        aralik: L("Önceki yılın 4. çeyrek değeri gerekir.","The previous Q4 value is required."),
        ort12: L("4 çeyrek ortalamalarına göre değişim için 8 çeyrek gerekir.","Change vs 4-quarter averages needs 8 quarters."),
        ho: L(`Hareketli ortalama için ${$("pK")?.value || "k"} ardışık çeyrek gerekir.`,`The moving average needs ${$("pK")?.value || "k"} consecutive quarters.`),
      };
      throw new Error(ceyreklik(s) ? `${L("Sonuç boş.","Result is empty.")} ${gereken[islem] || L("Bu işlem için yeterli dönem yok.","Not enough periods for this calculation.")} ${L("Gereken dönemlerin değerleri tam olmalı.","The required periods must all have values.")}` : L("Sonuç boş: bu işlem için seride yeterli dönem yok (ör. yıllık için 13 ay, 12 aylık ortalama için 24 ay gerekir).","Result is empty: the series does not have enough periods for this calculation (e.g. 13 months for annual, 24 months for the 12-month average)."));
    }
    seriyiEkle({ ad, birim: tanim.birim(birimGirdi), siklik: s.siklik || c.seriSikligi(seri), seri, alt, islemAd: $("islem").selectedOptions[0].textContent, formul: tanim.formul });
    mesaj.className = "mesaj tamam";
    const sonP = seri.filter((p) => p.deger !== null).pop();
    const birimY = tanim.birim(birimGirdi), deger = c.sayiBicimle(sonP.deger, Number($("ondalikGoster").value));
    const sonMetin = birimY === "%" ? L(`%${deger}`,`${deger}%`) : `${deger} ${birimY}`;
    mesaj.textContent = `${L("Grafiğe eklendi.","Added to chart.")} ${g.donemEtiketi(sonP.donem, true)}: ${sonMetin}.` + (mesaj.dataset.ek ? " " + mesaj.dataset.ek : "");
    delete mesaj.dataset.ek;
  } catch (e) {
    delete mesaj.dataset.ek;
    if (e.sessiz) return; // birim çakışması: düğmeli mesaj seriyiEkle'de yazıldı
    mesaj.className = "mesaj hata";
    mesaj.textContent = e.message;
  }
}

function seriyiEkle(yeni) {
  const mesaj = $("islemMesaj");
  if (durum.grafik.length && ceyreklik(durum.grafik[0]) !== ceyreklik(yeni)) {
    mesaj.className = "mesaj hata";
    mesaj.innerHTML = `${L("Aylık ve çeyreklik seriler aynı grafiğe eklenemez.","Monthly and quarterly series cannot share a chart.")} <button type="button" class="ikincil mini" id="btnYeniden">${L("Grafiği bu seriyle yeniden başlat","Restart the chart with this series")}</button>`;
    $("btnYeniden").onclick = () => { durum.grafik = []; seriyiEkle(yeni); mesaj.className = "mesaj tamam"; mesaj.textContent = L("Grafik yeni seriyle başladı.","Chart restarted with the new series."); };
    throw Object.assign(new Error(""), { sessiz: true });
  }
  if (durum.grafik.length && durum.grafik[0].birim !== yeni.birim) {
    // tek eksen kuralı: farklı birim aynı grafiğe girmez
    mesaj.className = "mesaj hata";
    mesaj.innerHTML = `${L(`Grafikteki seriler "${kac(durum.grafik[0].birim)}" biriminde, bu seri "${kac(yeni.birim)}". İki ölçek tek grafikte yanıltır.`,`Chart series are in "${kac(durum.grafik[0].birim)}", this series is in "${kac(yeni.birim)}". Two scales on one chart mislead.`)} <button type="button" class="ikincil mini" id="btnYeniden">${L("Grafiği bu seriyle yeniden başlat","Restart the chart with this series")}</button>`;
    $("btnYeniden").onclick = () => { durum.grafik = []; seriyiEkle(yeni); mesaj.className = "mesaj tamam"; mesaj.textContent = L("Grafik yeni seriyle başladı.","Chart restarted with the new series."); };
    throw Object.assign(new Error(""), { sessiz: true });
  }
  if (durum.grafik.length >= MAKS_SERI) throw new Error(L(`Bir grafikte en fazla ${MAKS_SERI} seri olabilir. Önce listeden birini çıkar.`,`A chart can hold at most ${MAKS_SERI} series. Remove one from the list first.`));
  gorunumSec(false);
  durum.grafik.push(yeni);
  durum.animasyon = durum.grafik.length - 1;
  if (durum.grafik.length === 1) $("altBaslik").value = yeni.alt || yeni.birim;
  else if (durum.grafik.length > 1 && $("altBaslik").value === durum.grafik[0].alt) $("altBaslik").value = yeni.birim;
  donemAraliginiKur(true);
  listeyiCiz(); ciz();
}

// ---------------------------------------------------------------- 3. liste, aralık

function listeyiCiz() {
  const ol = $("liste");
  ol.innerHTML = durum.grafik.map((s, i) => `<li><span class="renk" style="background:${g.PALET[i]}"></span>
    <input type="text" value="${kac(s.ad)}" data-i="${i}" aria-label="${L("Seri adı","Series name")}">
    <span class="birim-etiket">${kac(s.birim)}</span>
    <button type="button" class="ikincil" data-girdi="${i}" title="${L("Bu sonucu yeni bir işlemin girdisi yap (ör. bağlanmış serinin yıllık değişimi)","Use this result as input for a new calculation (e.g. annual change of a spliced series)")}">${L("girdi yap","use as input")}</button>
    <button type="button" class="ikincil" data-sil="${i}" aria-label="${L(`${kac(s.ad)} serisini çıkar`,`Remove ${kac(s.ad)}`)}">✕</button></li>`).join("");
  ol.querySelectorAll("input").forEach((inp) => inp.addEventListener("input", () => { durum.grafik[inp.dataset.i].ad = inp.value; ciz(); }));
  ol.querySelectorAll("[data-girdi]").forEach((b) => b.addEventListener("click", () => {
    const s = durum.grafik[Number(b.dataset.girdi)];
    if (!durum.okunan) { $("islemMesaj").textContent = L("Önce tabloyu oku.","Read the table first."); $("okumaOzet").textContent = L("Girdi eklemek için önce geçerli bir tablo oku.","Read a valid table before adding inputs."); return; }
    durum.okunan.seriler.push({ ad: s.ad, seri: s.seri, siklik: s.siklik || c.seriSikligi(s.seri) });
    const sec = $("seriSec");
    sec.innerHTML = durum.okunan.seriler.map((x, i) => `<option value="${i}">${kac(x.ad)}</option>`).join("");
    sec.value = String(durum.okunan.seriler.length - 1);
    $("birim").value = s.birim;
    parametreleriKur();
    const m = $("islemMesaj"); m.className = "mesaj tamam"; m.textContent = L(`"${s.ad}" artık girdi serileri arasında; bir işlem seçebilirsin.`,`"${s.ad}" is now among the input series; choose a calculation.`);
  }));
  ol.querySelectorAll("[data-sil]").forEach((b) => b.addEventListener("click", () => { durum.grafik.splice(Number(b.dataset.sil), 1); donemAraliginiKur(true); listeyiCiz(); ciz(); }));
  $("adimListe").hidden = durum.grafik.length === 0;
  ["btnSvg", "btnCsv", "btnKopya", "btnYayin"].forEach((id) => ($(id).disabled = durum.grafik.length === 0));
}

function tumDonemler() {
  return [...new Set(durum.grafik.flatMap((s) => s.seri.filter((p) => p.deger !== null).map((p) => p.donem)))].sort();
}

function donemAraliginiKur(koru) {
  const d = tumDonemler(), eskiB = $("basD").value, eskiS = $("sonD").value;
  const sec = (v) => d.map((x) => `<option value="${x}"${x === v ? " selected" : ""}>${g.donemEtiketi(x, true)}</option>`).join("");
  $("basD").innerHTML = sec(koru && d.includes(eskiB) ? eskiB : d[0]);
  $("sonD").innerHTML = sec(koru && d.includes(eskiS) ? eskiS : d[d.length - 1]);
}

function sonAylar(n) {
  const d = tumDonemler();
  if (!d.length) return;
  $("sonD").value = d[d.length - 1];
  const adet = ceyreklik(durum.grafik[0]) ? n / 3 : n;
  $("basD").value = adet ? (d.find((x) => x > c.donemEkle(d[d.length - 1], -adet)) || d[0]) : d[0];
  ciz();
}

function gorunenSeriler() {
  const b = $("basD").value, s = $("sonD").value;
  // Tam kapsam adı veri, tablo ve künyede kalır. Lejant ve uç etiketleri gösterge kodunu kullanır.
  const kisaAdlar = { tufe_b: L("TÜFE B","CPI B"), tufe_c: L("TÜFE C","CPI C"), ma_genel: L("TÜFE (MA), aylık %","CPI (SA), monthly %"), ma_b: L("TÜFE B (MA), aylık %","CPI B (SA), monthly %"), ma_c: L("TÜFE C (MA), aylık %","CPI C (SA), monthly %"), ...GRUP_KISA };
  return durum.grafik.map((x) => {
    const resmi = RESMI_SERILER.find((r) => kisaAdlar[r.id] && x.ad.startsWith(r.ad));
    return { ad: x.ad, etiket: resmi ? kisaAdlar[resmi.id] + x.ad.slice(resmi.ad.length) : x.ad,
      birim: x.birim, siklik: x.siklik || c.seriSikligi(x.seri), seri: x.seri.filter((p) => (!b || p.donem >= b) && (!s || p.donem <= s)) };
  });
}

// ---------------------------------------------------------------- çizim

function ciz() {
  const kutu = $("grafik");
  $("buyut").hidden = !durum.grafik.length;
  $("indirMesaj").textContent = "";
  $("imlec").hidden = $("balon").hidden = true;
  $("kaynakUyari").textContent = L("Kaynak satırı boş. Paylaşmadan önce verinin nereden geldiğini yaz.","Source line is empty. Add where the data comes from before sharing.");
  $("kaynakUyari").hidden = !durum.grafik.length || $("kaynak").value.replace(/^\s*Kaynak:\s*/i, "").trim() !== "";
  if (!durum.grafik.length) { kutu.innerHTML = BOS_SAYFA(); durum.sonCizim = null; clearTimeout(pngZamanlayici); $("btnPng").disabled = true; $("btnPng").textContent = "PNG indir"; kunyeyiCiz(); tabloyuCiz(); okumaNotunuCiz(); oturumuKaydet(); return; }
  if ($("basD").value > $("sonD").value) { const t = $("basD").value; $("basD").value = $("sonD").value; $("sonD").value = t; }
  const ondalik = Number($("ondalikGoster").value);
  const r = g.grafikCiz(gorunenSeriler(), {
    baslik: $("baslik").value.trim(), altBaslik: $("altBaslik").value.trim(),
    kaynak: $("kaynak").value.trim() === "Kaynak:" ? "" : $("kaynak").value.trim(),
    tur: $("tur").value, ondalik, yukseklik: ({rapor:720,kare:960})[$("sablon").value] || 540,
  });
  kutu.innerHTML = r.svg;
  durum.sonCizim = r;
  kalemleCiz();
  pngHazirla();
  kunyeyiCiz();
  tabloyuCiz();
  okumaNotunuCiz();
  oturumuKaydet();
}

const BOS_SAYFA = () => `<div class="bos"><div class="bos-ic">
  <svg class="bos-cizgi" viewBox="0 0 220 70" aria-hidden="true"><path d="M4 58 L34 50 L60 54 L88 30 L116 38 L146 16 L176 24 L216 8"/></svg>
  <p>${L("Grafik burada çizilecek. Soldan verini yapıştır ya da bir örnek aç.","The chart will appear here. Paste your data on the left or open an example.")}</p>
  <div class="bos-ornekler">${ornekListesi(true)}</div>
</div></div>`;

// Yeni eklenen serinin çizgisi kalemle çizilir gibi belirir (yalnız ekleme anında, yalnız ekranda)
function kalemleCiz() {
  const i = durum.animasyon; durum.animasyon = null;
  if (i == null || $("tur").value === "cubuk") return;
  $("grafik").querySelectorAll(`path[fill="none"][stroke="${g.PALET[i]}"]`).forEach((p) => {
    p.setAttribute("pathLength", "1"); p.classList.add("ciz-anim");
  });
}

// Künye kutusu: teknik çizimdeki antet gibi grafiğin kimliğini yazar
function kunyeyiCiz() {
  const el = $("kunye");
  if (!durum.grafik.length) $("btnKunye").ariaExpanded = "false";
  if (!durum.grafik.length) { el.hidden = true; el.innerHTML = ""; return; }
  const gs = gorunenSeriler();
  const son = gs.flatMap((s) => s.seri.filter((p) => p.deger !== null).map((p) => p.donem)).sort().pop();
  const kaynak = $("kaynak").value.replace(/^\s*Kaynak:\s*/i, "").trim();
  const bugun = new Date().toLocaleDateString(dil);
  const hucre = (k, d, sinif = "") => `<div class="${sinif}"><div class="k">${k}</div><div class="d">${d}</div></div>`;
  const seriler = durum.grafik.map((s, i) => `<div class="seri-satir"><i style="background:${g.PALET[i]}"></i><span>${kac(s.ad)}</span>${s.formul ? `<code>${kac(s.formul)}</code>` : ""}</div>`).join("");
  el.innerHTML =
    hucre(L("Başlık","Title"), `<span class="ad">${kac($("baslik").value.trim() || L("Başlıksız","Untitled"))}</span>`, "tam") +
    `<div class="tam"><div class="k">${L("Seriler ve formül","Series and formula")}</div>${seriler}</div>` +
    hucre("Birim", kac(durum.grafik[0].birim), "ilk") +
    hucre(L("Dönem","Period"), `${g.donemEtiketi($("basD").value)} – ${g.donemEtiketi($("sonD").value)}`) +
    hucre("Son veri", son ? g.donemEtiketi(son, true) : "—") +
    hucre(L("Kaynak","Source"), kaynak ? kac(kaynak) : `<span class="eksik">${L('Henüz yazılmadı. Yukarıdaki "Kaynak satırı"na ekle.','Not written yet. Add it to the "Source line" above.')}</span>`, "tam") +
    hucre(L("Hesaplayan","Calculated by"), "İktisat Lab", "ilk") +
    hucre("Tarih", bugun) +
    hucre(L("Yöntem","Method"), L("TÜİK tanımları","TurkStat definitions"));
  el.hidden = $("btnKunye").ariaExpanded !== "true";
}

// ---------------------------------------------------------------- örnekler
// Her örnek, kullanıcının yapacağı adımları arayüzün kendi kontrolleriyle yapar; böylece sol panel
// örneğin sonunda tam olarak o ayarlarda kalır ve kullanıcı neyi nereden seçtiğini görür.
// Bütün endeksler gömülü resmî TÜİK serilerinden gelir.
function ornekTemizle() {
  durum.grafik = []; listeyiCiz();
  $("tur").value = "cizgi"; $("altBaslik").value = "";
  if (kaynakOtomatikMi()) kaynakYaz("");
  $("islemMesaj").textContent = "";
}
function islemUygula(islem, ayar) {
  $("islem").value = islem; parametreleriKur();
  if (ayar) ayar();
  hesapla();
}
const ORNEKLER = [
  {
    id: "manset", ad: L("Manşet enflasyon","Headline inflation"), soru: L("TÜİK'in açıkladığı yıllık enflasyonu grafiğe dök.","Chart the annual inflation published by TurkStat."),
    calis() {
      ornekTemizle(); ornekYukle();
      $("baslik").value = L("Tüketici enflasyonu","Consumer inflation");
      islemUygula("yillik"); sonAylar(60);
    },
    adimlar: [
      L("Soldaki <b>Resmî seri → TÜFE (genel) → Yükle</b> seçimi TÜFE endeksini okudu. Kendi verinde tabloyu yapıştırıp <b>Oku</b>'ya basarsın.","<b>Official series → CPI (headline) → Load</b> on the left read the CPI index. With your own data you paste the table and press <b>Read</b>."),
      L("<b>Ne hesaplayalım?</b> bölümünde işlem olarak <b>Yıllık %</b> seçildi ve <b>Hesapla ve grafiğe ekle</b>'ye basıldı. <b>Hızlı</b> düğmeleri de aynı işi görür.","Under <b>What shall we calculate?</b> the calculation <b>Annual %</b> was chosen and <b>Calculate and add to chart</b> pressed. The <b>Quick</b> buttons do the same."),
      L("Üstteki dönem düğmelerinden <b>5 yıl</b> seçildi.","<b>5 years</b> was chosen with the period buttons above."),
      L("Alttaki <b>Okuma notu</b> son değeri verir. Kasım 2026 için %30,08, TÜİK bülteniyle aynı.","The <b>Reading note</b> below gives the latest value: 30.08% for November 2026, the same as the TurkStat release."),
    ],
  },
  {
    id: "yilbasi", ad: L("Yılbaşından bu yana enflasyon","Inflation since the start of the year"), soru: L("2026'nın her ayında yılbaşından beri birikmiş artışı sütunlarla göster.","Show the increase accumulated since January for each month of 2026 as columns."),
    calis() {
      ornekTemizle(); ornekYukle();
      $("baslik").value = L("2026'da yılbaşından bu yana enflasyon","Inflation since the start of 2026");
      islemUygula("aralik");
      $("tur").value = "cubuk"; $("basD").value = "2026-01"; $("sonD").value = "2026-11"; ciz();
    },
    adimlar: [
      L("TÜFE endeksi okundu (<b>Resmî seri → TÜFE (genel) → Yükle</b>).","The CPI index was read (<b>Official series → CPI (headline) → Load</b>)."),
      L("İşlem: <b>Önceki yılın Aralık ayına göre %</b>. TÜİK bültenindeki \"Aralık ayına göre\" oranı budur.","Calculation: <b>% vs December of previous year</b>. This is the \"vs December\" rate in the TurkStat release."),
      L("Üstte <b>Tür: Sütun</b>, dönem <b>Oca 2026 – Kas 2026</b> seçildi. Sütun grafiği tek seriyle çalışır.","Above, <b>Type: Column</b> and period <b>Jan 2026 – Nov 2026</b> were chosen. Column charts take a single series."),
      L("Kasım 2026 için %28,94. Bu, yılın ilk on bir ayındaki toplam artış.","28.94% for November 2026: the total increase in the first eleven months of the year."),
    ],
  },
  {
    id: "alim", ad: L("1.000 TL'nin alım gücü","Purchasing power of 1,000 TL"), soru: L("Ocak 2020'de cebindeki 1.000 TL bugün ne kadarlık mal alır?","How much do 1,000 TL from January 2020 buy today?"),
    calis() {
      ornekTemizle();
      const d = []; for (let x = "2020-01"; x <= YERLESIK_TUFE.son; x = c.ayEkle(x, 1)) d.push(`${x}\t1000`);
      $("girdi").value = [L("Dönem\tCebindeki 1.000 TL","Period\t1,000 TL in your pocket"), ...d].join("\n");
      $("ondalik").value = "otomatik"; oku();
      $("birim").value = "TL";
      kaynakYaz(L(`Kaynak: ${YERLESIK_TUFE.kaynakKisa}; İktisat Lab hesaplaması`,`Source: ${YERLESIK_TUFE.kaynakKisa}; İktisat Lab calculation`));
      $("baslik").value = L("1.000 TL’nin alım gücü","Purchasing power of 1,000 TL");
      islemUygula("reel", () => { $("pFiyat").value = "yerlesik"; $("pFiyat").dispatchEvent(new Event("change")); $("pReelBaz").value = "2020-01"; });
      durum.grafik[0].ad = L("1.000 TL’nin alım gücü (Ocak 2020 fiyatlarıyla)","Purchasing power of 1,000 TL (January 2020 prices)");
      listeyiCiz();
      sonAylar(0);
    },
    adimlar: [
      L("Kutuya her ay 1.000 TL yazan bir tablo yapıştırıldı (Ocak 2020 – ","A table with 1,000 TL for every month was pasted (January 2020 – ") + fiyatAyi + L(") ve <b>Oku</b>'ya basıldı.",") and <b>Read</b> was pressed."),
      L("<b>Serinin birimi</b> kutusuna <b>TL</b> yazıldı.","<b>TL</b> was entered in the <b>Series unit</b> box."),
      L("İşlem: <b>Reel değer</b>. Fiyat endeksi <b>Yerleşik TÜFE</b>, dönem <b>Oca 2020 fiyatları</b>.","Calculation: <b>Real value</b>. Price index <b>Built-in CPI</b>, period <b>Jan 2020 prices</b>."),
      L("Çizgi, aynı 1.000 TL'nin Ocak 2020 fiyatlarıyla neye denk geldiğini gösterir. Kasım 2026'da 98,54 TL. Alım gücü onda bire yakın düşmüş. Kendi ücret ya da kira serini aynı yolla reelleştirebilirsin. O zaman dönem olarak çoğunlukla <b>fiyat endeksinin son ayı</b>, yani bugünün parası seçilir.","The line shows what the same 1,000 TL is worth at January 2020 prices: 98.54 TL in November 2026. Purchasing power fell to nearly a tenth. You can deflate your own wage or rent series the same way; then the period is usually <b>the last month of the price index</b>, i.e. today's money."),
    ],
  },
  {
    id: "baz", ad: L("Endeksi 2020 = 100'e taşı","Rebase the index to 2020 = 100"), soru: L("TÜFE'yi 2020 yılı ortalaması 100 olacak biçimde yeniden ifade et.","Re-express CPI so that the 2020 average equals 100."),
    calis() {
      ornekTemizle(); ornekYukle();
      $("baslik").value = L("Tüketici fiyat endeksi, 2020 = 100","Consumer price index, 2020 = 100");
      islemUygula("baz", () => { $("pBazTur").value = "yil"; $("pBazTur").dispatchEvent(new Event("change")); $("pBazDeger").value = "2020"; });
      sonAylar(0);
    },
    adimlar: [
      L("TÜFE endeksi (2025 = 100) okundu.","The CPI index (2025 = 100) was read."),
      L("İşlem: <b>Baz değiştir</b>. Baz <b>Bir yılın ortalaması</b>, dönem <b>2020</b>.","Calculation: <b>Rebase</b>. Base <b>Average of a year</b>, period <b>2020</b>."),
      L("Yeni seri, 2020 ortalamasını 100 kabul eder. Düzey değişir ama aylık ve yıllık oranlar aynı kalır. <b>Hızlı → Yıllık %</b> ile kendin bak. TÜİK 2003 = 100'den 2025 = 100'e geçerken aynı yöntemi kullandı.","The new series sets the 2020 average to 100. The level changes but monthly and annual rates stay the same; check with <b>Quick → Annual %</b>. TurkStat used the same method when moving from 2003 = 100 to 2025 = 100."),
    ],
  },
  {
    id: "iki", ad: L("İki ölçüyü aynı grafikte karşılaştır","Compare two measures on one chart"), soru: L("Yıllık enflasyonla 12 aylık ortalama enflasyonu yan yana koy.","Put annual inflation next to 12-month average inflation."),
    calis() {
      ornekTemizle(); ornekYukle();
      $("baslik").value = L("Yıllık ve 12 aylık ortalama enflasyon","Annual and 12-month average inflation");
      islemUygula("yillik"); islemUygula("ort12"); sonAylar(60);
    },
    adimlar: [
      L("TÜFE endeksi okundu, önce <b>Yıllık %</b> eklendi.","The CPI index was read and <b>Annual %</b> added first."),
      L("Ardından aynı seriye <b>12 aylık ortalamalara göre %</b> uygulanıp grafiğe ikinci seri olarak eklendi.","Then <b>% vs 12-month averages</b> was applied to the same series and added as a second series."),
      L("İki seri de % biriminde olduğu için tek grafiğe girebildi. Birimi farklı bir seriyi araç kabul etmez, çünkü iki ölçek tek eksende okuru yanıltır.","Both series are in %, so they share one chart. The tool refuses a series with a different unit, because two scales on one axis mislead the reader."),
      L("Kasım 2026'da yıllık %30,08, 12 aylık ortalama %31,13. Ortalama daha yavaş döner, düşüşü geriden izler.","In November 2026 annual inflation was 30.08% and the 12-month average 31.13%. The average turns more slowly and lags the decline."),
    ],
  },
  {
    id: "cekirdek", ad: L("Çekirdek enflasyon: TÜFE, B ve C yıllık","Core inflation: CPI, B and C annual"), soru: L("Genel enflasyonla B ve C göstergelerinin yıllık değişimini karşılaştır.","Compare the annual change of headline inflation with the B and C indicators."),
    calis() {
      ornekTemizle(); resmiSeriYukle("cekirdek");
      $("baslik").value = L("TÜFE, B ve C yıllık enflasyon","CPI, B and C annual inflation");
      for (let i = 0; i < durum.okunan.seriler.length; i++) {
        $("seriSec").value = String(i); islemUygula("yillik");
      }
      sonAylar(60);
    },
    adimlar: [
      L("<b>Resmî seri → TÜFE, B ve C (çekirdek) → Yükle</b> ile üç endeks aynı tabloda okundu. B ve C'nin tam kapsamı seri adlarında yazılıdır.","<b>Official series → CPI, B and C (core) → Load</b> read the three indices into one table. The full coverage of B and C is in the series names."),
      L("Her seri için <b>Yıllık %</b> hesaplanıp grafiğe eklendi.","<b>Annual %</b> was calculated for each series and added to the chart."),
      L("Üç seri de % biriminde, tek eksende gösterilir. Grafikte en fazla dört seri olabilir.","All three series are in % and share one axis. A chart holds up to four series."),
      L("Dönem <b>5 yıl</b> seçildi. Son değerleri <b>Okuma notu</b>'nda karşılaştırabilirsin.","Period <b>5 years</b> was chosen. Compare the latest values in the <b>Reading note</b>."),
    ],
  },
];
function ornekListesi(kompakt) {
  return ORNEKLER.map((o) => kompakt
    ? `<button type="button" class="ornek-dugme" data-ornek="${o.id}">${o.ad}</button>`
    : `<button type="button" class="ornek-satir" data-ornek="${o.id}"><b>${o.ad}</b><span>${o.soru}</span></button>`).join("");
}
function ornekCalistir(id) {
  const o = ORNEKLER.find((x) => x.id === id);
  if (!o) return;
  o.calis();
  durum.animasyon = 0; ciz();
  const not = $("ornekNot");
  not.innerHTML = `<div class="ornek-not-bas"><b>${L("Örnek","Example")}: ${o.ad}</b><button type="button" class="kapat" id="ornekKapat" aria-label="${L("Örnek notunu kapat","Close example note")}">${L("Kapat","Close")}</button></div>
    <p>${o.soru} ${L("Adım adım:","Step by step:")}</p>
    <ol>${o.adimlar.map((a) => `<li>${a}</li>`).join("")}</ol>`;
  not.hidden = false;
  $("ornekKapat").onclick = () => { not.hidden = true; };
  not.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}

// ---------------------------------------------------------------- kaldığın yerden devam
// Çalışma bu tarayıcının yerel deposunda (localStorage) tutulur; hiçbir yere gönderilmez.
// Her ay aynı grafiği güncelleyen kullanıcı sayfayı açınca son hâlini bulur.
const OTURUM_ANAHTARI = "seri-atolyesi-oturum-v1";
let kayitZamanlayici = null;
function oturumuKaydet() {
  clearTimeout(kayitZamanlayici);
  kayitZamanlayici = setTimeout(oturumuYaz, 400);
}
function oturumNesnesi() {
  const alan = (id) => $(id).value;
  return {
    surum: 1, zaman: new Date().toISOString(),
    girdi: alan("girdi"), ondalik: alan("ondalik"), birim: alan("birim"),
    baslik: alan("baslik"), altBaslik: alan("altBaslik"), kaynak: alan("kaynak"),
    sablon: alan("sablon"), tur: alan("tur"), basD: alan("basD"), sonD: alan("sonD"), ondalikGoster: alan("ondalikGoster"),
    grafik: durum.grafik, otoKaynak: durum.otoKaynak, ek: [], okundu: !!durum.okunan,
  };
}
function oturumuYaz() {
  clearTimeout(kayitZamanlayici);
  kayitZamanlayici = null;
    try {
      if (!durum.grafik.length && !$("girdi").value.trim()) { localStorage.removeItem(OTURUM_ANAHTARI); return; }
      localStorage.setItem(OTURUM_ANAHTARI, JSON.stringify(oturumNesnesi()));
    } catch { /* depo dolu ya da kapalı: sessizce geç, çalışma etkilenmez */ }
}
// Kayıtlı bir oturumu (tarayıcı oturumu ya da adlandırılmış çalışma) ekrana uygular.
function oturumUygula(k) {
  for (const id of ["girdi", "ondalik", "baslik", "altBaslik", "kaynak", "tur", "sablon", "ondalikGoster"]) if (k[id] != null) $(id).value = k[id];
  if (k.girdi && k.girdi.trim() && k.okundu !== false) { oku(); if (k.birim) $("birim").value = k.birim; }
  else girdiDegisti();
  durum.otoKaynak = typeof k.otoKaynak === "string" ? k.otoKaynak : "";
  durum.grafik = Array.isArray(k.grafik) ? k.grafik.slice(0, MAKS_SERI).map((s) => ({ ...s, siklik: s.siklik || c.seriSikligi(s.seri) })) : [];
  listeyiCiz();
  donemAraliginiKur(false);
  if (k.basD) $("basD").value = k.basD;
  if (k.sonD) $("sonD").value = k.sonD;
  ciz();
}
function oturumuGeriYukle() {
  let k;
  try { k = JSON.parse(localStorage.getItem(OTURUM_ANAHTARI) || "null"); } catch { k = null; }
  if (!k || k.surum !== 1) return false;
  oturumUygula(k);
  const z = new Date(k.zaman);
  const not = $("oturumNot");
  not.textContent = `${L("Son çalışman geri geldi","Your last session is back")} (${z.toLocaleDateString(dil)} ${z.toLocaleTimeString(dil, { hour: "2-digit", minute: "2-digit" })}).`;
  not.hidden = false;
  return true;
}

// ---------------------------------------------------------------- okuma notu
// Ekonomistin her seferinde tablodan aradığı sayılar: son değer, önceki ay, bir yıl önce, dönemin uçları.
// Hepsi görünen aralıktan ve grafikteki ondalıkla; cümledeki farklar yuvarlanmış değerlerden hesaplanır
// ki okur cümledeki sayıları kendi eliyle tutturabilsin.
const AY_TAM = L(["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"], ["January","February","March","April","May","June","July","August","September","October","November","December"]);
function ayTam(d) { return `${AY_TAM[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`; }
// "2026'da", "2025'te", "2020'de": yılın okunuşundaki son sözcüğe göre bulunma eki
function yilEki(y) {
  const bir = { 1: "de", 2: "de", 3: "te", 4: "te", 5: "te", 6: "da", 7: "de", 8: "de", 9: "da" };
  const on = { 1: "da", 2: "de", 3: "da", 4: "ta", 5: "de", 6: "ta", 7: "de", 8: "de", 9: "da" };
  return bir[y % 10] || on[Math.floor(y / 10) % 10] || "de";
}
function yilTamlayanEki(y) {
  const bir = { 1: "in", 2: "nin", 3: "ün", 4: "ün", 5: "in", 6: "nın", 7: "nin", 8: "in", 9: "un" };
  const on = { 1: "un", 2: "nin", 3: "un", 4: "ın", 5: "nin", 6: "ın", 7: "in", 8: "in", 9: "ın" };
  return bir[y % 10] || on[Math.floor(y / 10) % 10] || (y % 1000 ? "ün" : "in");
}
function degerYaz(v, birim, ondalik) {
  if (v == null) return "—";
  const s = c.sayiBicimle(v, ondalik);
  if (birim === "%") return L(`%${s}`, `${s}%`);
  if (birim === "Endeks" || birim === "Index") return s;
  return `${s} ${birim}`;
}
function seriOzeti(s, tam, ondalik) {
  const dolu = s.seri.filter((p) => p.deger !== null);
  if (!dolu.length) return null;
  const harita = new Map(s.seri.map((p) => [p.donem, p.deger]));
  const tum = new Map(tam.seri.map((p) => [p.donem, p.deger])); // önceki ay görünen aralığın dışında kalabilir
  const son = dolu[dolu.length - 1];
  const al = (d) => (harita.has(d) ? harita.get(d) : tum.get(d)) ?? null;
  const onceki = al(c.ayEkle(son.donem, -1)), yilOnce = al(c.ayEkle(son.donem, ceyreklik(s) ? -4 : -12));
  let enY = dolu[0], enD = dolu[0];
  for (const p of dolu) { if (p.deger > enY.deger) enY = p; if (p.deger < enD.deger) enD = p; }
  return { son, onceki, yilOnce, enY, enD, r: (v) => (v == null ? null : c.yuvarla(v, ondalik)) };
}
function taslakCumle(s, o, ondalik) {
  if (en) return taslakCumleEn(s, o, ondalik);
  const yil = Number(o.son.donem.slice(0, 4));
  const ceyrek = c.donemParcala(o.son.donem).ceyrek;
  const zaman = ceyrek ? `${yil}'${yilTamlayanEki(yil)} ${ceyrek}. çeyreğinde` : `${ayTam(o.son.donem)}'${yilEki(yil)}`;
  const oncekiAd = ceyrek ? "çeyrek" : "ay", oncekiGore = ceyrek ? "çeyreğe" : "aya";
  // Cümlede kısa ad (ör. "TÜFE B, yıllık %"); uzun resmî kapsam adı künyede ve tabloda kalır.
  let t = `${s.etiket || s.ad}: ${zaman} ${degerYaz(o.son.deger, s.birim, ondalik)} oldu.`;
  const sonR = o.r(o.son.deger), oncR = o.r(o.onceki);
  if (s.birim === "%") {
    if (oncR != null) {
      const f = c.yuvarla(sonR - oncR, ondalik);
      t += f === 0 ? ` Bir önceki ${ceyrek ? "çeyrekle" : "ayla"} aynı.` : ` Bir önceki ${oncekiAd} ${degerYaz(o.onceki, "%", ondalik)} idi, ${c.sayiBicimle(Math.abs(f), ondalik)} puan ${f > 0 ? "arttı" : "geriledi"}.`;
    }
    if (o.yilOnce != null) t += ` Bir yıl önce ${degerYaz(o.yilOnce, "%", ondalik)} düzeyindeydi.`;
  } else {
    const yuzde = (a, b) => (a > 0 && b > 0 ? (a / b - 1) * 100 : null);
    const ay = o.onceki != null ? yuzde(o.son.deger, o.onceki) : null, yi = o.yilOnce != null ? yuzde(o.son.deger, o.yilOnce) : null;
    const yon = (x) => (c.yuvarla(x, 2) === 0 ? "değişmedi" : `%${c.sayiBicimle(Math.abs(x), 2)} ${x > 0 ? "arttı" : "azaldı"}`);
    if (ay != null) t += ` Bir önceki ${oncekiGore} göre ${yon(ay)}` + (yi != null ? `, bir yıl öncesine göre ${yon(yi)}.` : ".");
    else if (yi != null) t += ` Bir yıl öncesine göre ${yon(yi)}.`;
  }
  return t;
}
function taslakCumleEn(s, o, ondalik) {
  const p = c.donemParcala(o.son.donem);
  const zaman = p.ceyrek ? `in Q${p.ceyrek} ${o.son.donem.slice(0, 4)}` : `in ${ayTam(o.son.donem)}`;
  const birim = p.ceyrek ? "quarter" : "month";
  let t = `${s.etiket || s.ad}: ${degerYaz(o.son.deger, s.birim, ondalik)} ${zaman}.`;
  const sonR = o.r(o.son.deger), oncR = o.r(o.onceki);
  if (s.birim === "%") {
    if (oncR != null) {
      const f = c.yuvarla(sonR - oncR, ondalik);
      t += f === 0 ? ` Unchanged from the previous ${birim}.` : ` The previous ${birim} was ${degerYaz(o.onceki, "%", ondalik)}, ${f > 0 ? "up" : "down"} ${c.sayiBicimle(Math.abs(f), ondalik)} pts.`;
    }
    if (o.yilOnce != null) t += ` A year earlier it was ${degerYaz(o.yilOnce, "%", ondalik)}.`;
  } else {
    const yuzde = (a, b) => (a > 0 && b > 0 ? (a / b - 1) * 100 : null);
    const ay = o.onceki != null ? yuzde(o.son.deger, o.onceki) : null, yi = o.yilOnce != null ? yuzde(o.son.deger, o.yilOnce) : null;
    const yon = (x) => (c.yuvarla(x, 2) === 0 ? "unchanged" : `${x > 0 ? "up" : "down"} ${c.sayiBicimle(Math.abs(x), 2)}%`);
    if (ay != null) t += ` ${yon(ay)[0].toUpperCase() + yon(ay).slice(1)} on the previous ${birim}` + (yi != null ? `, ${yon(yi)} on a year earlier.` : ".");
    else if (yi != null) t += ` ${yon(yi)[0].toUpperCase() + yon(yi).slice(1)} on a year earlier.`;
  }
  return t;
}
function okumaNotunuCiz() {
  const kutu = $("okumaNotu");
  if (!durum.grafik.length) { kutu.hidden = true; return; }
  const ondalik = Number($("ondalikGoster").value);
  const satirlar = [], cumleler = [];
  gorunenSeriler().forEach((s, i) => {
    const o = seriOzeti(s, durum.grafik[i], ondalik);
    if (!o) return;
    const h = (v, d) => `<td>${kac(degerYaz(v, s.birim, ondalik))}${d ? `<small>${g.donemEtiketi(d, true)}</small>` : ""}</td>`;
    satirlar.push(`<tr><th scope="row" title="${kac(s.ad)}"><i style="background:${g.PALET[i]}"></i>${kac(s.etiket || s.ad)}</th>${h(o.son.deger, o.son.donem)}${h(o.onceki)}${h(o.yilOnce)}${h(o.enY.deger, o.enY.donem)}${h(o.enD.deger, o.enD.donem)}</tr>`);
    cumleler.push(taslakCumle(s, o, ondalik));
  });
  if (!satirlar.length) { kutu.hidden = true; return; }
  $("okumaDonem").textContent = [$("basD").value,$("sonD").value].map(d => g.donemEtiketi(d,true)).join(" – ");
  $("okumaTablo").innerHTML = `<table><thead><tr><th>${L("Seri","Series")}</th><th>${L("Son değer","Latest")}</th><th>${L(`Önceki ${ceyreklik(durum.grafik[0]) ? "çeyrek" : "ay"}`,`Previous ${ceyreklik(durum.grafik[0]) ? "quarter" : "month"}`)}</th><th>${L("Bir yıl önce","A year ago")}</th><th>${L("Dönemin en yükseği","Period high")}</th><th>${L("Dönemin en düşüğü","Period low")}</th></tr></thead><tbody>${satirlar.join("")}</tbody></table>`;
  $("taslakMetin").textContent = cumleler.join(" ");
  $("cumleMesaj").textContent = "";
  kutu.hidden = false;
}
async function cumleyiKopyala() {
  const el = $("cumleMesaj");
  try { await navigator.clipboard.writeText($("taslakMetin").textContent); el.className = "mesaj tamam"; el.textContent = L("Kopyalandı.","Copied."); }
  catch { el.className = "mesaj hata"; el.textContent = L("Panoya erişilemedi. Metni seçip kopyala.","Clipboard unavailable. Select the text and copy it."); }
}

function tabloyuCiz() {
  const tablo = $("tablo");
  if (!durum.grafik.length) { tablo.innerHTML = ""; return; }
  const ondalik = Number($("ondalikGoster").value);
  const gs = gorunenSeriler();
  const d = [...new Set(gs.flatMap((s) => s.seri.map((p) => p.donem)))].sort();
  const h = gs.map((s) => new Map(s.seri.map((p) => [p.donem, p.deger])));
  tablo.innerHTML = `<table><thead><tr><th>${L("Dönem","Period")}</th>${gs.map((s) => `<th>${kac(s.ad)}</th>`).join("")}</tr></thead><tbody>` +
    d.slice().reverse().map((x) => `<tr><td>${g.donemEtiketi(x, true)}</td>${h.map((m) => `<td>${m.get(x) == null ? "—" : c.sayiBicimle(m.get(x), ondalik)}</td>`).join("")}</tr>`).join("") +
    `</tbody></table>`;
}

function imlecKur() {
  const kutu = $("grafikKutu"), imlec = $("imlec"), balon = $("balon");
  kutu.addEventListener("mousemove", (e) => {
    const r = durum.sonCizim;
    if (!r || !r.yerlesim) return;
    const svg = kutu.querySelector("svg"); if (!svg) return;
    const rect = svg.getBoundingClientRect(), olcek = rect.width / r.yerlesim.W;
    const x = (e.clientX - rect.left) / olcek, y = (e.clientY - rect.top) / olcek;
    const L = r.yerlesim;
    if (x < L.sol - 4 || x > L.sol + L.pw + 4 || y < L.ust || y > L.ust + L.ph) { imlec.hidden = balon.hidden = true; return; }
    const d = g.xtenDonem(L, x);
    const ondalik = Number($("ondalikGoster").value);
    const satirlar = gorunenSeriler().map((s, i) => {
      const p = s.seri.find((q) => q.donem === d);
      return `<span class="s"><i style="background:${g.PALET[i]}"></i>${kac(kisalt(s.ad, 34))}: <b style="display:inline">${p && p.deger !== null ? c.sayiBicimle(p.deger, ondalik) : "—"}</b></span>`;
    }).join("");
    const px = g.donemdenX(L, d) * olcek;
    imlec.style.left = `${px}px`; imlec.style.top = `${L.ust * olcek}px`; imlec.style.height = `${L.ph * olcek}px`;
    balon.innerHTML = `<b>${g.donemEtiketi(d, true)}</b>${satirlar}`;
    imlec.hidden = balon.hidden = false;
    const bw = balon.offsetWidth;
    balon.style.left = `${px + 12 + bw > rect.width ? px - 12 - bw : px + 12}px`;
    balon.style.top = `${Math.max(4, (e.clientY - rect.top) - 20)}px`;
  });
  kutu.addEventListener("mouseleave", () => { imlec.hidden = balon.hidden = true; });
}

// ---------------------------------------------------------------- indirme

function dosyaAdi(uzanti) {
  const kok = ($("baslik").value.trim() || "iktisat-lab").toLocaleLowerCase("tr")
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  return `${kok || "iktisat-lab"}.${uzanti}`;
}

function indir(blob, ad) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = ad;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  bildir(`${ad} indirildi.`);
}

function bildir(m, hata) { const el = $("indirMesaj"); el.className = "mesaj " + (hata ? "hata" : "tamam"); el.textContent = m; }

function svgIndir() { if (durum.sonCizim) indir(new Blob([fontluSvg(durum.sonCizim.svg)], { type: "image/svg+xml" }), dosyaAdi("svg")); }

// PNG, grafik her çizildiğinde arka planda hazırlanır. Tıklamada hazır dosya hemen indirilir;
// eşzamansız üretip sonra indirmek tarayıcıların "otomatik indirme" engeline takılıyordu.
let pngZamanlayici = null;
function pngHazirla() {
  clearTimeout(pngZamanlayici);
  durum.png = null;
  if (!durum.sonCizim) return;
  const cizim = durum.sonCizim;
  $("btnPng").disabled = true;
  $("btnPng").textContent = L("PNG hazırlanıyor…","Preparing PNG…");
  pngZamanlayici = setTimeout(async () => {
    try {
      const blob = await pngUret(cizim.svg);
      if (durum.sonCizim !== cizim) return;
      durum.png = blob;
      $("btnPng").disabled = false;
      $("btnPng").textContent = "PNG indir";
    } catch {
      if (durum.sonCizim !== cizim) return;
      $("btnPng").textContent = L("PNG kullanılamıyor","PNG unavailable");
      bildir(L("PNG oluşturulamadı. SVG indirmeyi dene.","Could not create PNG. Try downloading SVG."), true);
    }
  }, 250);
}

// Dışa aktarılan SVG başka bir yerde (PNG'ye çizilirken ya da Word'de) sayfanın yazı tiplerini göremez.
// Sayfanın <style>'ındaki Libre Franklin @font-face kurallarını (base64 gömülü) SVG'nin içine koyarız.
let gomuluFont = null;
function fontKurallari() {
  if (gomuluFont !== null) return gomuluFont;
  gomuluFont = "";
  for (const ss of document.styleSheets) {
    try {
      for (const r of ss.cssRules) if (r instanceof CSSFontFaceRule && /Libre Franklin|Lab Serif/.test(r.style.getPropertyValue("font-family"))) gomuluFont += r.cssText;
    } catch { /* erişilemeyen sayfa stili */ }
  }
  return gomuluFont;
}
function fontluSvg(svg) {
  const k = fontKurallari();
  return k ? svg.replace(/^<svg([^>]*)>/, (m) => `${m}<defs><style>${k}</style></defs>`) : svg;
}
function pngUret(svg) {
  const { W, H } = durum.sonCizim.yerlesim || { W: 960, H: 540 };
  return new Promise((tamam, hata) => {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas"); cv.width = W * 2; cv.height = H * 2;
      const ctx = cv.getContext("2d"); ctx.scale(2, 2); ctx.drawImage(img, 0, 0, W, H);
      cv.toBlob((b) => (b ? tamam(b) : hata(new Error("toBlob"))), "image/png");
    };
    img.onerror = hata;
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(fontluSvg(svg));
  });
}

function pngIndir() {
  if (durum.sonCizim && durum.png) indir(durum.png, dosyaAdi("png"));
}

function tabloMetni(ayirici, ondalikVirgul) {
  const ondalik = Number($("ondalikGoster").value);
  const gs = gorunenSeriler();
  const d = [...new Set(gs.flatMap((s) => s.seri.map((p) => p.donem)))].sort();
  const h = gs.map((s) => new Map(s.seri.map((p) => [p.donem, p.deger])));
  const bic = (v) => { if (v == null || !Number.isFinite(v)) return ""; const s = c.yuvarla(v, ondalik).toFixed(ondalik); return ondalikVirgul ? s.replace(".", ",") : s; };
  // Metin hücreleri: ayırıcı/satır sonu temizlenir; =, +, -, @ ile başlayan metin Excel'de formül
  // sayılmasın diye başına ' eklenir (CSV formül enjeksiyonu). Sayı hücreleri bu yoldan geçmez.
  const temiz = (s) => { const x = String(s).replace(/[\t\r\n]/g, " ").replace(/;/g, ",").trim(); return /^[=+\-@]/.test(x) ? "'" + x : x; };
  const baslikAd = (s) => (s.ad.includes(`(${s.birim})`) ? s.ad : `${s.ad} (${s.birim})`);
  const satirlar = [[L("Dönem","Period"), ...gs.map((s) => temiz(baslikAd(s)))].join(ayirici),...d.map((x) => [x, ...h.map((m) => bic(m.get(x)))].join(ayirici))];
  const kaynak = $("kaynak").value.trim();
  if (kaynak && kaynak !== "Kaynak:") satirlar.push("", temiz(kaynak));
  return satirlar.join("\r\n");
}

function csvIndir() {
  // Türkçe Excel: noktalı virgül ayırıcı, virgüllü ondalık, UTF-8 BOM
  indir(new Blob(["\ufeff" + tabloMetni(";", true)], { type: "text/csv;charset=utf-8" }), dosyaAdi("csv"));
}

async function kopyala() {
  try { await navigator.clipboard.writeText(tabloMetni("\t", true)); bildir(L("Tablo kopyalandı. Excel'e yapıştırabilirsin.","Table copied. You can paste it into Excel.")); }
  catch { bildir(L("Pano erişimi yok; CSV indirmeyi kullan.","No clipboard access; use CSV download."), true); }
}

// ---------------------------------------------------------------- yardımcılar, başlatma

function kac(s) { return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function kisalt(s, n) { return s.length > n ? s.slice(0, n - 1) + "…" : s; }

// Genel bakış kartları kullanıcının seçtiği dört göstergeden kurulur (Çalışma alanım → Göstergelerim).
const KART_KATEGORI = { tufe:L("Tüketici fiyatları","Consumer prices"), tufe_b:L("Çekirdek enflasyon","Core inflation"), tufe_c:L("Çekirdek enflasyon","Core inflation"), yiufe:L("Üretici fiyatları","Producer prices") };
function kartTanimi(kod, ad) {
  if (kod.startsWith("q")) {
    const i = +kod.slice(1), veriAd = ["GSYH","Hanehalkı tüketimi","HHKAOK tüketimi","Devlet tüketimi","Sabit sermaye yatırımı","İhracat","İthalat"][i];
    const isim = L(veriAd, ["GDP","Household consumption","NPISH consumption","Government consumption","Gross fixed capital formation","Exports","Imports"][i]);
    const seri = GSYH.filter(p=>p.ad===veriAd).sort((a,b)=>a.donem.localeCompare(b.donem));
    return [kod==="q0"?L("Reel büyüme","Real growth"):L("Reel harcama · zincirlenmiş hacim","Real expenditure · chain-linked volume"), ad||isim, seri, "makroPanel", L("Makro görünümü aç","Open macro view"), true];
  }
  const r = RESMI_SERILER.find(x=>x.id===kod);
  const seri = c.yillikDegisim(r.seri).filter(p=>p.deger!==null);
  if (kod.startsWith("hg")) return [L("Harcama grubu · TÜFE","Expenditure group · CPI"), ad||r.ad, seri, "kesit", L("Enflasyon görünümünü aç","Open inflation view"), false];
  return [KART_KATEGORI[kod], ad||kod, seri, kod==="tufe"?"bazPanel":kod==="yiufe"?"makroPanel":"istatPanel", kod==="tufe"?L("Baz etkisini incele","Explore base effect"):kod==="yiufe"?L("Makro görünümü aç","Open macro view"):L("İstatistikleri aç","Open statistics"), false];
}
let anaPano = null;
function anaSayfaKur(){
  let kartlar=["tufe","yiufe","tufe_c","q0"].map(k=>kartTanimi(k,{tufe:L("TÜFE","CPI"),yiufe:L("Yİ-ÜFE","D-PPI"),tufe_c:L("TÜFE C","CPI C"),q0:L("GSYH","GDP")}[k]));
  // TÜİK yazımı: fiyat oranları iki ondalık, GSYH büyüme manşeti tek ondalık (bültenle aynı görünsün).
  const fmt=(v,od=2)=>c.sayiBicimle(v,od), tarih=d=>g.donemEtiketi(d,true), ond=k=>k[5]?1:2;
  let secim=0, adet=60, nokta=0;
  const grafik=$("anaCiz");
  function git(id){
    if(id==="kesit"){$("btnKesit").click();return;}
    gorunumSec(false,true);
    document.querySelector(`[data-hesap="${id}"]`).click();
    window.scrollTo(0,0);
  }
  function kartlariCiz(){
  $("anaKart").innerHTML=kartlar.map(([ad,kod,seri,,,ceyrek],i)=>{
    const od=ceyrek?1:2, son=seri.at(-1), fark=c.yuvarla(c.yuvarla(son.deger,od)-c.yuvarla(seri.at(-2).deger,od),od);
    const veriler=seri.slice(-12).map(p=>p.deger);
    return `<button data-kart="${i}" aria-pressed="${i===secim}" title="${kac(ad+" · "+kod+(ceyrek?" · "+L("tam değer ","exact value ")+fmt(son.deger,4):""))}">
      <span>${kac(kisalt(kod,22))}<small>${tarih(son.donem)}</small></span>
      <strong>${L("%"+fmt(son.deger,od),fmt(son.deger,od)+"%")}</strong>${miniGrafik(Array(12-veriler.length).fill(null).concat(veriler))}
      <small>${fark>0?"↑":fark<0?"↓":"="} ${fmt(Math.abs(fark),od)} ${L(`puan · önceki ${ceyrek?"çeyreğe":"aya"} göre`,`pts · vs previous ${ceyrek?"quarter":"month"}`)}</small></button>`;
  }).join("");
  const fiyatK=kartlar.find(k=>!k[5]), hacimK=kartlar.find(k=>k[5]);
  $("anaKaynak").textContent=L("Kaynak: TÜİK · ","Source: TurkStat · ")+[fiyatK&&`${ayTam(fiyatK[2].at(-1).donem)} ${L("fiyat endeksleri","price indices")}`,hacimK&&`${tarih(hacimK[2].at(-1).donem)} ${L("GSYH, zincirlenmiş hacim","GDP, chain-linked volume")}`].filter(Boolean).join(L(" ve "," and "))+L(" · Yıllık değişim"," · Annual change");
  }
  function ciz(){
    const [ad,kod,seri,,link]=kartlar[secim];
    const veri=seri.slice(-adet), n=veri.length;
    const dar=grafik.clientWidth<500;
    const w=Math.max(290,grafik.clientWidth), h=dar?224:266, sol=44, sag=w-14, alt=h-32;
    const v=veri.map(p=>p.deger), e=g.yEkseni(Math.min(...v),Math.max(...v));
    const x=i=>sol+(sag-sol)*i/(n-1), y=t=>alt-(alt-12)*(t-e.alt)/(e.ust-e.alt);
    const d=veri.map((p,i)=>`${i?"L":"M"}${x(i)},${y(p.deger)}`).join(" ");
    const isaret=dar?3:6;
    $("anaAd").textContent=ad+" · "+kod;
    $("anaDonem").textContent=tarih(veri[0].donem)+" – "+tarih(veri.at(-1).donem);
    $("anaDetay").textContent=link+" →";
    grafik.innerHTML=`<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">
      <defs><linearGradient id="anaAlan" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${g.PALET[0]}" stop-opacity=".2"/><stop offset="1" stop-color="${g.PALET[0]}" stop-opacity="0"/></linearGradient></defs>
      ${e.ticks.map(t=>`<path d="M${sol} ${y(t)}H${sag}" stroke="var(--sinir)"/><text x="${sol-9}" y="${y(t)+4}" text-anchor="end">${c.sayiBicimle(t,e.ondalik)}</text>`).join("")}
      ${Array.from({length:isaret},(_,i)=>{
        const j=Math.round(i*(n-1)/(isaret-1));
        return `<text x="${x(j)}" y="${h-6}" text-anchor="${i===0?"start":i===isaret-1?"end":"middle"}">${g.donemEtiketi(veri[j].donem)}</text>`;
      }).join("")}
      <path d="${d} V${alt} H${sol}Z" fill="url(#anaAlan)"/>
      <path d="${d}" fill="none" stroke="${g.PALET[0]}" stroke-width="2.7" stroke-linejoin="round"/>
      <line id="anaDik" y1="10" y2="${alt}" stroke="var(--soluk)" stroke-dasharray="3 4"/>
      <circle id="anaNokta" r="5" fill="${g.PALET[0]}" stroke="var(--sayfa)" stroke-width="2"/></svg>`;
    function goster(j){
      nokta=Math.max(0,Math.min(n-1,j));
      const p=veri[nokta];
      const od=ond(kartlar[secim]);
      $("anaDeger").innerHTML=`<b>${L("%"+fmt(p.deger,od),fmt(p.deger,od)+"%")}</b> ${tarih(p.donem)} · ${L("Yıllık değişim","Annual change")}`;
      $("anaNokta").setAttribute("cx",x(nokta));
      $("anaNokta").setAttribute("cy",y(p.deger));
      for(const a of ["x1","x2"]) $("anaDik").setAttribute(a,x(nokta));
    }
    goster(n-1);
    grafik.onpointermove=ev=>goster(Math.round((ev.clientX-grafik.getBoundingClientRect().left-sol)*(n-1)/(sag-sol)));
    grafik.onpointerleave=()=>goster(n-1);
    grafik.onkeydown=ev=>{
      if(["ArrowLeft","ArrowRight"].includes(ev.key)){ev.preventDefault();goster(nokta+(ev.key==="ArrowLeft"?-1:1));}
    };
  }
  function sec(i){
    secim=i;
    for(const b of $("anaKart").children) b.ariaPressed=String(+b.dataset.kart===i);
    const ceyrek=kartlar[i][5];
    const sure=ceyrek?[[4,L("4 Ç","4 Q")],[8,L("8 Ç","8 Q")],[0,L("Tümü","All")]]:[[12,L("1 yıl","1 year")],[60,L("5 yıl","5 years")],[120,L("10 yıl","10 years")]];
    adet=ceyrek?0:60;
    $("anaSure").innerHTML=sure.map(([k,ad])=>`<button data-sure="${k}" aria-pressed="${adet===k}">${ad}</button>`).join("");
    ciz();
  }
  $("anaSure").onclick=e=>{
    const b=e.target.closest("[data-sure]");
    if(!b)return;
    adet=Number(b.dataset.sure);
    for(const n of $("anaSure").children)n.ariaPressed=String(b===n);
    ciz();
  };
  $("anaKart").onclick=e=>{const b=e.target.closest("[data-kart]");if(b)sec(+b.dataset.kart);};
  $("anaDetay").onclick=()=>git(kartlar[secim][3]);
  for(const b of document.querySelectorAll("[data-arac]"))b.onclick=()=>git(b.dataset.arac);
  $("veriAc").onclick=()=>{
    $("btnAtolye").click();
    if(document.documentElement.classList.contains("dar"))$("daralt").click();
    if(matchMedia("(max-width:960px)").matches && !$("alet").classList.contains("acik"))$("panelAc").click();
  };
  $("imza").onclick=()=>$("btnAna").click();
  $("btnAna").onclick=()=>{gorunumSec(false,false,true);window.scrollTo(0,0);ciz();};
  new ResizeObserver(()=>{if(!$("ana").hidden)ciz();}).observe(grafik);
  kartlariCiz();
  sec(0);
  anaPano=(panom,adlar)=>{
    try { kartlar=panom.map(k=>kartTanimi(k,adlar?.get(k))); }
    catch { return; }
    secim=0; kartlariCiz(); sec(0);
  };
}
function gorunumSec(kesit, analiz = false, ana = false, lab=false) {
  $("laboratuvar").hidden=!lab;
  $("btnLab").ariaPressed=String(lab);
  $("ana").hidden=!ana;
  $("calisma").hidden=ana||lab;
  $("btnAna").ariaPressed=String(ana);
  $("analiz").hidden = !analiz;
  $("btnAnaliz").ariaPressed = String(analiz);
  $("kesit").hidden = !kesit;
  $("btnKesit").ariaPressed = String(kesit);
  $("btnAtolye").ariaPressed = String(!kesit && !analiz && !ana && !lab);
}

// Her satır aynı aya ve aynı ufka ait. Karşılaştırma yuvarlamadan önce yapılır.
function kesitHazirla(tur) {
  const hesap = tur === "aylik" ? c.aylikDegisim : c.yillikDegisim;
  const [genel, ...gruplar] = RESMI_PAKETLER.gruplar.ids.map((id, i) => {
    const r = RESMI_SERILER.find(s => s.id === id);
    return { i, ad: GRUP_KISA[id], tam: r.ad, oran: new Map(hesap(r.seri).map(p => [p.donem, p.deger])) };
  });
  const aylar = new Map();
  for (const [ay, oran] of genel.oran) {
    if (!Number.isFinite(oran) || gruplar.some(s => !Number.isFinite(s.oran.get(ay)))) continue;
    const liste = gruplar.map(({i, ad, tam, oran: h}) => ({i, ad, tam, deger: h.get(ay), fark: h.get(ay) - oran}))
      .sort((a,b) => b.deger - a.deger);
    aylar.set(ay, { oran, liste, ust: liste.filter(s => s.fark > 0).length, medyan: liste[Math.floor(liste.length / 2)].deger });
  }
  return aylar;
}

let kesitVeri;
function kesitKur() {
  const sec = $("kesitAy"), eski = sec.value;
  kesitVeri = kesitHazirla($("kesitTur").value);
  sec.innerHTML = [...kesitVeri.keys()].reverse().map(d => `<option value="${d}">${ayTam(d)}</option>`).join("");
  if (kesitVeri.has(eski)) sec.value = eski;
  kesitCiz();
}
let artan = false;
function miniGrafik(dizi) {
  const dolu = dizi.filter(Number.isFinite);
  if (!dolu.length) return "";
  const min = Math.min(...dolu), max = Math.max(...dolu);
  const y = v => max === min ? 17 : 31 - 28 * (v-min)/(max-min);
  const yol = dizi.map((v,i) => Number.isFinite(v) ? `${Number.isFinite(dizi[i-1]) ? "L" : "M"}${i*9} ${y(v).toFixed(2)}` : "").join("");
  return `<svg class="iz" viewBox="-4 -2 107 38" aria-hidden="true">
    ${dolu.length === dizi.length ? `<path d="${yol} L99 34 H0Z" fill="currentColor" opacity=".09"/>` : ""}
    <path d="${yol}" stroke="currentColor" stroke-linejoin="round" stroke-width="2" fill="none"/>
    ${Number.isFinite(dizi.at(-1)) ? `<circle cx="99" cy="${y(dizi.at(-1))}" r="2.8" fill="currentColor"/>` : ""}</svg>`;
}
function kartlar(seri, liste) {
  const kart = (ad, alan) => {
    const v = seri[11][alan], grup = alan==="ust";
    const fark = seri[10] ? c.yuvarla(v-seri[10][alan],2) : null;
    const etiket = fark === null ? L("Önceki ay yok","No previous month") : fark === 0 ? L("Önceki ayla aynı","Same as previous month") :
      `${fark > 0 ? "↑" : "↓"} ${grup ? Math.abs(fark)+L(" grup"," groups") : c.sayiBicimle(Math.abs(fark),2)+L(" puan"," pts")} · ${L("önceki aya göre","vs previous month")}`;
    return `<div>${ad}<b>${grup ? `${v} <em>/ ${liste.length} ${L("grup","groups")}</em>` : L("%"+c.sayiBicimle(v,2),c.sayiBicimle(v,2)+"%")}</b>${miniGrafik(seri.map(s=>s?.[alan]))}<small>${etiket}</small></div>`;
  };
  return kart(L("Genel TÜFE","Headline CPI"),"oran") + kart(L("Grup medyanı","Group median"),"medyan") + kart(L("Genelin üzerinde","Above headline"),"ust");
}
function kesitCiz() {
  const { liste } = kesitVeri.get($("kesitAy").value);
  const yuzde = v => L("%" + c.sayiBicimle(v, 2), c.sayiBicimle(v, 2) + "%");
  const olcek = Math.max(...liste.map(s => Math.abs(s.fark))) || 1;
  const seri = Array.from({length:12}, (_,i)=>kesitVeri.get(c.ayEkle($("kesitAy").value,i-11)));
  $("kesitOzet").innerHTML = kartlar(seri,liste);
  $("kesitListe").innerHTML = (artan ? [...liste].reverse() : liste).map(s => {
    const w = Math.abs(s.fark) / olcek * 50;
    const fark = c.yuvarla(s.fark, 2);
    return `<button class="kesit-satir" data-grup="${s.i}" title="${kac(s.tam)} · ${L("Genel TÜFE ile karşılaştır","Compare with headline CPI")}">
      <span>${kac(s.ad)}</span>${miniGrafik(seri.map(k=>k?.liste.find(x=>x.i===s.i)?.deger))}<span class="eksen" aria-hidden="true"><i style="left:${s.fark < 0 ? 50-w : 50}%;width:${w}%;background:${g.PALET[s.fark < 0 ? 1 : 0]}"></i></span>
      <span>${fark > 0 ? "+" : ""}${c.sayiBicimle(fark,2)}</span><b>${yuzde(s.deger)}</b></button>`;
  }).join("");
  $("kesitKaynak").textContent = L("Kaynak: ","Source: ") + RESMI_PAKETLER.gruplar.kaynakKisa + L(". Hesaplar yuvarlama öncesi değerlerle yapılır.",". Calculations use unrounded values.");
  $("kesitMesaj").textContent = "";
}
function kesitMetni() {
  const ay = $("kesitAy").value, { oran, liste } = kesitVeri.get(ay);
  const bic = v => c.yuvarla(v, 2).toFixed(2).replace(".", ",");
  return [[L("Dönem","Period"), L("Seri","Series"), $("kesitTur").value === "aylik" ? L("Aylık (%)","Monthly (%)") : L("Yıllık (%)","Annual (%)"), L("Genel TÜFE’den fark (puan)","Difference from headline CPI (pts)")],
    [ay, YERLESIK_TUFE.ad, bic(oran), "0,00"], ...(artan ? [...liste].reverse() : liste).map(s => [ay, s.tam, bic(s.deger), bic(s.fark)]),
    [], [$("kesitKaynak").textContent]].map(r => r.join("\t")).join("\r\n");
}
function kesitAc(i) {
  const ay = $("kesitAy").value, tur = $("kesitTur").value;
  const grup = kesitVeri.get(ay).liste.find(s => s.i === i);
  if (($("girdi").value.trim() || durum.grafik.length || $("baslik").value.trim()) &&
      !confirm(L("Mevcut tablo ve grafik bu karşılaştırmayla değiştirilecek. Devam edilsin mi?","The current table and chart will be replaced by this comparison. Continue?"))) return;
  ornekTemizle();
  $("ornekNot").hidden = true;
  resmiSeriYukle("gruplar");
  $("baslik").value = L(`${grup.ad} ve genel TÜFE`,`${grup.ad} and headline CPI`);
  for (const k of [0,i]) {
    $("seriSec").value = String(k);
    islemUygula(tur);
  }
  $("altBaslik").value = tur === "aylik" ? L("Aylık değişim (%)","Monthly change (%)") : L("Yıllık değişim (%)","Annual change (%)");
  const bas = c.donemEkle(ay, -23);
  $("basD").value = tumDonemler().find(d => d >= bas);
  $("sonD").value = ay;
  $("islemMesaj").textContent = ayTam(ay) + L(" dönemine kadar karşılaştırma hazır.",": comparison ready up to this month.");
  ciz();
  if (!kaynakOtomatikMi()) {
    $("kaynakUyari").textContent = L("Özel kaynak satırın korundu. Bu karşılaştırmanın kaynağı ","Your custom source line was kept. The source of this comparison is ") + RESMI_PAKETLER.gruplar.kaynakKisa + ".";
    $("kaynakUyari").hidden = false;
  }
  $("kagit").scrollIntoView({block:"center"});
}

function kaliteHtml(seriler) {
  const satirlar = seriler.map(s=>{
    const eksik=c.eksikAylar(s.seri), fark=c.siraDisi(s.seri);
    const liste=d=>d.length ? `${d.length} (${d.slice(0,4).map(x=>g.donemEtiketi(x,true)).join(", ")}${d.length>4?"…":""})` : "0";
    return `<li><b>${kac(s.ad)}</b><br>${L("Eksik dönem","Missing periods")} · ${liste(eksik)}<br>${L("Sıra dışı fark","Unusual change")} · ${fark===null?L("Yetersiz veri","Insufficient data"):liste(fark)}</li>`;
  });
  return `<details class="kalite"><summary>${L("Veri kalite kontrolü","Data quality check")}</summary><p>${L("Her dönem, kendisi dahil son 24 dönemde en az 8 geçerli fark varsa taranır. Sınırlar alt ve üst çeyrekten 1,5 çeyrekler arası aralık uzaklıktadır. İşaretler kontrol önerisidir. Mevsimsellik ve gerçek sıçramalar da işaretlenebilir. Veri değiştirilmez.","Each period is screened if the last 24 periods, itself included, contain at least 8 valid changes. Limits lie 1.5 interquartile ranges beyond the lower and upper quartiles. Flags are suggestions to check; seasonality and genuine jumps may also be flagged. Data are not changed.")}</p><ul>${satirlar.join("")}</ul></details>`;
}

function kalipKur() {
  const anahtar="seri-duzen-v1", sec=$("kalipSec"), not=$("kalipNot");
  const alanlar=["baslik","altBaslik","tur","sablon","ondalikGoster"];
  let liste=[];
  try {
    const kayit=JSON.parse(localStorage.getItem(anahtar));
    if(Array.isArray(kayit)) liste=kayit.filter(k=>k && typeof k.ad==="string" && k.alanlar);
  } catch {}
  function yenile(i=0) {
    sec.replaceChildren(...liste.map((k,j)=>new Option(k.ad,String(j))));
    if(liste.length) sec.selectedIndex=i;
    sec.disabled=$("kalipUygula").disabled=$("kalipSil").disabled=!liste.length;
  }
  function yaz(yeni,i,mesaj) {
    try { localStorage.setItem(anahtar,JSON.stringify(yeni)); }
    catch { not.textContent=L("Tarayıcıya kaydedilemedi.","Could not save to the browser."); return; }
    liste=yeni; yenile(i); not.textContent=mesaj;
  }
  $("kalipKaydet").onclick=()=>{
    const ad=$("kalipAd").value.trim();
    if(!ad || !durum.grafik.length) { not.textContent=L("Önce grafik oluştur ve düzen adı gir.","Create a chart and enter a layout name first."); return; }
    const eski=liste.findIndex(k=>k.ad===ad);
    if(eski>=0 && !confirm(L("Aynı adlı düzen güncellensin mi?","Update the layout with the same name?"))) return;
    const d=tumDonemler(), bas=$("basD").value, son=$("sonD").value;
    const adet=bas===d[0] && son===d.at(-1) ? 0 : c.donemFarki(bas,son)+1;
    const yeni=liste.slice(), i=eski<0 ? yeni.length : eski;
    yeni[i]={ad,adet,ceyrek:ceyreklik(durum.grafik[0]),alanlar:Object.fromEntries(alanlar.map(id=>[id,$(id).value]))};
    yaz(yeni,i,L("Düzen kaydedildi.","Layout saved."));
  };
  $("kalipSil").onclick=()=>{
    const i=sec.selectedIndex;
    if(i>=0 && confirm(L("Seçili düzen silinsin mi?","Delete the selected layout?"))) yaz(liste.filter((_,j)=>j!==i),0,L("Düzen silindi.","Layout deleted."));
  };
  $("kalipUygula").onclick=()=>{
    const k=liste[sec.selectedIndex];
    if(!durum.grafik.length || k.ceyrek!==ceyreklik(durum.grafik[0])) { not.textContent=L("Aynı sıklıkta bir grafik oluştur.","Create a chart with the same frequency."); return; }
    if(k.alanlar.tur==="cubuk" && durum.grafik.length>1) { not.textContent=L("Sütun düzeni tek seri gerektirir.","A column layout needs a single series."); return; }
    for(const id of alanlar) $(id).value=k.alanlar[id];
    sonAylar(k.adet*(k.ceyrek?3:1));
    not.textContent=L("Uygulandı. Başlık ve birimi kontrol et.","Applied. Check the title and unit.");
  };
  yenile();
}
function bastanBasla() {
  if (!confirm(L("Tablo, grafik, senaryolar ve faiz girdileri silinecek. Kayıtlı grafik düzenleri korunacak. Baştan başlamak istiyor musun?","The table, chart, scenarios and interest inputs will be deleted. Saved chart layouts are kept. Start over?"))) return;
  clearTimeout(kayitZamanlayici);
  kayitZamanlayici = null;
  try { localStorage.removeItem(OTURUM_ANAHTARI); localStorage.removeItem("seri-analiz-v1"); } catch {
    alert(L("Tarayıcı kayıtlarına erişilemedi. Kayıtlı çalışmanın silindiği doğrulanamadı.","Browser storage unavailable. Could not confirm the saved work was deleted."));
  }
  history.scrollRestoration = "manual";
  location.reload();
}

function baslat() {
  $("btnBastan").onclick = bastanBasla;
  window.addEventListener("pagehide", () => { if (kayitZamanlayici !== null) oturumuYaz(); });
  const kok = document.documentElement;
  function temaSec(koyu) {
    kok.classList.toggle("koyu", koyu);
    $("tema").ariaPressed = String(koyu);
    $("tema").title = (koyu ? L("Açık","Light") : L("Koyu","Dark")) + L(" tema (T)"," theme (T)");
    try { localStorage.setItem("seri-tema",koyu?"koyu":"acik"); } catch {}
  }
  try { temaSec(localStorage.getItem("seri-tema")==="koyu"); } catch {}
  $("tema").onclick = () => temaSec(!kok.classList.contains("koyu"));
  $("daralt").onclick = () => $("daralt").setAttribute("aria-expanded",String(!kok.classList.toggle("dar")));
  function tamDurum() {
    $("tam").ariaPressed = String(!!document.fullscreenElement || kok.classList.contains("odak"));
  }
  document.addEventListener("fullscreenchange",tamDurum);
  $("tam").onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (kok.classList.contains("odak")) kok.classList.remove("odak");
    else try { await kok.requestFullscreen(); } catch { kok.classList.add("odak"); }
    tamDurum();
  };
  document.addEventListener("keydown",e=>{
    if(e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.target.closest("input,textarea,select,[contenteditable]")) return;
    const id = ({f:"tam",t:"tema",0:"btnAna",1:"btnKesit",2:"btnAtolye",3:"btnAnaliz",4:"btnLab",5:"btnModelGit",6:"btnSoz"})[e.key];
    if(id) $(id).click();
    if(e.key==="Escape"){ kok.classList.remove("odak"); tamDurum(); }
  });
  $("sirala").onclick = () => {
    artan = !artan;
    $("sirala").textContent = artan ? L("Düşükten yükseğe ↑","Low to high ↑") : L("Yüksekten düşüğe ↓","High to low ↓");
    kesitCiz();
  };
  $("panelAc").onclick = () => {
    const acik = $("alet").classList.toggle("acik");
    $("panelAc").setAttribute("aria-expanded", String(acik));
    $("panelAc").textContent = acik ? L("Araçları kapat","Close tools") : L("Veri ve hesaplama","Data and calculation");
  };
  $("buyut").onclick = () => {
    const buyuk = $("kagit").classList.toggle("buyuk");
    $("buyut").ariaPressed = String(buyuk);
    $("buyut").textContent = buyuk ? L("Ekrana sığdır","Fit to screen") : L("Grafiği büyüt","Enlarge chart");
    if (buyuk) $("kagit").scrollLeft = $("kagit").scrollWidth;
  };
  anaSayfaKur();
  const bosTablo=[];
  const lab=labKur({
    okunan:()=>durum.okunan?.seriler||bosTablo,
    veriAc:()=>{$("veriAc").click();$("girdi").focus();},
    atolye:r=>{
      if(durum.grafik.length&&!confirm(L("Karşılaştırma mevcut grafiğin yerini alacak. Girdi tablon korunacak. Devam edilsin mi?","The comparison will replace the current chart. Your input table is kept. Continue?")))return;
      durum.grafik=r.liste;
      $("baslik").value=kisalt(r.baslik,65);
      $("altBaslik").value=r.alt;
      $("tur").value="cizgi";
      if(kaynakOtomatikMi())kaynakYaz(L("Kaynak: ","Source: ")+r.kaynak);
      else if(!($("kaynak").value.includes(r.kaynak)))$("kaynak").value+=" · "+r.kaynak;
      $("ornekNot").hidden=true;
      gorunumSec(false);
      listeyiCiz();donemAraliginiKur(false);ciz();
      window.scrollTo(0,0);
    }
  });
  const yayin=yayinKur(fontluSvg);
  $("labYayin").onclick=()=>yayin(lab.cikti());
  $("btnYayin").onclick=()=>{
    const liste=gorunenSeriler();
    if(!liste.length)return;
    const baslik=$("baslik").value.trim()||liste.map(s=>s.etiket).join(" · ");
    const donem=g.donemEtiketi($("basD").value,true)+" – "+g.donemEtiketi($("sonD").value,true);
    yayin({liste,baslik,tur:$("tur").value,alt:[$("altBaslik").value.trim().replace(" · "+donem,"")||liste[0].birim,donem].filter(Boolean).join(" · "),kaynak:$("kaynak").value,
      not:[...new Set(durum.grafik.map(s=>s.formul).filter(Boolean))].join(" · ")});
  };
  function labAc(paket){
    gorunumSec(false,false,false,true);
    lab.ac(paket);
    window.scrollTo(0,0);
  }
  $("btnLab").onclick=()=>labAc();
  $("btnModelGit").onclick=()=>{labAc();lab.mod(true);};
  $("btnTabloLab").onclick=()=>labAc("tablo");
  kesitKur();
  kalipKur();
  istYenile = analizKur(()=>durum.okunan?.seriler || []);
  sozlukKur();
  // Dil düğmesi: derleme hedef dosyayı data-hedef'e yazar; kaynakta (testlerde) gizli kalır.
  const dilBtn = $("btnDil");
  if (dilBtn?.dataset.hedef) {
    dilBtn.title = dilBtn.ariaLabel = L("English version", "Türkçe sürüm");
    dilBtn.onclick = () => { try { oturumuKaydet(); } catch {} location.href = dilBtn.dataset.hedef; };
  }
  // Çalışma alanım: adlandırılmış çalışmalar, favoriler, gösterge panosu (depo.js biçimi).
  const analizAlanlari=()=>[...document.querySelectorAll("#yolPanel input, #faizPanel input")];
  const aktifSayfa=()=>!$("ana").hidden?"ana":!$("laboratuvar").hidden?"lab":!$("analiz").hidden?"analiz":!$("kesit").hidden?"kesit":"atolye";
  alanKur({
    al:()=>{
      const sayfa=aktifSayfa();
      return {sayfa,oturum:oturumNesnesi(),lab:sayfa==="lab"?lab.kayit():null,
        analiz:Object.fromEntries(analizAlanlari().filter(a=>a.value.trim()).map(a=>[a.id,a.value])),surumAy:YERLESIK_TUFE.son};
    },
    ac:k=>{
      oturumUygula(k.oturum);
      const alanlar=analizAlanlari();
      for(const a of alanlar)a.value=k.analiz[a.id]??"";
      alanlar[0]?.dispatchEvent(new Event("input",{bubbles:true}));
      oturumuKaydet();
      if(k.sayfa==="lab"){labAc();lab.yukle(k.lab);}
      else $({ana:"btnAna",atolye:"btnAtolye",analiz:"btnAnaliz",kesit:"btnKesit"}[k.sayfa]).click();
      const not=$("oturumNot");
      not.textContent=L(`“${k.ad}” çalışması açıldı.`,`Opened study “${k.ad}”.`);
      not.hidden=k.sayfa!=="atolye";
    },
    pano:(panom,adlar)=>anaPano?.(panom,adlar)
  });

  $("btnVeriIstatistik").onclick = () => {
    gorunumSec(false,true);
    $("istKaynak").value="tablo";
    document.querySelector('[data-hesap="istatPanel"]').click();
    $("istatPanel").scrollIntoView({block:"start"});
  };
  $("btnAnaliz").onclick = () => { gorunumSec(false,true); istYenile(); window.scrollTo(0,0); };
  $("btnKesit").onclick = () => {gorunumSec(true);window.scrollTo(0,0);};
  $("btnAtolye").onclick = () => {gorunumSec(false);window.scrollTo(0,0);};
  $("kesitAy").onchange = kesitCiz;
  $("kesitTur").onchange = kesitKur;
  $("kesitListe").onclick = e => {
    const b = e.target.closest("[data-grup]");
    if (b) kesitAc(Number(b.dataset.grup));
  };
  $("kesitKopya").onclick = async () => {
    try { await navigator.clipboard.writeText(kesitMetni()); $("kesitMesaj").textContent = L("Kopyalandı.","Copied."); }
    catch { $("kesitMesaj").textContent = L("Panoya erişilemedi. Tabloyu seçip kopyala.","Clipboard unavailable. Select the table and copy it."); }
  };
  $("btnOku").addEventListener("click", oku);
  $("btnResmiYukle").addEventListener("click", () => resmiSeriYukle());
  $("ondalik").addEventListener("change", () => { if (durum.okunan) oku(); });
  raporKur();
  dosyaKur((metin,excel)=>{
    if(excel){
      const kontrol=c.tabloOku(metin,"nokta");
      if(!kontrol.seriler.some(s=>s.seri.some(p=>p.deger!==null)))
        throw new Error(L("İlk sütunda dönem ve yanında sayısal seri bulunamadı. Sayfa ile başlangıç satırını kontrol et.","No periods in the first column with numeric series beside them. Check the sheet and start row."));
    }
    if (kaynakOtomatikMi() && !durum.grafik.length) kaynakYaz("");
    $("girdi").value=metin;
    $("ondalik").value=excel?"nokta":"otomatik";
    durum.kaynakOrnek=false;
    oku();
    oturumuKaydet();
  });
  $("seriSec").addEventListener("change", parametreleriKur);
  $("islem").addEventListener("change", parametreleriKur);
  $("btnHesapla").addEventListener("click", hesapla);
  for (const id of ["baslik", "altBaslik", "kaynak"]) $(id).addEventListener("input", ciz);
  for (const id of ["sablon", "tur", "basD", "sonD", "ondalikGoster"]) $(id).addEventListener("change", ciz);
  document.querySelectorAll("[data-aralik]").forEach((b) => b.addEventListener("click", () => sonAylar(Number(b.dataset.aralik))));
  $("btnKunye").onclick = () => {
    $("btnKunye").ariaExpanded = String($("kunye").hidden);
    kunyeyiCiz();
  };
  $("btnPng").addEventListener("click", pngIndir);
  $("btnSvg").addEventListener("click", svgIndir);
  $("btnCsv").addEventListener("click", csvIndir);
  $("btnKopya").addEventListener("click", kopyala);
  $("btnCumle").addEventListener("click", cumleyiKopyala);
  $("girdi").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); oku(); } });
  document.querySelectorAll("[data-hizli]").forEach((b) => b.addEventListener("click", () => {
    $("islem").value = b.dataset.hizli; parametreleriKur(); hesapla();
  }));
  $("grafik").innerHTML = BOS_SAYFA();
  $("girdi").addEventListener("input", () => { girdiDegisti(); oturumuKaydet(); });
  $("birim").addEventListener("input", oturumuKaydet);
  document.querySelector("[data-ornekler]").innerHTML = ornekListesi(false);
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ornek]");
    if (b && ((!$("girdi").value.trim() && !durum.grafik.length) || confirm(L("Örnek, mevcut tablo ve grafiğin yerine geçecek. Devam edilsin mi?","The example will replace the current table and chart. Continue?")))) ornekCalistir(b.dataset.ornek);
  });
  $("btnRehber").addEventListener("click", () => {
    const r = $("rehber"); r.open = true;
    r.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  });
  imlecKur();
  if (oturumuGeriYukle()) { gorunumSec(false); $("rehber").open = false; }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", baslat); else baslat();
