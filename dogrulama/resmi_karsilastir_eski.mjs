// Eski (2003=100) seriyle üç kontrol: (a) çekirdek oranları ↔ eski tablo oranları,
// (b) TÜİK'in "manşet oranlar değişmedi" iddiası (eski tablo ↔ yeni tablo oranları),
// (c) F6 baz değiştirme ve F9 zincirleme ↔ TÜİK'in 2025=100'e taşıdığı endeks.
import * as c from "../src/cekirdek.js";
import { readFileSync, writeFileSync } from "node:fs";
const oku = (ad) => {
  const s = readFileSync(new URL(`./resmi/${ad}`, import.meta.url), "utf8").trim().split(/\r?\n/);
  const b = s[0].split(",");
  return s.slice(1).map((l) => Object.fromEntries(l.split(",").map((v, i) => [b[i], i ? (v === "" ? null : Number(v)) : v])));
};
const eski = oku("tuik_tufe_2003bazli.csv"), yeni = oku("tuik_tufe_2025bazli.csv");
const Y = new Map(yeni.map((k) => [k.donem, k]));
const sonuc = {};
// (a)
const eskiEndeks = eski.map((k) => ({ donem: k.donem, deger: k.endeks }));
const fn = { aylik: c.aylikDegisim, aralik: c.aralikaGoreDegisim, yillik: c.yillikDegisim, ort12: c.onIkiAylikOrtDegisim };
sonuc.a_cekirdek_eski_tablo = {};
for (const [ad, f] of Object.entries(fn)) {
  const m = new Map(f(eskiEndeks).map((x) => [x.donem, x.deger]));
  let n = 0, tam = 0; const fark = [];
  for (const k of eski) { const v = m.get(k.donem); if (v == null || k[ad] == null) continue; n++; c.yuvarla(v, 2) === k[ad] ? tam++ : fark.push(`${k.donem}: TÜİK ${k[ad]} araç ${c.yuvarla(v, 2)} (ham ${v.toFixed(4)})`); }
  sonuc.a_cekirdek_eski_tablo[ad] = { karsilastirilan: n, birebir: tam, farklar: fark };
}
// (b)
sonuc.b_eski_yeni_oranlar = {};
for (const ad of Object.keys(fn)) {
  let n = 0, ayni = 0; const fark = [];
  for (const k of eski) { const y = Y.get(k.donem); if (!y || k[ad] == null || y[ad] == null) continue; n++; k[ad] === y[ad] ? ayni++ : fark.push(`${k.donem}: eski ${k[ad]} yeni ${y[ad]}`); }
  sonuc.b_eski_yeni_oranlar[ad] = { karsilastirilan: n, ayni, farklar: fark };
}
// (c) F6: eski seriyi 2025 ortalamasına göre yeniden ölçekle → TÜİK'in 6 ondalıklı yeni endeksi
const f6 = c.bazDegistir(eskiEndeks, { yil: 2025 });
let n6 = 0, t6 = 0, maxF6 = 0; const f6fark = [];
for (const x of f6) { const y = Y.get(x.donem); if (!y) continue; n6++; const d = Math.abs(c.yuvarla(x.deger, 6) - y.endeks); maxF6 = Math.max(maxF6, d); d < 5e-7 ? t6++ : f6fark.push(`${x.donem}: TÜİK ${y.endeks} araç ${x.deger.toFixed(7)}`); }
sonuc.c_F6_baz_degistirme = { karsilastirilan: n6, alti_ondalikta_birebir: t6, en_buyuk_fark: maxF6, farklar: f6fark.slice(0, 15) };
// (c) F9: kullanıcının elinde eski seri (2003=100, ≤2025-12) + yeni seri (2025=100, yalnız 2025 ve 2026) var
const yeniKisa = yeni.filter((k) => k.donem >= "2025-01").map((k) => ({ donem: k.donem, deger: k.endeks }));
const z = c.zincirle(eskiEndeks, yeniKisa, { referans: { yil: 2025 } });
let n9 = 0, t9 = 0, maxF9 = 0;
for (const x of z.seri) { if (x.donem >= "2025-01") continue; const y = Y.get(x.donem); n9++; const d = Math.abs(c.yuvarla(x.deger, 6) - y.endeks); maxF9 = Math.max(maxF9, d); if (d < 5e-7) t9++; }
sonuc.c_F9_zincirleme = { katsayi: z.katsayi, eski_2025_ortalamasi: c.bazDegeri(eskiEndeks, { yil: 2025 }), karsilastirilan: n9, alti_ondalikta_birebir: t9, en_buyuk_fark: maxF9 };
// Zincirlenmiş seriden 2026 oranları da TÜİK'le aynı mı (uç: 2026-01 yıllık, 2025-12'yi kesen 12 aylık ort.)
const zy = new Map(c.yillikDegisim(z.seri).map((x) => [x.donem, x.deger]));
const zo = new Map(c.onIkiAylikOrtDegisim(z.seri).map((x) => [x.donem, x.deger]));
sonuc.c_F9_zincirli_seriden_2026 = yeni.filter((k) => k.donem >= "2026-01").map((k) => `${k.donem}: yıllık TÜİK ${k.yillik} araç ${c.yuvarla(zy.get(k.donem), 2)} | 12ay TÜİK ${k.ort12} araç ${c.yuvarla(zo.get(k.donem), 2)}`);
writeFileSync(new URL("./resmi_karsilastirma_eski.json", import.meta.url), JSON.stringify(sonuc, null, 1));
console.log(JSON.stringify(sonuc, null, 1));
