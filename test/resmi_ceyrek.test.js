// Çeyreklik hesapların resmî veriyle karşılaştırması (kaynak: dogrulama/resmi/KAYNAK.md, "Çeyreklik sınama").
// TÜİK, Dönemsel GSYH III. Çeyrek 2026 bülteni: harcama yöntemiyle zincirlenmiş hacim (2009=100) ve
// "bir önceki yılın aynı çeyreğine göre" değişim oranları. Veri araca, kullanıcının yapıştıracağı gibi
// "2024 I" dönem yazımı ve Türkçe ondalıkla bir metin tablo olarak verilir; böylece okuma da sınanır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as c from "../src/cekirdek.js";

const satirlar = readFileSync(new URL("../dogrulama/resmi/tuik_gsyh_harcama_zincirlenmis.csv", import.meta.url), "utf8")
  .trim().split(/\r?\n/).slice(1).map((l) => l.split(","));
const bilesenler = [...new Set(satirlar.map((s) => s[0]))];
const ROMA = ["I", "II", "III", "IV"];
const yaz = (d) => `${d.slice(0, 4)} ${ROMA[Number(d.slice(-1)) - 1]}`;
const tr = (v) => String(v).replace(".", ",");

test("resmî çeyreklik: yedi bileşenin yıllık büyümesi TÜİK oranlarıyla aynı (hacim ve endeksten)", () => {
  assert.equal(bilesenler.length, 7);
  let sayi = 0;
  for (const b of bilesenler) {
    const k = satirlar.filter((s) => s[0] === b);
    for (const [sutun, ad] of [[2, "hacim"], [3, "endeks"]]) {
      const metin = [`Dönem\t${b} ${ad}`, ...k.map((s) => `${yaz(s[1])}\t${tr(s[sutun])}`)].join("\n");
      const r = c.tabloOku(metin, "otomatik");
      const seri = r.seriler[0];
      assert.equal(seri.siklik, "ceyrek", b);
      assert.equal(seri.seri.length, k.length, `${b} ${ad}: tüm çeyrekler okunmalı`);
      const hesap = new Map(c.yillikDegisim(seri.seri).map((p) => [p.donem, p.deger]));
      for (const s of k) {
        const resmi = s[4] === "" ? null : Number(s[4]);
        const h = hesap.get(s[1]);
        if (resmi === null || h === null || h === undefined) continue; // 2024 çeyreklerinin bir yıl öncesi tabloda yok
        assert.ok(Math.abs(h - resmi) < 0.005, `${b} ${ad} ${s[1]}: araç ${h}, TÜİK ${resmi}`);
        sayi++;
      }
    }
  }
  assert.equal(sayi, 2 * (satirlar.length - 7 * 4)); // Her bileşenin ilk dört çeyreğinde karşılaştırma yok.
});

test("resmî çeyreklik: bülten manşeti — GSYH 2026 Ç3 yıllık %3,0", () => {
  const k = satirlar.filter((s) => s[0] === "GSYH");
  const seri = k.map((s) => ({ donem: s[1], deger: Number(s[2]) }));
  const son = c.yillikDegisim(seri).find((p) => p.donem === "2026-Q3").deger;
  assert.equal(c.yuvarla(son, 1), 3.0);
});

import { GSYH } from "../src/veri.js";
import { excelTarih } from "../src/excel.js";

test("makro paneldeki yedi bileşenin tüm yayımlanmış oranları CSV ile aynı",()=>{
  assert.deepEqual(GSYH,satirlar.map(([ad,donem,,,v])=>({ad,donem,deger:Number(v)})));
  assert.equal(GSYH.filter(x=>x.donem==="2026-Q3").length,7);
});

test("Excel seri tarihleri iki takvimde aynı güne dönüşür",()=>{
  assert.equal(excelTarih(45292,false),"2024-01-01");
  assert.equal(excelTarih(45292-1462,true),"2024-01-01");
  assert.equal(excelTarih(1,false),"1900-01-01");
  assert.throws(()=>excelTarih(60,false));
  assert.throws(()=>excelTarih(NaN,false));
});
