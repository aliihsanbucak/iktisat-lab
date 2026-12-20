// Seri Atölyesi — SVG grafik üretici (saf fonksiyon; DOM gerektirmez, Node'da test edilebilir).
// Kurallar (dataviz): tek y ekseni; sabit sıralı, renk körlüğüne karşı doğrulanmış palet
// (ilk 4 yuva); 2px çizgi; kesintisiz ince ızgara; ≥2 seride lejant + uç etiketi;
// her noktaya sayı yazılmaz.
import { t as L } from "./dil.js";
import { sayiBicimle, ayEkle, donemParcala, donemFarki, seriSikligi } from "./cekirdek.js";

export const DESEN = ["none","9 4","2 4","12 4 2 4"];
export const PALET = ["#257de0", "#f47230", "#00b894", "#f2a600"]; // reference palette, yuvalar 1–4
export const AYLAR_KISA = L(["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"], ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);
const YAZI = "#191919", IKINCIL = "#5c5c5c", IZGARA = "#e4e4e4", SIFIR = "#9a9a9a", ZEMIN = "#ffffff";
// Arayüzle aynı yazı tipi; PNG/SVG dışa aktarımında arayuz.js @font-face'i SVG'nin içine gömer.
const FONT = "'Libre Franklin', 'Segoe UI', system-ui, -apple-system, Arial, sans-serif";

export function donemEtiketi(donem, uzun = false) {
  const { yil, ay, ceyrek } = donemParcala(donem);
  if (ceyrek) return `${yil} ${L("Ç","Q")}${ceyrek}`;
  return uzun ? `${AYLAR_KISA[ay - 1]} ${yil}` : `${AYLAR_KISA[ay - 1]} ${String(yil).slice(2)}`;
}

const kac = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Okunaklı eksen adımı: 1, 2, 2,5, 5 × 10^n */
export function guzelAdim(aralik, hedef = 5) {
  if (!(aralik > 0)) return 1;
  const ham = aralik / hedef, us = Math.floor(Math.log10(ham)), taban = 10 ** us;
  const k = ham / taban;
  const c = k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10;
  return c * taban;
}

export function yEkseni(min, max, cubuk = false) {
  if (cubuk) { min = Math.min(min, 0); max = Math.max(max, 0); }
  // Eşit ya da kayan nokta hassasiyetinde ayırt edilemeyecek kadar yakın değerler: aralığı aç
  if (!(max - min > Math.max(Math.abs(min), Math.abs(max)) * 1e-9)) {
    const orta = (min + max) / 2, d = Math.abs(orta) * 0.1 || 1; min = orta - d; max = orta + d;
  }
  const adim = guzelAdim(max - min);
  const alt = Math.floor(min / adim) * adim, ust = Math.ceil(max / adim) * adim;
  const n = Math.min(100, Math.round((ust - alt) / adim)); // sayaçlı döngü: v += adim kilitlenmez
  const ticks = [];
  for (let i = 0; i <= n; i++) ticks.push(Number((alt + i * adim).toPrecision(12)));
  // Adımı tam gösterecek kadar ondalık: 5 → 0, 2,5 → 1, 0,25 → 2, 2e-9 → 9
  let ondalik = Math.max(0, -Math.floor(Math.log10(adim) + 1e-9));
  if (Math.abs(adim * 10 ** ondalik - Math.round(adim * 10 ** ondalik)) > 1e-6) ondalik++;
  return { alt, ust, adim, ticks, ondalik: Math.min(12, ondalik) };
}

/** Ay sayısına göre x ekseni işaretleri. */
export function xIsaretleri(ilk, son) {
  const n = ayFarki(ilk, son);
  const out = [];
  if (donemParcala(ilk).ceyrek) {
    const adimYil = n > 96 ? 5 : n > 48 ? 2 : 1;
    for (let d = ilk; d <= son; d = ayEkle(d, 1)) {
      const { yil, ceyrek } = donemParcala(d);
      if (n > 12 ? ceyrek === 1 && yil % adimYil === 0 : n > 6 ? ceyrek % 2 === 1 : true) {
        out.push({ donem: d, etiket: n > 12 ? String(yil) : donemEtiketi(d) });
      }
    }
    return out;
  }
  if (n > 36) {
    const yillar = n / 12, adimYil = yillar > 24 ? 5 : yillar > 12 ? 2 : 1;
    for (let d = ilk; d <= son; d = ayEkle(d, 1)) {
      const { yil, ay } = donemParcala(d);
      if (ay === 1 && yil % adimYil === 0) out.push({ donem: d, etiket: String(yil) });
    }
  } else {
    const adim = n > 18 ? 6 : n > 8 ? 3 : 1;
    for (let d = ilk; d <= son; d = ayEkle(d, 1)) {
      const { ay } = donemParcala(d);
      if ((ay - 1) % adim === 0) out.push({ donem: d, etiket: donemEtiketi(d) });
    }
  }
  return out;
}

export function ayFarki(a, b) {
  return donemFarki(a, b);
}

function metinGenisligi(s, px) { return String(s).length * px * 0.6; } // kaba tahmin (Libre Franklin biraz geniştir)

/**
 * seriler: [{ ad, etiket?, seri:[{donem,deger}] }] (en fazla 4, aynı birim)
 * etiket: isteğe bağlı kısa grafik adı. Tam ad veri ve künyede korunur.
 * secenek: { baslik, altBaslik, kaynak, tur: "cizgi"|"cubuk", ondalik, genislik, yukseklik }
 * Döner: { svg, yerlesim } — yerlesim etkileşim katmanı için (x↔dönem, y ölçeği).
 */
export function grafikCiz(seriler, secenek = {}) {
  const sikliklar = new Set(seriler.filter((s) => s.seri.length || s.siklik).map((s) => {
    const siklik = s.seri.length ? seriSikligi(s.seri) : s.siklik;
    if (s.siklik && s.siklik !== siklik) throw new Error(L("Serinin sıklığı dönemleriyle uyuşmuyor.","Series frequency does not match its periods."));
    return siklik;
  }));
  if (sikliklar.size > 1) throw new Error(L("Aylık ve çeyreklik seriler aynı grafiğe eklenemez. Grafiği yeni seriyle yeniden başlat.","Monthly and quarterly series cannot share a chart. Restart the chart with the new series."));
  const renkler=secenek.siyah?["#161616","#414141","#242424","#585858"]:PALET;
  const W = secenek.genislik || 960, H = secenek.yukseklik || 540;
  const tur = seriler.length === 1 && secenek.tur === "cubuk" ? "cubuk" : "cizgi";
  const ondalik = secenek.ondalik ?? 2;
  const dolu = seriler.map((s) => s.seri.filter((p) => p.deger !== null && Number.isFinite(p.deger)));
  const tum = dolu.flat();
  if (!tum.length) return { svg: bosSvg(W, H, L("Çizilecek veri yok","No data to plot")), yerlesim: null };

  const donemler = tum.map((p) => p.donem).sort();
  const ilk = donemler[0], son = donemler[donemler.length - 1];
  const n = Math.max(1, ayFarki(ilk, son));
  const degerler = tum.map((p) => p.deger);
  const ex = yEkseni(Math.min(...degerler), Math.max(...degerler), tur === "cubuk");

  // Lejant öğeleri genişliğe sığmazsa alt satıra geçer (uzun resmî adlar sağdan taşmasın).
  const lejant = [];
  if (seriler.length > 1 && !secenek.kompakt) {
    let lx = 24, satir = 0;
    seriler.forEach((s, i) => {
      const gen = 20 + metinGenisligi(s.etiket || s.ad, 13);
      if (lx > 24 && lx + gen > W - 24) { lx = 24; satir++; }
      lejant.push({ i, x: lx, satir, metin: s.etiket || s.ad });
      lx += gen + 24;
    });
  }
  const lejantSatir = lejant.length ? lejant[lejant.length - 1].satir + 1 : 0;
  const ust = secenek.kompakt ? 18 : 28 + (secenek.baslik ? 34 : 0) + (secenek.altBaslik ? 24 : 0) + (lejantSatir ? 30 + (lejantSatir - 1) * 20 : 0) + 18;
  const yEtiketGen = Math.max(...ex.ticks.map((t) => metinGenisligi(sayiBicimle(t, ex.ondalik), 13))) + 14;
  const ucEtiketGen = Math.max(...seriler.map((s, i) => {
    const sonD = dolu[i][dolu[i].length - 1];
    const etiket = (seriler.length > 1 ? (s.etiket || s.ad) + "  " : "") + (sonD ? sayiBicimle(sonD.deger, ondalik) : "");
    return metinGenisligi(etiket, 13);
  })) + 16;
  const sol = 24 + yEtiketGen, sag = secenek.kompakt ? 34 : Math.min(260, Math.max(32, ucEtiketGen + 8)), alt = 34 + (secenek.kaynak ? 28 : 0);
  const pw = W - sol - sag, ph = H - ust - alt;
  const cubukGen = tur === "cubuk" ? Math.max(1, (pw / (n + 1)) * 0.7) : 0;
  const xOf = (d) => sol + (tur === "cubuk" ? (pw / (n + 1)) * (ayFarki(ilk, d) + 0.5) : (pw * ayFarki(ilk, d)) / n);
  const yOf = (v) => ust + ph - ((v - ex.alt) / (ex.ust - ex.alt)) * ph;

  const p = [];
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${FONT}" role="img" aria-label="${kac(secenek.baslik || "Grafik")}">`);
  p.push(`<rect width="${W}" height="${H}" fill="${ZEMIN}"/>`);
  let y0 = 28;
  if (secenek.baslik) { y0 += 22; p.push(`<text x="24" y="${y0}" font-size="22" font-weight="600" fill="${YAZI}">${kac(secenek.baslik)}</text>`); y0 += 12; }
  if (secenek.altBaslik) { y0 += 18; p.push(`<text x="24" y="${y0}" font-size="15" fill="${IKINCIL}">${kac(secenek.altBaslik)}</text>`); y0 += 6; }
  if (lejant.length) {
    y0 += 20;
    for (const l of lejant) {
      const ly = y0 + l.satir * 20;
      p.push(`<rect x="${l.x}" y="${ly - 9}" width="14" height="3" rx="1.5" fill="${PALET[l.i]}"/>`);
      p.push(`<text x="${l.x + 20}" y="${ly - 4}" font-size="13" fill="${YAZI}">${kac(l.metin)}</text>`);
    }
  }
  // ızgara + y etiketleri
  for (const t of ex.ticks) {
    const y = yOf(t);
    p.push(`<line x1="${sol}" x2="${sol + pw}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${t === 0 ? SIFIR : IZGARA}" stroke-width="1"/>`);
    p.push(`<text x="${sol - 10}" y="${(y + 4).toFixed(1)}" font-size="13" fill="${IKINCIL}" text-anchor="end" style="font-variant-numeric:tabular-nums">${sayiBicimle(t, ex.ondalik)}</text>`);
  }
  // x işaretleri
  let sonIsaret=-Infinity;
  for (const t of xIsaretleri(ilk, son)) {
    const x = xOf(t.donem);
    if(x-sonIsaret<Math.max(45,t.etiket.length*8+8))continue;
    sonIsaret=x;
    p.push(`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${ust + ph}" y2="${ust + ph + 5}" stroke="${SIFIR}" stroke-width="1"/>`);
    p.push(`<text x="${x.toFixed(1)}" y="${ust + ph + 20}" font-size="13" fill="${IKINCIL}" text-anchor="middle">${kac(t.etiket)}</text>`);
  }
  // veri
  if (tur === "cubuk") {
    const y0v = yOf(Math.max(ex.alt, Math.min(0, ex.ust)));
    for (const pt of dolu[0]) {
      const x = xOf(pt.donem) - cubukGen / 2, y = yOf(pt.deger);
      p.push(`<rect x="${x.toFixed(2)}" y="${Math.min(y, y0v).toFixed(2)}" width="${cubukGen.toFixed(2)}" height="${Math.max(0.5, Math.abs(y0v - y)).toFixed(2)}" fill="${renkler[0]}"/>`);
    }
  } else {
    seriler.forEach((s, i) => {
      // eksik aylarda çizgi kesilir (veri uydurulmaz)
      let d = "", onceki = null;
      const tarihler = new Set(dolu[i].map(p=>p.donem));
      for (const pt of [...dolu[i]].sort((a, b) => (a.donem < b.donem ? -1 : 1))) {
        if((!onceki||ayFarki(onceki,pt.donem)>1)&&!tarihler.has(ayEkle(pt.donem,1)))
          p.push(`<circle cx="${xOf(pt.donem).toFixed(2)}" cy="${yOf(pt.deger).toFixed(2)}" r="3.5" fill="${renkler[i]}"/>`);
        const komut = onceki && ayFarki(onceki, pt.donem) === 1 ? "L" : "M";
        d += `${komut}${xOf(pt.donem).toFixed(2)},${yOf(pt.deger).toFixed(2)}`;
        onceki = pt.donem;
      }
      p.push(`<path d="${d}" fill="none" stroke="${renkler[i]}" ${secenek.desen?`stroke-dasharray="${DESEN[i]}" `:""}stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`);
    });
  }
  // uç etiketleri (son değer; ≥2 seride ad da) — çakışmayı önlemek için dikey yayma
  const uclar = seriler.map((s, i) => {
    const sonD = [...dolu[i]].sort((a, b) => (a.donem < b.donem ? -1 : 1)).pop();
    if (!sonD) return null;
    // Uç etiketi sağ boşluğa sığmazsa ad kısaltılır, değer her zaman tam kalır (tam ad lejantta ve künyede).
    const deger = sayiBicimle(sonD.deger, ondalik), x = xOf(sonD.donem);
    const yer = Math.floor((W - (x + (tur === "cubuk" ? cubukGen / 2 + 6 : 9)) - 8) / (13 * 0.6));
    let ad = seriler.length > 1 ? (s.etiket || s.ad) : "";
    if (ad && ad.length + 2 + deger.length > yer) ad = ad.slice(0, Math.max(1, yer - deger.length - 3)).trimEnd() + "…";
    return { i, y: yOf(sonD.deger), x, metin: (ad ? ad + "  " : "") + deger };
  }).filter(Boolean).sort((a, b) => a.y - b.y);
  for (let k = 1; k < uclar.length; k++) if (uclar[k].y - uclar[k - 1].y < 16) uclar[k].y = uclar[k - 1].y + 16;
  for (const u of uclar) {
    if (tur !== "cubuk" && !secenek.ucGizle) {
      p.push(`<circle cx="${u.x.toFixed(2)}" cy="${yOf([...dolu[u.i]].sort((a, b) => (a.donem < b.donem ? -1 : 1)).pop().deger).toFixed(2)}" r="4" fill="${PALET[u.i]}" stroke="${ZEMIN}" stroke-width="2"/>`);
    }
    if(secenek.kompakt) continue;
    const ex2 = tur === "cubuk" ? cubukGen / 2 + 6 : 9;
    p.push(`<text x="${(u.x + ex2).toFixed(1)}" y="${(u.y + 4).toFixed(1)}" font-size="13" font-weight="600" fill="${YAZI}" style="font-variant-numeric:tabular-nums">${kac(u.metin)}</text>`);
  }
  if (secenek.kaynak) p.push(`<text x="24" y="${H - 16}" font-size="12" fill="${IKINCIL}">${kac(secenek.kaynak)}</text>`);
  p.push(`</svg>`);
  return { svg: p.join(""), yerlesim: { W, H, sol, ust, pw, ph, ilk, son, n, tur, ex } };
}

function bosSvg(W, H, mesaj) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${FONT}"><rect width="${W}" height="${H}" fill="${ZEMIN}"/><text x="${W / 2}" y="${H / 2}" font-size="16" fill="${IKINCIL}" text-anchor="middle">${kac(mesaj)}</text></svg>`;
}

/** Fare x koordinatından en yakın dönem (etkileşim katmanı için). */
export function xtenDonem(yerlesim, x) {
  const { sol, pw, ilk, n, tur } = yerlesim;
  const oran = (x - sol) / pw;
  const k = tur === "cubuk" ? Math.floor(oran * (n + 1)) : Math.round(oran * n);
  return ayEkle(ilk, Math.max(0, Math.min(n, k)));
}

export function donemdenX(yerlesim, donem) {
  const { sol, pw, ilk, n, tur } = yerlesim;
  return sol + (tur === "cubuk" ? (pw / (n + 1)) * (ayFarki(ilk, donem) + 0.5) : (pw * ayFarki(ilk, donem)) / n);
}
