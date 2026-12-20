// Çekirdeği TÜİK resmî endeksine uygular, TÜİK'in yayımladığı oranlarla karşılaştırır.
import * as c from "../src/cekirdek.js";
import { readFileSync, writeFileSync } from "node:fs";
const satir = readFileSync(new URL("./resmi/tuik_tufe_2025bazli.csv", import.meta.url), "utf8").trim().split(/\r?\n/);
const bas = satir[0].split(",");
const kayit = satir.slice(1).map((l) => Object.fromEntries(l.split(",").map((v, i) => [bas[i], i ? (v === "" ? null : Number(v)) : v])));
const endeks = kayit.map((k) => ({ donem: k.donem, deger: k.endeks }));
const hesap = { aylik: c.aylikDegisim(endeks), aralik: c.aralikaGoreDegisim(endeks), yillik: c.yillikDegisim(endeks), ort12: c.onIkiAylikOrtDegisim(endeks) };
const rapor = { ozet: {}, farklar: [] };
for (const [ad, seri] of Object.entries(hesap)) {
  const m = new Map(seri.map((x) => [x.donem, x.deger]));
  let n = 0, tam = 0, bir = 0, fazla = 0;
  for (const k of kayit) {
    const v = m.get(k.donem);
    if (v === null || v === undefined || k[ad] === null) continue;
    n++;
    const y = c.yuvarla(v, 2), fark = Math.round((y - k[ad]) * 100);
    if (fark === 0) tam++;
    else {
      Math.abs(fark) === 1 ? bir++ : fazla++;
      rapor.farklar.push({ oran: ad, donem: k.donem, tuik: k[ad], arac: y, ham: v, fark_yuzde_puan: fark / 100 });
    }
  }
  rapor.ozet[ad] = { karsilastirilan: n, birebir: tam, fark_001: bir, fark_buyuk: fazla };
}
writeFileSync(new URL("./resmi_karsilastirma.json", import.meta.url), JSON.stringify(rapor, null, 1));
console.table(rapor.ozet);
for (const f of rapor.farklar) console.log(f.oran, f.donem, "TÜİK", f.tuik, "araç", f.arac, "ham", f.ham.toFixed(5));
