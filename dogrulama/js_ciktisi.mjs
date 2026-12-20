// Rastgele (tohumlu) serileri JS çekirdeğiyle dönüştürüp JSON'a yazar; pandas_karsilastir.py okur.
import * as c from "../src/cekirdek.js";
import { writeFileSync } from "node:fs";
let tohum = 20261219;
const rnd = () => ((tohum = (tohum * 1103515245 + 12345) % 2147483648) / 2147483648);
const vakalar = [];
for (let v = 0; v < 200; v++) {
  const n = 30 + Math.floor(rnd() * 60);
  const bas = c.donemNormalize(2000 + Math.floor(rnd() * 20), 1 + Math.floor(rnd() * 12));
  let x = 50 + rnd() * 500;
  const seri = [], fiyat = [];
  let p = 80 + rnd() * 100;
  for (let i = 0; i < n; i++) {
    x *= 1 + (rnd() - 0.4) * 0.08; p *= 1 + rnd() * 0.05;
    const donem = c.ayEkle(bas, i);
    // %8 olasılıkla değer boş, %4 olasılıkla satır hiç yok
    const r = rnd();
    if (r < 0.04) continue;
    seri.push({ donem, deger: r < 0.12 ? null : x });
    fiyat.push({ donem, deger: p });
  }
  const dolu = seri.filter((s) => s.deger !== null);
  const bazDonem = dolu[Math.floor(dolu.length / 2)].donem;
  const ciktilar = {
    aylik: c.aylikDegisim(seri), yillik: c.yillikDegisim(seri),
    aralik: c.aralikaGoreDegisim(seri), ort12: c.onIkiAylikOrtDegisim(seri),
    birikimli: c.birikimliDegisim(seri, bazDonem), ho3: c.hareketliOrtalama(seri, 3),
    reel: c.reelDeger(seri, fiyat, { donem: bazDonem }),
    baz: c.bazDegistir(seri, { donem: bazDonem }),
  };
  vakalar.push({ seri, fiyat, bazDonem, ciktilar });
}
writeFileSync(new URL("./js_ciktisi.json", import.meta.url), JSON.stringify(vakalar));
console.log("vaka:", vakalar.length);
