// Seri Atölyesi — hesap çekirdeği (aylık ve çeyreklik seriler)
//
// Kurallar:
// - Seri = [{ donem: "YYYY-MM" | "YYYY-Qn", deger: number|null }, ...]. Sıra önemsizdir; dönemler
//   tarih aritmetiğiyle bulunur (dizi sırasına göre değil). Böylece eksik ay olan bir
//   seride "12 ay önce" yanlış aya kaymaz.
// - Hesap için gereken veri yoksa sonuç null olur, ASLA 0 olmaz.
// - Hesaplar yuvarlanmamış değerle yapılır. Yuvarlama yalnız gösterimde (yuvarla()).
// - Her formülün tanımı ve kaynağı YONTEM.md'de; numaralar (F1, F2...) oraya bağlanır.
import { t as L } from "./dil.js";

// ---------------------------------------------------------------- dönem yardımcıları

export function donemNormalize(yil, ay, siklik = "ay") {
  if (siklik === "ceyrek") {
    if (!Number.isInteger(yil) || !Number.isInteger(ay) || ay < 1 || ay > 4) return null;
    return `${String(yil).padStart(4, "0")}-Q${ay}`;
  }
  if (!Number.isInteger(yil) || !Number.isInteger(ay) || ay < 1 || ay > 12) return null;
  return `${String(yil).padStart(4, "0")}-${String(ay).padStart(2, "0")}`;
}

export function donemParcala(donem) {
  const q = /^(\d{4})-Q([1-4])$/.exec(donem);
  if (q) return { yil: Number(q[1]), ceyrek: Number(q[2]) };
  const m = /^(\d{4})-(\d{2})$/.exec(donem);
  if (!m || +m[2] < 1 || +m[2] > 12) throw new Error(L(`Geçersiz dönem: ${donem}`,`Invalid period: ${donem}`));
  return { yil: Number(m[1]), ay: Number(m[2]) };
}

/** donem'e n dönem ekler (aylık çağrılar değişmez, n negatif olabilir). */
export function ayEkle(donem, n) {
  return donemEkle(donem, n);
}

/** Dönemin sıklığında n adım ekler. ayEkle aylık çağrılar için korunur. */
export function donemEkle(donem, n) {
  if (!Number.isInteger(n)) throw new Error(L("Dönem adımı tam sayı olmalı","Period step must be a whole number"));
  const { yil, ay, ceyrek } = donemParcala(donem);
  const k = ceyrek ? 4 : 12, toplam = yil * k + (ceyrek || ay) - 1 + n;
  return donemNormalize(Math.floor(toplam / k), (toplam % k + k) % k + 1, ceyrek ? "ceyrek" : "ay");
}

export function donemFarki(a, b) {
  const x = donemParcala(a), y = donemParcala(b);
  if (Boolean(x.ceyrek) !== Boolean(y.ceyrek)) throw new Error(L("Aylık ve çeyreklik dönemler karşılaştırılamaz.","Monthly and quarterly periods cannot be compared."));
  return (y.yil - x.yil) * (x.ceyrek ? 4 : 12) + (y.ceyrek || y.ay) - (x.ceyrek || x.ay);
}

/** Eski dizi API'sini korur. Sıklık kanonik dönemlerden çıkarılır. */
export function seriSikligi(seri) {
  const turler = new Set(seri.map((p) => donemParcala(p.donem).ceyrek ? "ceyrek" : "ay"));
  if (turler.size > 1) throw new Error(L("Aylık ve çeyreklik dönemler aynı seride olamaz.","Monthly and quarterly periods cannot be in the same series."));
  return turler.values().next().value || "ay";
}

function yilUzunlugu(seri) {
  return seriSikligi(seri) === "ceyrek" ? 4 : 12;
}

function haritala(seri) {
  seriSikligi(seri);
  const h = new Map();
  for (const { donem, deger } of seri) {
    if (h.has(donem)) throw new Error(L(`Aynı dönem iki kez var: ${donem}`,`Duplicate period: ${donem}`));
    h.set(donem, gecerli(deger) ? deger : null);
  }
  return h;
}

function gecerli(x) {
  return typeof x === "number" && Number.isFinite(x);
}

function sirala(seri) {
  return [...seri].sort((a, b) => (a.donem < b.donem ? -1 : a.donem > b.donem ? 1 : 0));
}

/** Her dönem için f(donem, harita) uygular; sıralı yeni seri döner. */
function donustur(seri, f) {
  const h = haritala(seri);
  return sirala(seri).map(({ donem }) => {
    const v = f(donem, h);
    return { donem, deger: gecerli(v) ? v : null };
  });
}

// Payda sıfır ya da negatifse yüzde değişim tanımsızdır (−100'den −50'ye iyileşme "−%50" çıkardı):
// sonuç boş kalır. Cari denge, bütçe dengesi gibi işaret değiştiren serilerde düzey farkı kullanılmalı.
function oran(pay, payda) {
  if (!gecerli(pay) || !gecerli(payda) || payda <= 0) return null;
  return (pay / payda - 1) * 100;
}

function ortalama(h, donemler) {
  let t = 0;
  for (const d of donemler) {
    const v = h.get(d);
    if (!gecerli(v)) return null; // eksik ay varsa ortalama yok
    t += v;
  }
  return t / donemler.length;
}

function aralik(sonDonem, uzunluk) {
  // sonDonem dahil geriye doğru `uzunluk` dönem
  return Array.from({ length: uzunluk }, (_, i) => ayEkle(sonDonem, -(uzunluk - 1 - i)));
}

// ---------------------------------------------------------------- değişim oranları

/** F1 — Bir önceki ay/çeyreğe göre % değişim: (I_t / I_{t-1} − 1) × 100 */
export function aylikDegisim(seri) {
  return donustur(seri, (d, h) => oran(h.get(d), h.get(ayEkle(d, -1))));
}

/** F2 — Önceki yılın aynı dönemi. Aylıkta 12, çeyreklikte 4 dönem geri. */
export function yillikDegisim(seri) {
  const k = yilUzunlugu(seri);
  return donustur(seri, (d, h) => oran(h.get(d), h.get(ayEkle(d, -k))));
}

/** F3 — Önceki yılın son dönemi. Aylıkta Aralık, çeyreklikte Q4. */
export function aralikaGoreDegisim(seri) {
  const k = yilUzunlugu(seri), siklik = seriSikligi(seri);
  return donustur(seri, (d, h) => {
    const { yil } = donemParcala(d);
    return oran(h.get(d), h.get(donemNormalize(yil - 1, k, siklik)));
  });
}

/**
 * F4 — On iki aylık ortalamalara göre % değişim:
 * (ort(I_{t-11..t}) / ort(I_{t-23..t-12}) − 1) × 100. 24 ayın hepsi gerekir.
 * Çeyreklikte 4'er dönemlik iki pencere kullanılır, 8 çeyreğin tamamı gerekir.
 */
export function onIkiAylikOrtDegisim(seri) {
  const k = yilUzunlugu(seri);
  return donustur(seri, (d, h) =>
    oran(ortalama(h, aralik(d, k)), ortalama(h, aralik(ayEkle(d, -k), k)))
  );
}

/** F5 — Birikimli % değişim (başlangıç dönemine göre): (I_t / I_0 − 1) × 100 */
export function birikimliDegisim(seri, baslangic) {
  donemParcala(baslangic);
  const b = haritala(seri).get(baslangic);
  if (!gecerli(b) || b <= 0) throw new Error(L(`Başlangıç dönemi (${baslangic}) için seride pozitif değer yok`,`No positive value in the series for the start period (${baslangic})`));
  return donustur(seri, (d, h) => (d < baslangic ? null : oran(h.get(d), h.get(baslangic))));
}

// ---------------------------------------------------------------- endeks işlemleri

/**
 * Baz değerini bulur. baz = { yil: 2025 } → 12 ayın veya 4 çeyreğin tam ortalaması;
 * baz = { donem: "2025-12" } → o ayın değeri.
 */
export function bazDegeri(seri, baz) {
  const h = haritala(seri);
  if (baz && Number.isInteger(baz.yil)) {
    const k = yilUzunlugu(seri);
    return ortalama(h, aralik(donemNormalize(baz.yil, k, seriSikligi(seri)), k));
  }
  if (baz && typeof baz.donem === "string") {
    const v = h.get(baz.donem);
    return gecerli(v) ? v : null;
  }
  throw new Error(L("baz { yil } ya da { donem } olmalı","base must be { yil } or { donem }"));
}

/** F6 — Baz değiştirme: I'_t = I_t / B × 100. Oranlar (F1–F5) değişmez. */
export function bazDegistir(seri, baz) {
  const B = bazDegeri(seri, baz);
  if (!gecerli(B) || B <= 0) throw new Error(L("Baz dönemi için veri eksik ya da sıfır/negatif","Base period value is missing or zero/negative"));
  return donustur(seri, (d, h) => (gecerli(h.get(d)) ? (h.get(d) / B) * 100 : null));
}

/**
 * F7 — Reel değer (baz dönemi fiyatlarıyla): R_t = N_t × P_B / P_t
 * nominal: seri; fiyat: fiyat endeksi serisi (ör. TÜFE); baz: { yil } ya da { donem }.
 */
export function reelDeger(nominal, fiyat, baz) {
  const ns = seriSikligi(nominal), fs = seriSikligi(fiyat);
  if (ns === "ceyrek" && fs === "ay") fiyat = ceyregeCevir(fiyat, "ortalama");
  else if (ns !== fs && nominal.length && fiyat.length) throw new Error(L("Reel değer için fiyat endeksi serinin sıklığıyla eşleşmeli.","For real values the price index must match the series frequency."));
  const PB = bazDegeri(fiyat, baz);
  if (!gecerli(PB) || PB <= 0) throw new Error(L("Fiyat endeksinde baz dönemi için veri eksik ya da sıfır/negatif","Price index value for the base period is missing or zero/negative"));
  const P = haritala(fiyat);
  return donustur(nominal, (d, h) => {
    const n = h.get(d), p = P.get(d);
    return gecerli(n) && gecerli(p) && p > 0 ? (n * PB) / p : null;
  });
}

/** F8 — Geriye dönük hareketli ortalama: ort(X_{t-k+1..t}); k dönemin hepsi gerekir. */
export function hareketliOrtalama(seri, k) {
  if (!Number.isInteger(k) || k < 1) throw new Error(L("k pozitif tam sayı olmalı","k must be a positive whole number"));
  return donustur(seri, (d, h) => ortalama(h, aralik(d, k)));
}

/**
 * F9 — Zincirleme bağlama (oran yöntemiyle): eski seriyi yeni serinin ölçeğine taşır.
 *   k = yeni(R) / eski(R)   (R: referans — ortak bir ay ya da ortak bir yılın ortalaması)
 *   Çıktı: yeni serinin olduğu her dönemde yeni değer; yalnız eski serinin olduğu
 *   dönemlerde eski × k. Böylece eski dönemin oranları da yeni dönemin oranları da korunur.
 * secenek.referans: { donem } ya da { yil }; verilmezse ilk ortak ay.
 */
export function zincirle(eski, yeni, secenek = {}) {
  if (seriSikligi(eski) !== seriSikligi(yeni)) throw new Error(L("Bağlanacak seriler aynı sıklıkta olmalı.","Series to splice must share a frequency."));
  const E = haritala(eski), Y = haritala(yeni);
  let ref = secenek.referans;
  if (!ref) {
    const ortak = [...Y.keys()].filter((d) => gecerli(Y.get(d)) && gecerli(E.get(d))).sort();
    if (!ortak.length) throw new Error(L("İki serinin ortak dönemi yok; bağlanamaz","The two series have no common period and cannot be spliced"));
    ref = { donem: ortak[0] };
  }
  const ke = bazDegeri(eski, ref), ky = bazDegeri(yeni, ref);
  if (!gecerli(ke) || !gecerli(ky) || ke <= 0 || ky <= 0) {
    throw new Error(L("Referans dönemde iki seride de pozitif veri olmalı","Both series need positive values in the reference period"));
  }
  const k = ky / ke;
  // Geçiş: yeni serinin ilk dolu ayı. Öncesi eski × k, sonrası YALNIZ yeni seri
  // (yeni serideki boşluk eski seriyle yamanmaz, boş kalır).
  const gecis = [...Y.keys()].filter((d) => gecerli(Y.get(d))).sort()[0];
  const tum = new Set([...E.keys(), ...Y.keys()]);
  const sonuc = [...tum].sort().map((donem) => {
    const y = Y.get(donem), e = E.get(donem);
    const deger = donem >= gecis ? (gecerli(y) ? y : null) : (gecerli(e) ? e * k : null);
    return { donem, deger };
  });
  // Geçiş ayındaki aylık değişim eski serinin aynı aydaki değişiminden farklıysa bağlama yapay bir
  // sıçrama üretmiştir (referans geçiş ayı değilse ve seriler orantılı değilse olur). Fark puan olarak döner.
  const onceki = ayEkle(gecis, -1);
  const bagli = oran(Y.get(gecis), sonuc.find((x) => x.donem === onceki)?.deger);
  const eskiOran = oran(E.get(gecis), E.get(onceki));
  const gecisFarki = gecerli(bagli) && gecerli(eskiOran) ? bagli - eskiOran : null;
  return { seri: sonuc, siklik: seriSikligi(eski), katsayi: k, referans: ref, gecis, gecisFarki };
}

// ---------------------------------------------------------------- yuvarlama ve biçim

/**
 * Yarımı sıfırdan uzağa yuvarlar (2,345 → 2,35). Ondalık ikili gösterim hatasını
 * (ör. 1.005 * 100 = 100.49999...) toPrecision(15) ile temizler.
 */
export function yuvarla(x, basamak = 2) {
  if (!gecerli(x)) return null;
  const c = 10 ** basamak;
  const a = Math.abs(x) * c;
  // 1.005 × 100 = 100.49999999999999 gibi ikili gösterim artığı: yarıma birkaç ulp kadar yakınsa yarım say.
  // Çok büyük sayılarda (ulp ≥ 0,5) kesir anlamsızdır; düz yuvarla.
  const tol = a * Number.EPSILON * 4;
  const taban = Math.floor(a);
  const r = tol >= 0.25 ? Math.round(a) : a - taban >= 0.5 - tol ? taban + 1 : taban;
  const s = (Math.sign(x) * r) / c;
  return Object.is(s, -0) ? 0 : s;
}

/** Türkçe biçim: 1234.5 → "1.234,50" */
export function sayiBicimle(x, basamak = 2) {
  const y = yuvarla(x, basamak);
  if (y === null) return "";
  const [tam, kesir] = Math.abs(y).toFixed(basamak).split(".");
  const binli = tam.replace(/\B(?=(\d{3})+(?!\d))/g, L(".", ","));
  return (y < 0 ? "−" : "") + binli + (kesir ? L(",", ".") + kesir : "");
}

// ---------------------------------------------------------------- girdi çözümleme

/**
 * Metindeki sayıyı çözer. ondalik: "otomatik" | "virgul" | "nokta".
 * Otomatik kural: ikisi de varsa sondaki ayırıcı ondalıktır; yalnız virgül varsa
 * ondalıktır; yalnız TEK nokta varsa ondalıktır ("446.45"); birden çok nokta binliktir.
 * Belirsiz durum: "1.234" otomatikte 1,234 sayılır — arayüz algılananı gösterecek.
 */
export function sayiCoz(metin, ondalik = "otomatik") {
  if (typeof metin === "number") return gecerli(metin) ? metin : null;
  if (metin == null) return null;
  let s = String(metin).trim().replace(/\s|\u00a0/g, "").replace(/^\u2212/, "-");
  if (s === "" || /^(-|—|…|\.\.|na|n\/a|nan)$/i.test(s)) return null;
  const virgul = s.includes(","), nokta = s.includes(".");
  let mod = ondalik;
  if (mod === "otomatik") {
    if (virgul && nokta) mod = s.lastIndexOf(",") > s.lastIndexOf(".") ? "virgul" : "nokta";
    else if (virgul) mod = (s.match(/,/g).length > 1) ? "nokta" : "virgul";
    else mod = (s.match(/\./g) || []).length > 1 ? "virgul" : "nokta";
  }
  const [binlik, ond] = mod === "virgul" ? [".", ","] : [",", "."];
  const parca = s.split(ond);
  if (parca.length > 2 || (parca[1] ?? "").includes(binlik)) return null;
  let tam = parca[0];
  if (tam.includes(binlik)) {
    // Binlik grupları üçer haneli olmalı ("1.234.567"); "1.2.3" ya da "1,23.45" sayı sayılmaz
    const gr = tam.replace(/^[-+]/, "").split(binlik);
    if (!/^\d{1,3}$/.test(gr[0]) || gr.slice(1).some((x) => !/^\d{3}$/.test(x))) return null;
    tam = tam.split(binlik).join("");
  }
  s = parca.length === 2 ? `${tam}.${parca[1]}` : tam;
  if (!/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(s)) return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

const AYLAR = {
  ocak: 1, oca: 1, jan: 1, january: 1,
  şubat: 2, şub: 2, subat: 2, sub: 2, feb: 2, february: 2,
  mart: 3, mar: 3, march: 3,
  nisan: 4, nis: 4, apr: 4, april: 4,
  mayıs: 5, mayis: 5, may: 5,
  haziran: 6, haz: 6, jun: 6, june: 6,
  temmuz: 7, tem: 7, jul: 7, july: 7,
  ağustos: 8, ağu: 8, agustos: 8, agu: 8, aug: 8, august: 8,
  eylül: 9, eyl: 9, eylul: 9, sep: 9, sept: 9, september: 9,
  ekim: 10, eki: 10, oct: 10, october: 10,
  kasım: 11, kas: 11, kasim: 11, nov: 11, november: 11,
  aralık: 12, ara: 12, aralik: 12, dec: 12, december: 12,
};

/**
 * Aylık metni "YYYY-MM", çeyreklik metni "YYYY-Qn" biçimine çevirir.
 * Çeyrekler Q1, 1Ç, 1. Çeyrek ve I–IV Roma rakamlarıyla tanınır. Aylık biçimler:
 * 2024-01, 2024-1, 2024/01, 2024.01, 2024M01, 01-2024, 1-2024, 01/2024, 01.2024,
 * "Oca 2024", "Ocak 2024", "Ocak-2024", "2024 Ocak", Excel tarih seri numarası değil.
 * Gün içeren tarih (2024-01-31, 31.01.2024) ayın kendisi sayılır.
 * Tanınmazsa null.
 */
const ayBul = (k) => AYLAR[k] ?? AYLAR[k.replace(/ı/g, "i")]; // "APRIL" → tr küçük harf "aprıl"

export function donemCoz(metin, secenek = {}) {
  if (metin == null) return null;
  const s = String(metin).trim().toLocaleLowerCase("tr").replace(/\s+/g, " ");
  let m;
  const q = (y, n) => donemNormalize(+y, +n, "ceyrek");
  if ((m = /^(\d{4})[- /:]?[qç]([1-4])$/.exec(s))) return q(m[1], m[2]);
  if ((m = /^[qç]([1-4]) (\d{4})$/.exec(s))) return q(m[2], m[1]);
  if ((m = /^(\d{4})[ /]([1-4])\s*ç$/.exec(s))) return q(m[1], m[2]);
  if ((m = /^(\d{4}) ([1-4])\.? çeyrek$/.exec(s))) return q(m[1], m[2]);
  if ((m = /^([1-4])\.? çeyrek (\d{4})$/.exec(s))) return q(m[2], m[1]);
  const roma = { "ı": 1, "ıı": 2, "ııı": 3, "ıv": 4, i: 1, ii: 2, iii: 3, iv: 4 };
  if ((m = /^([ıiv]+)\.? çeyrek (\d{4})$/.exec(s)) && roma[m[1]]) return q(m[2], roma[m[1]]);
  if ((m = /^(\d{4})[- ]([ıiv]+)(?:\.? çeyrek)?$/.exec(s)) && roma[m[2]]) return q(m[1], roma[m[2]]);
  if ((m = /^(\d{4})[-/.m](\d{1,2})$/.exec(s))) return donemNormalize(+m[1], +m[2]);
  if ((m = /^(\d{1,2})[-/.](\d{4})$/.exec(s))) return donemNormalize(+m[2], +m[1]);
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) return donemNormalize(+m[1], +m[2]);
  // Gün.ay.yıl varsayılır (Türkçe); secenek.ayGunYil ise ay/gün/yıl (ABD). tabloOku sütuna bakıp seçer.
  if ((m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(s))) return donemNormalize(+m[3], secenek.ayGunYil ? +m[1] : +m[2]);
  if ((m = /^([a-zçğıöşü]+)\.?[ \-/]?(\d{4})$/.exec(s)) && ayBul(m[1])) {
    return donemNormalize(+m[2], ayBul(m[1]));
  }
  if ((m = /^(\d{4})[ \-/]?([a-zçğıöşü]+)\.?$/.exec(s)) && ayBul(m[2])) {
    return donemNormalize(+m[1], ayBul(m[2]));
  }
  return null;
}

/**
 * Bir sütunun ondalık ayırıcısını sütunun BÜTÜNÜNE bakarak tahmin eder (hücre hücre değil).
 * - İki ayırıcı birlikte geçiyorsa: sondaki ondalıktır.
 * - Yalnız nokta: noktadan sonra 3 haneden farklı bir değer varsa ("446.45", "3.596523") nokta
 *   ondalıktır. Bütün noktalı değerler tam 3'lü gruplardan oluşuyorsa ("20.000", "1.234.567")
 *   Türkçe binlik kabul edilir ve belirsiz işaretlenir (arayüz uyarır).
 * - Yalnız virgül: birden çok virgül içeren hücre varsa ("1,234,567") virgül binliktir;
 *   yoksa Türkçe ondalık.
 * Döner: { mod: "virgul"|"nokta", belirsiz: bool }
 */
export function ondalikTahmin(hucreler) {
  const h = hucreler.map((x) => String(x ?? "").trim().replace(/[\s\u00a0\u202f]/g, "")).filter((x) => /\d/.test(x));
  const ikisi = h.filter((x) => x.includes(",") && x.includes("."));
  if (ikisi.length) {
    const virgulSonda = ikisi.filter((x) => x.lastIndexOf(",") > x.lastIndexOf(".")).length;
    return { mod: virgulSonda >= ikisi.length - virgulSonda ? "virgul" : "nokta", belirsiz: false };
  }
  const noktali = h.filter((x) => x.includes("."));
  const virgullu = h.filter((x) => x.includes(","));
  const nb = /^[-+\u2212]?\d{1,3}(\.\d{3})+$/, vb = /^[-+\u2212]?\d{1,3}(,\d{3})+$/;
  if (noktali.length && virgullu.length) {
    if (noktali.every((x) => nb.test(x))) return { mod: "virgul", belirsiz: false }; // "20.000" + "4,25"
    if (virgullu.every((x) => vb.test(x))) return { mod: "nokta", belirsiz: false }; // "20,000" + "4.25"
    return { mod: "otomatik", belirsiz: false, karisik: true }; // "3.596523" + "4,25": hücre hücre oku, uyar
  }
  if (noktali.length) {
    if (noktali.every((x) => nb.test(x))) return { mod: "virgul", belirsiz: true };
    return { mod: "nokta", belirsiz: false };
  }
  if (virgullu.length) {
    if (virgullu.every((x) => vb.test(x))) return { mod: "nokta", belirsiz: true }; // "250,000": İngilizce binlik
    return { mod: "virgul", belirsiz: false };
  }
  return { mod: "virgul", belirsiz: false };
}

/**
 * Yapıştırılan tabloyu (Excel/EVDS kopyası, CSV) okur.
 * İlk sütun dönem, diğerleri seri. İlk satır dönem olarak çözülemiyorsa başlık sayılır.
 * Ayırıcı: sekme > ';' > ','. Döner: { seriler: [{ ad, seri }], uyarilar: [...] }
 */
// TÜİK tablolarındaki "yıllar satırda, aylar sütunda" (geniş) biçimi tanır ve her satırda bir ay
// olan uzun biçime çevirir. Başlık satırı ilk 15 satır içinde aranır: arka arkaya Ocak…Aralık (ya da
// Oca…Ara, January…December, 1…12) yazan 12 hücre. Altındaki ilk yıl bloğu okunur; başka blok
// varsa uyarılır. Boş ya da "-" hücreler atlanır (henüz açıklanmamış aylar).
function genisTabloyuCevir(satirlar, hucre) {
  const ayNo = (x) => {
    const s = String(x ?? "").trim().toLocaleLowerCase("tr").replace(/[.\s]+$/, "");
    return ayBul(s) ?? null;
  };
  const sayiAy = (x) => /^(0?[1-9]|1[0-2])$/.test(String(x ?? "").trim()) ? Number(x) : null;
  for (let b = 0; b < Math.min(15, satirlar.length); b++) {
    const h = hucre(satirlar[b]);
    let bas = -1;
    for (const bul of [ayNo, sayiAy]) {
      for (let j = 0; j + 12 <= h.length && bas < 0; j++) {
        if (h.slice(j, j + 12).every((x, k) => bul(x) === k + 1)) bas = j;
      }
      if (bas >= 0) break;
    }
    if (bas < 0) continue;
    const ilk = String(h[0] ?? "").trim();
    let ad = ilk && !/^(yıl|yil|yıllar|yillar|year|years)$/i.test(ilk) && bas > 0 ? ilk : "";
    if (!ad && b > 0) ad = String(hucre(satirlar[0])[0] ?? "").trim().slice(0, 80);
    const uzun = [], uyarilar = [];
    let basladi = false, bitti = false, ikinci = false;
    for (let i = b + 1; i < satirlar.length; i++) {
      const r = hucre(satirlar[i]);
      const m = /^(\d{4})\b/.exec(String(r[0] ?? "").trim());
      if (!m) { if (basladi) bitti = true; continue; }
      if (bitti) { ikinci = true; break; }
      basladi = true;
      for (let k = 0; k < 12; k++) {
        const v = String(r[bas + k] ?? "").trim();
        if (v === "" || /^[-–—.]+$/.test(v)) continue;
        uzun.push(`${m[1]}-${String(k + 1).padStart(2, "0")}\t${v}`);
      }
    }
    if (!uzun.length) return null;
    uyarilar.push(L("Yıl × ay tablosu tanındı ve her satırda bir ay olacak biçime çevrildi. Ön izlemede ilk ve son ayı tablonla karşılaştır.","Year × month table recognised and converted to one month per row. Compare the first and last months in the preview with your table."));
    if (ikinci) uyarilar.push(L("Tabloda ikinci bir yıl bloğu var (ör. yüzde değişim tablosu); yalnız ilki okundu.","The table has a second year block (e.g. a percentage change table); only the first was read."));
    return { metin: [`Dönem\t${ad || "Seri"}`, ...uzun].join("\n"), uyarilar };
  }
  return null;
}

export function tabloOku(metin, ondalik = "otomatik") {
  const satirlar = String(metin).replace(/\r/g, "").split("\n").filter((l) => l.trim() !== "");
  if (!satirlar.length) return { seriler: [], uyarilar: [L("Boş girdi","Empty input")] };
  const ornek = satirlar.slice(0, 5).join("\n");
  const ayirici = ornek.includes("\t") ? "\t" : ornek.includes(";") ? ";" : ",";
  // Tırnak içindeki ayırıcıyı ve "" kaçışını tanıyan basit CSV hücre bölücü
  const hucre = (l) => {
    if (!l.includes('"')) return l.split(ayirici).map((x) => x.trim());
    const out = []; let cur = "", tirnak = false;
    for (let i = 0; i < l.length; i++) {
      const ch = l[i];
      if (tirnak) {
        if (ch === '"') { if (l[i + 1] === '"') { cur += '"'; i++; } else tirnak = false; } else cur += ch;
      } else if (ch === '"') tirnak = true;
      else if (ch === ayirici) { out.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  // Yıl × ay (geniş) tablo mu? Öyleyse uzun biçime çevirip yeniden oku.
  if (donemCoz(hucre(satirlar[1] ?? "")[0]) === null || satirlar.length < 3) {
    const g = genisTabloyuCevir(satirlar, hucre);
    if (g) {
      const r = tabloOku(g.metin, ondalik);
      return { ...r, uyarilar: [...g.uyarilar, ...r.uyarilar], ayirici, genis: true };
    }
  }
  let basliklar = hucre(satirlar[0]);
  let veri = satirlar;
  if (donemCoz(basliklar[0]) === null) {
    veri = satirlar.slice(1);
  } else {
    basliklar = basliklar.map((_, i) => (i === 0 ? "Dönem" : `Seri ${i}`));
  }
  const uyarilar = [];
  const seriler = basliklar.slice(1).map((ad, i) => ({ ad: ad || `Seri ${i + 1}`, seri: [] }));
  // Otomatik modda her sütunun ondalık ayırıcısı sütunun bütününden tahmin edilir
  const hucreler = veri.map(hucre);
  const sikliklar = new Set(hucreler.map((h) => donemCoz(h[0])).filter(Boolean).map((d) => d.includes("-Q") ? "ceyrek" : "ay"));
  if (sikliklar.size > 1) throw new Error(L("Aynı tabloda aylık ve çeyreklik dönemler var. Her sıklığı ayrı bir tablo olarak okut.","The table mixes monthly and quarterly periods. Import each frequency as a separate table."));
  const siklik = sikliklar.values().next().value || "ay";
  for (const s of seriler) s.siklik = siklik;
  const modlar = seriler.map((s, j) => {
    if (ondalik !== "otomatik") return ondalik;
    const t = ondalikTahmin(hucreler.map((h) => h[j + 1]));
    if (t.belirsiz && t.mod === "virgul") {
      uyarilar.push(L(`"${s.ad}": "20.000" gibi değerlerdeki nokta binlik ayırıcı kabul edildi (20.000 = yirmi bin). Ondalıksa "Nokta" seç.`,`"${s.ad}": the dot in values like "20.000" was read as a thousands separator (20.000 = twenty thousand). If it is a decimal point, choose "Dot".`));
    } else if (t.belirsiz) {
      uyarilar.push(L(`"${s.ad}": "250,000" gibi değerlerdeki virgül binlik ayırıcı kabul edildi (250,000 = iki yüz elli bin). Ondalıksa "Virgül" seç.`,`"${s.ad}": the comma in values like "250,000" was read as a thousands separator (250,000 = two hundred fifty thousand). If it is a decimal comma, choose "Comma".`));
    } else if (t.karisik) {
      uyarilar.push(L(`"${s.ad}": sütunda hem virgüllü hem noktalı ondalık var; her hücre kendi biçimiyle okundu. Kaynağı kontrol et.`,`"${s.ad}": the column mixes comma and dot decimals; each cell was read in its own format. Check the source.`));
    }
    return t.mod;
  });
  // Gün içeren tarihlerde sıra: ikinci parça 12'yi aşıyorsa ay/gün/yıl (ABD) biçimidir
  const tamTarih = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/;
  const tt = hucreler.map((h) => tamTarih.exec(String(h[0] ?? "").trim())).filter(Boolean);
  let ayGunYil = false;
  if (tt.length) {
    const birinci = tt.some((m) => +m[1] > 12), ikinci = tt.some((m) => +m[2] > 12);
    if (ikinci && !birinci) { ayGunYil = true; uyarilar.push(L("Tarihler ay/gün/yıl (ABD) biçiminde okundu.","Dates were read as month/day/year (US).")); }
    else if (!birinci) uyarilar.push(L("Tarihler gün.ay.yıl kabul edildi (05.12.2024 = Aralık 2024). Ay/gün/yılsa dönem sütununu 2024-05 biçimine çevir.","Dates were read as day.month.year (05.12.2024 = December 2024). If they are month/day/year, convert the period column to the 2024-05 format."));
  }
  const gorulen = new Set();
  let tekrar = 0;
  hucreler.forEach((h, i) => {
    if (h.length !== basliklar.length && h.length > 1) {
      uyarilar.push(L(`Satır ${i + 1}: ${h.length} hücre var, başlıkta ${basliklar.length}; sütunlar kaymış olabilir`,`Row ${i + 1}: ${h.length} cells, header has ${basliklar.length}; columns may be shifted`));
    }
    const d = donemCoz(h[0], { ayGunYil });
    if (!d) {
      uyarilar.push(L(`Satır ${i + 1}: dönem tanınmadı ("${h[0]}"), atlandı`,`Row ${i + 1}: period not recognised ("${h[0]}"), skipped`));
      return;
    }
    if (gorulen.has(d)) {
      tekrar++;
      uyarilar.push(L(`Satır ${i + 1}: ${d} ikinci kez geçiyor, atlandı`,`Row ${i + 1}: ${d} appears twice, skipped`));
      return;
    }
    gorulen.add(d);
    seriler.forEach((s, j) => {
      const ham = h[j + 1];
      const v = sayiCoz(ham, modlar[j]);
      if (v === null && ham && ham.trim() !== "") {
        uyarilar.push(L(`Satır ${i + 1}, "${s.ad}": "${ham}" sayı değil, boş sayıldı`,`Row ${i + 1}, "${s.ad}": "${ham}" is not a number, treated as blank`));
      }
      s.seri.push({ donem: d, deger: v });
    });
  });
  if (siklik === "ay" && tekrar >= 3 && tekrar >= hucreler.length * 0.25) {
    throw new Error(L(`Aynı ay ${tekrar} kez tekrar ediyor: veri günlük ya da haftalık görünüyor. Seri Atölyesi aylık seriyle çalışır; veriyi önce aylık ortalama, ay sonu ya da aylık toplam olarak aylıklaştır.`,`The same month repeats ${tekrar} times: the data look daily or weekly. Series Studio works with monthly series; convert to a monthly average, month-end value or monthly total first.`));
  }
  for (const s of seriler) {
    s.seri.sort((a, b) => (a.donem < b.donem ? -1 : a.donem > b.donem ? 1 : 0));
    const eksik = eksikAylar(s.seri);
    if (eksik.length) uyarilar.push(L(`"${s.ad}": ${eksik.length} eksik ${siklik === "ceyrek" ? "çeyrek" : "ay"} (ilk: ${eksik[0]})`,`"${s.ad}": ${eksik.length} missing ${siklik === "ceyrek" ? "quarters" : "months"} (first: ${eksik[0]})`));
  }
  return { seriler, uyarilar, ayirici };
}

/** İlk ile son dönem arasında seride olmayan ya da boş olan aylar. */
export function eksikAylar(seri) {
  const h = haritala(seri);
  const dolu = [...h.keys()].filter((d) => gecerli(h.get(d))).sort();
  if (dolu.length < 2) return [];
  const eksik = [];
  for (let d = dolu[0]; d <= dolu[dolu.length - 1]; d = ayEkle(d, 1)) {
    if (!gecerli(h.get(d))) eksik.push(d);
  }
  return eksik;
}

/** Üç ayın tamamı gerekir. Eksik veya kısmi çeyreğin değeri null olur. */
export function ceyregeCevir(aylikSeri, yontem = "ortalama") {
  if (yontem !== "ortalama") throw new Error(L("Çeyreğe çevirme yöntemi ortalama olmalı.","Quarterly conversion method must be average."));
  if (seriSikligi(aylikSeri) !== "ay") throw new Error(L("Çeyreğe çevirmek için aylık seri gerekir.","A monthly series is needed for quarterly conversion."));
  const h = haritala(aylikSeri);
  if (!h.size) return [];
  const ce = (d) => { const { yil, ay } = donemParcala(d); return donemNormalize(yil, Math.ceil(ay / 3), "ceyrek"); };
  const d = [...h.keys()].sort(), sonuc = [];
  for (let q = ce(d[0]); q <= ce(d[d.length - 1]); q = donemEkle(q, 1)) {
    const { yil, ceyrek } = donemParcala(q);
    sonuc.push({ donem: q, deger: ortalama(h, aralik(donemNormalize(yil, ceyrek * 3), 3)) });
  }
  return sonuc;
}

// F10 — Yıllık oran değişimi. Önce payda, sonra pay güncellenir.
export function bazAyrisimi(seri) {
  if (seriSikligi(seri) !== "ay") throw new Error(L("Aylık endeks gerekli.","A monthly index is required."));
  const h = haritala(seri);
  return sirala(seri).flatMap(({donem}) => {
    const [a,b,d,e] = [0,-1,-12,-13].map(n => h.get(ayEkle(donem,n)));
    if (![a,b,d,e].every(v => v > 0)) return [];
    const onceki = oran(b,e), sabit = oran(b,d), yillik = oran(a,d);
    return [{donem, onceki, yillik, giren:oran(a,b), cikan:oran(d,e),
      baz:sabit-onceki, cari:yillik-sabit, fark:yillik-onceki}];
  });
}

function oranKontrol(v) {
  if (!gecerli(v) || v <= -100) throw new Error(L("Oran −100’den büyük olmalı.","Rate must be greater than −100."));
}

// F11 — Son gözlemden sonra tam 12 aylık varsayım yolu.
export function enflasyonYolu(seri, oranlar) {
  if (seriSikligi(seri) !== "ay" || oranlar.length !== 12) throw new Error(L("12 aylık oran gerekli.","12 monthly rates are required."));
  const h = haritala(seri);
  const son = sirala(seri).at(-1);
  if (!(son?.deger > 0)) throw new Error(L("Başlangıç endeksi eksik.","Starting index is missing."));
  let endeks = son.deger;
  return Array.from(oranlar, (aylik,i) => {
    oranKontrol(aylik);
    const donem = ayEkle(son.donem,i+1);
    const baz = h.get(ayEkle(donem,-12));
    if (!(baz > 0)) throw new Error(L("Yıllık karşılaştırma için endeks eksik.","Index missing for the annual comparison."));
    endeks *= 1 + aylik/100;
    if (!gecerli(endeks) || endeks <= 0) throw new Error(L("Endeks hesap aralığı dışında.","Index out of calculable range."));
    return {donem, aylik, endeks, yillik:oran(endeks,baz), birikim:oran(endeks,son.deger)};
  });
}

// F12 — Aynı dönem için efektif nominal getiri ve enflasyon, yüzde.
export function reelFaiz(nominal, enflasyon) {
  oranKontrol(nominal);
  oranKontrol(enflasyon);
  return (nominal-enflasyon)/(1+enflasyon/100);
}

// F13 — Ana grup düzeyinde, eşit ağırlıklı fiyat artışı yayılımı.
export function grupYayilimi(seriler) {
  if (seriler.length !== 13) throw new Error("13 grup gerekli.");
  const oranlar = seriler.map(s=>haritala(aylikDegisim(s)));
  return [...oranlar[0].keys()].sort().flatMap(donem=>{
    const v = oranlar.map(h=>h.get(donem));
    if (!v.every(gecerli)) return [];
    const artan = v.filter(x=>x>0).length, azalan = v.filter(x=>x<0).length;
    return [{donem,artan,azalan,sabit:v.length-artan-azalan,pay:100*artan/v.length}];
  });
}

// F14 — Aynı tanımdaki iki ücretin genel TÜFE ile karşılaştırılması.
export function ucretFarki(ilk, son, p0, p1) {
  if (![ilk,son,p0,p1].every(v=>gecerli(v) && v>0)) throw new Error(L("Pozitif ücret ve endeks gerekli.","Positive wages and index values are required."));
  const esdeger = ilk*(p1/p0);
  return { nominal:oran(son,ilk), fiyat:oran(p1,p0), reel:oran(son,esdeger), esdeger, fark:son-esdeger };
}

// Keşif uyarısı. Ardışık düzey farklarında Tukey sınırları, doğrusal yüzdelikler.
export function siraDisi(seri) {
  const h = haritala(seri), farklar = [];
  for (const [d,v] of h) {
    const onceki = h.get(donemEkle(d,-1));
    if (gecerli(v) && gecerli(onceki)) farklar.push({donem:d,fark:v-onceki});
  }
  if (farklar.length<8) return null;
  farklar.sort((a,b)=>a.donem.localeCompare(b.donem));
  const sonuc=[];
  let bas=0, taranan=0;
  for (let i=0;i<farklar.length;i++) {
    const p=farklar[i];
    while(donemFarki(farklar[bas].donem,p.donem)>=24) bas++;
    if(i-bas+1<8) continue;
    taranan++;
    const v=farklar.slice(bas,i+1).map(x=>x.fark).sort((a,b)=>a-b);
    const q = t => {
      const k=(v.length-1)*t, j=Math.floor(k);
      return v[j]+(v[j+1]-v[j])*(k-j);
    };
    const alt=q(.25), ust=q(.75), esik=1.5*(ust-alt);
    if(p.fark<alt-esik || p.fark>ust+esik) sonuc.push(p.donem);
  }
  return taranan ? sonuc : null;
}

// F15 — Pearson r(X[t], Y[t+k]). Her çiftte yalnız ortak, sonlu gözlemler.
export function korelasyon(x, y, k=0) {
  if (!Number.isInteger(k)) throw new Error(L("Gecikme tam sayı olmalı.","Lag must be a whole number."));
  if (x.length && y.length && seriSikligi(x)!==seriSikligi(y)) throw new Error(L("Sıklıklar farklı.","Frequencies differ."));
  const a=haritala(x), b=haritala(y);
  let n=0, mx=0, my=0, xx=0, yy=0, xy=0;
  for (const [d,u] of a) {
    const v=b.get(donemEkle(d,k));
    if (!gecerli(u) || !gecerli(v)) continue;
    const dx=u-mx, dy=v-my;
    n++;
    mx+=dx/n; my+=dy/n;
    xx+=dx*(u-mx); yy+=dy*(v-my); xy+=dx*(v-my);
  }
  const r=xy/Math.sqrt(xx)/Math.sqrt(yy);
  return {n,r:n>=3 && xx>0 && yy>0 && gecerli(r) ? Math.max(-1,Math.min(1,r)) : null};
}

// F16 — Tam pencerede örneklem standart sapması ve ortalama ± bir sapma.
export function hareketliBant(seri,k) {
  if (!Number.isInteger(k) || k<2) throw new Error(L("En az iki dönem gerekli.","At least two periods are required."));
  const h=haritala(seri);
  return sirala(seri).map(({donem,deger})=>{
    const bos={donem,deger,ort:null,ss:null,alt:null,ust:null};
    if(k>h.size) return bos;
    let n=0,ort=0,m2=0;
    for(const d of aralik(donem,k)){
      const v=h.get(d);
      if(!gecerli(v)) return bos;
      const fark=v-ort;
      ort+=fark/++n;
      m2+=fark*(v-ort);
    }
    const ss=Math.sqrt(m2/(n-1));
    if(!gecerli(ss)) return bos;
    return {donem,deger,ort,ss,alt:ort-ss,ust:ort+ss};
  });
}

// F17 — Pozitif uç değerler arasında takvim süresine göre bileşik yıllık değişim.
export function bilesikBuyume(seri,bas,son) {
  const h=haritala(seri), n=donemFarki(bas,son), ilk=h.get(bas), sonDeger=h.get(son);
  if (n<=0 || !(ilk>0 && sonDeger>0)) return null;
  const log=Math.log(sonDeger)-Math.log(ilk);
  const yillik=100*Math.expm1(log*yilUzunlugu(seri)/n), toplam=oran(sonDeger,ilk);
  if (!gecerli(yillik) || !gecerli(toplam)) return null;
  return {n,ilk,son:sonDeger,toplam,yillik};
}

// F18 — Aynı takvim ayının veya çeyreğinin farklı yıllardaki dağılımı.
export function mevsimProfili(seri) {
  const gruplar=Array.from({length:yilUzunlugu(seri)},()=>[]);
  for(const [d,v] of haritala(seri)){
    const p=donemParcala(d);
    if(gecerli(v)) gruplar[(p.ay||p.ceyrek)-1].push(v);
  }
  return gruplar.map((a,i)=>{
    a.sort((x,y)=>x-y);
    const n=a.length;
    if(!n) return {sira:i+1,n,ort:null,medyan:null,min:null,max:null};
    return {sira:i+1,n,ort:a.reduce((s,v)=>s+v/n,0),medyan:(a[Math.floor((n-1)/2)]+a[Math.floor(n/2)])/2,min:a[0],max:a[n-1]};
  });
}
