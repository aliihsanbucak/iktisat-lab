// Aracın ekonometri fonksiyonlarını gerçek TÜİK serileri ve sabit tohumlu yapay verilerle çalıştırır.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
// Kullanım: node dogrulama/r_kontrol/js_uret.mjs <proje kökü> <çıktı.json>
const kok = resolve(process.argv[2] || ".");
const al = f => import(pathToFileURL(resolve(kok, "src", f)).href);
const e = await al("ekonometri.js"), c = await al("cekirdek.js"), v = await al("veri.js");
const seri = id => v.RESMI_SERILER.find(s => s.id === id).seri;
const yillik = id => c.yillikDegisim(seri(id)).filter(p => p.deger !== null);
const aylik = id => c.aylikDegisim(seri(id)).filter(p => p.deger !== null);
// ortak dönemler
const hiza = (...ss) => { const m = ss.map(s => new Map(s.map(p => [p.donem, p.deger]))); const d = ss[0].map(p => p.donem).filter(d => m.every(h => Number.isFinite(h.get(d)))); return { d, x: m.map(h => d.map(k => h.get(k))) }; };
let tohum = 20261220; const rnd = () => (tohum = (tohum * 1103515245 + 12345) % 2147483648) / 2147483648;
const normal = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const vakalar = { ekk: [], adf: [], kpss: [] };
// EKK: gerçek seriler
const regs = [
  ["TÜFE yıllık ~ Yİ-ÜFE yıllık", ["tufe", "yiufe"], "yillik"],
  ["TÜFE yıllık ~ Yİ-ÜFE + B yıllık", ["tufe", "yiufe", "tufe_b"], "yillik"],
  ["TÜFE yıllık ~ Yİ-ÜFE + B + C yıllık", ["tufe", "yiufe", "tufe_b", "tufe_c"], "yillik"],
  ["Gıda aylık ~ TÜFE aylık", ["hg01", "tufe"], "aylik"],
  ["Ulaştırma aylık ~ Yİ-ÜFE aylık + TÜFE aylık", ["hg07", "yiufe", "tufe"], "aylik"],
];
for (const [ad, ids, tur] of regs) {
  const { d, x } = hiza(...ids.map(i => tur === "yillik" ? yillik(i) : aylik(i)));
  for (const [yontem, gecikme] of [["klasik", 0], ["hc1", 0], ["hac", 1], ["hac", 4], ["hac", 12]]) {
    const r = e.ekk(x[0], x.slice(1), { yontem, gecikme, donemler: d });
    vakalar.ekk.push({ ad, yontem, gecikme, y: x[0], x: x.slice(1), r: { katsayi: r.katsayilar.map(k => k.deger), sh: r.katsayilar.map(k => k.sh), p: r.katsayilar.map(k => k.p), alt: r.katsayilar.map(k => k.alt), r2: r.r2, dr2: r.duzeltilmis, dw: r.dw } });
  }
}
// EKK: yapay
for (let s = 0; s < 6; s++) {
  const n = 30 + s * 17, p = 1 + (s % 3);
  const x = Array.from({ length: p }, () => Array.from({ length: n }, () => normal() * (1 + s)));
  let u = 0; const y = Array.from({ length: n }, (_, i) => { u = 0.5 * u + normal(); return 2 + x.reduce((a, xi, j) => a + (j + 1) * 0.7 * xi[i], 0) + u; });
  const d = Array.from({ length: n }, (_, i) => c.donemEkle("2000-01", i));
  for (const [yontem, gecikme] of [["klasik", 0], ["hc1", 0], ["hac", 3]]) {
    const r = e.ekk(y, x, { yontem, gecikme, donemler: d });
    vakalar.ekk.push({ ad: "yapay " + s, yontem, gecikme, y, x, r: { katsayi: r.katsayilar.map(k => k.deger), sh: r.katsayilar.map(k => k.sh), p: r.katsayilar.map(k => k.p), alt: r.katsayilar.map(k => k.alt), r2: r.r2, dr2: r.duzeltilmis, dw: r.dw } });
  }
}
// ADF / KPSS: gerçek seriler (düzey ve fark), yapay rastgele yürüyüş ve AR(1)
const ts = [["TÜFE yıllık", yillik("tufe")], ["Yİ-ÜFE yıllık", yillik("yiufe")], ["TÜFE B yıllık", yillik("tufe_b")], ["Gıda aylık", aylik("hg01")], ["TÜFE aylık son 60", aylik("tufe").slice(-60)]];
for (let s = 0; s < 4; s++) { let a = 0; const n = 80 + 40 * s; ts.push(["yapay " + (s % 2 ? "AR(0.5)" : "rastgele yürüyüş") + " " + s, Array.from({ length: n }, (_, i) => ({ donem: c.donemEkle("2001-01", i), deger: a = (s % 2 ? 0.5 : 1) * a + normal() })) ]); }
for (const [ad, sr] of ts) for (const fark of [false, true]) for (const trend of [false, true]) {
  const deger = sr.map(p => p.deger);
  for (const gecikme of [0, 1, 4, "bic", "aic"]) {
    try { const r = e.adf(sr, { trend, fark, gecikme }); vakalar.adf.push({ ad, fark, trend, gecikme, y: deger, r }); } catch (err) { vakalar.adf.push({ ad, fark, trend, gecikme, hata: err.message }); }
  }
  for (const gecikme of ["auto", 0, 5]) {
    try { const r = e.kpss(sr, { trend, fark, gecikme }); vakalar.kpss.push({ ad, fark, trend, gecikme, y: deger, r }); } catch (err) { vakalar.kpss.push({ ad, fark, trend, gecikme, hata: err.message }); }
  }
}
writeFileSync(process.argv[3], JSON.stringify(vakalar));
console.log("EKK", vakalar.ekk.length, "ADF", vakalar.adf.length, "KPSS", vakalar.kpss.length, "hata", [...vakalar.adf, ...vakalar.kpss].filter(v => v.hata).length);
