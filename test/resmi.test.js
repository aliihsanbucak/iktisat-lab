// Resmî veriyle kalıcı karşılaştırma testleri (kaynaklar: dogrulama/resmi/KAYNAK.md).
// Beklenen istisnalar açıkça listelenir; yeni bir fark çıkarsa test kırılır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as c from "../src/cekirdek.js";
import { RESMI_SERILER, YERLESIK_TUFE } from "../src/veri.js";

const oku = (ad) => {
  const s = readFileSync(new URL(`../dogrulama/resmi/${ad}`, import.meta.url), "utf8").trim().split(/\r?\n/);
  const b = s[0].split(",");
  return s.slice(1).map((l) => Object.fromEntries(l.split(",").map((v, i) => [b[i], i ? (v === "" ? null : Number(v)) : v])));
};
const yeni = oku("tuik_tufe_2025bazli.csv"); // 2005-01..2026-11, [2025=100]
const eski = oku("tuik_tufe_2003bazli.csv"); // 2005-01..2025-12, [2003=100]
const endeks = (t) => t.map((k) => ({ donem: k.donem, deger: k.endeks }));
const FN = { aylik: c.aylikDegisim, aralik: c.aralikaGoreDegisim, yillik: c.yillikDegisim, ort12: c.onIkiAylikOrtDegisim };

function farklar(tablo) {
  const out = [];
  let n = 0;
  for (const [ad, f] of Object.entries(FN)) {
    const m = new Map(f(endeks(tablo)).map((x) => [x.donem, x.deger]));
    for (const k of tablo) {
      const v = m.get(k.donem);
      if (v == null || k[ad] == null) continue;
      n++;
      if (c.yuvarla(v, 2) !== k[ad]) out.push(`${ad} ${k.donem}`);
    }
  }
  return { n, out };
}

test("TÜİK 2025=100 tablosu: dört oran, araç = TÜİK (tek bilinen istisna)", () => {
  const { n, out } = farklar(yeni);
  assert.equal(n, 1004 + 4 * yeni.filter(x=>x.donem > '2026-11').length);
  // 2012-04 aylık: TÜİK'in 6 ondalığa yuvarlayarak yayımladığı endeksle oran tam 1,515 sınırında
  // (olası aralık 1,51498–1,51502); TÜİK yuvarlanmamış eski seriden 1,52 hesaplamış. YONTEM.md §Resmî karşılaştırma.
  assert.deepEqual(out, ["aylik 2012-04"]);
});

test("TÜİK 2003=100 tablosu: dört oran, araç = TÜİK, istisnasız", () => {
  const { n, out } = farklar(eski);
  assert.equal(n, 960);
  assert.deepEqual(out, []);
});

test("F6: eski seri / 2025 ortalaması × 100 = TÜİK'in 2025=100 serisi (6 ondalık)", () => {
  // TÜİK metodoloji dokümanı 2026, PDF s. 44: "her bir endeks değeri, 2025 yılının ortalama
  // endeksine bölünerek 100 ile çarpılır"
  const Y = new Map(yeni.map((k) => [k.donem, k.endeks]));
  const fark = c.bazDegistir(endeks(eski), { yil: 2025 })
    .filter((x) => Math.abs(c.yuvarla(x.deger, 6) - Y.get(x.donem)) >= 5e-7)
    .map((x) => x.donem);
  // 2005-01/02: TÜİK yeni değerleri eski serinin yuvarlanmamış halinden üretmiş
  // (geri dönüştürülünce 114,4856 ve 114,5131; ikisi de yayımlanan 114,49 / 114,51'e yuvarlanır).
  assert.deepEqual(fark, ["2005-01", "2005-02"]);
});

test("F9: eski seri + yeni seri (2025 ortalaması referans) → 2026 oranları TÜİK ile aynı", () => {
  const yeniKisa = endeks(yeni.filter((k) => k.donem >= "2025-01"));
  const { seri } = c.zincirle(endeks(eski), yeniKisa, { referans: { yil: 2025 } });
  const y = new Map(c.yillikDegisim(seri).map((x) => [x.donem, x.deger]));
  const o = new Map(c.onIkiAylikOrtDegisim(seri).map((x) => [x.donem, x.deger]));
  for (const k of yeni.filter((k) => k.donem >= "2026-01")) {
    assert.equal(c.yuvarla(y.get(k.donem), 2), k.yillik, `yıllık ${k.donem}`);
    assert.equal(c.yuvarla(o.get(k.donem), 2), k.ort12, `12 ay ort. ${k.donem}`);
  }
});

test("Bülten manşetleri: Kasım 2026 ve Aralık 2025", () => {
  // Kasım 2026 bülteni (sayı 58299): 1,11 / 28,94 / 30,08 / 31,13
  // Aralık 2025 bülteni (sayı 58294): 0,89 / 30,89 / 30,89 / 34,88
  const s = endeks(yeni);
  const al = (f, d) => c.yuvarla(f(s).find((x) => x.donem === d).deger, 2);
  assert.deepEqual(["aylik", "aralik", "yillik", "ort12"].map((a) => al(FN[a], "2026-11")), [1.11, 28.94, 30.08, 31.13]);
  assert.deepEqual(["aylik", "aralik", "yillik", "ort12"].map((a) => al(FN[a], "2025-12")), [0.89, 30.89, 30.89, 34.88]);
});

test("gömülü resmî seriler: kimlik, birim, kaynak, son ve sıralı tekrarsız dönemler", () => {
  const gruplar = Array.from({ length: 13 }, (_, i) => `hg${String(i + 1).padStart(2, "0")}`);
  assert.deepEqual(RESMI_SERILER.map((s) => s.id), ["tufe", "tufe_b", "tufe_c", "yiufe", "ma_genel", "ma_b", "ma_c", ...gruplar]);
  assert.equal(YERLESIK_TUFE, RESMI_SERILER[0]);
  for (const s of RESMI_SERILER) {
    for (const alan of ["ad", "kaynak", "kaynakKisa", "son"]) assert.ok(s[alan]?.trim(), `${s.id}: ${alan}`);
    assert.equal(s.siklik, "ay");
    assert.equal(s.birim, s.id.startsWith("ma_") ? "%" : "Endeks");
    assert.ok(s.seri.length);
    assert.equal(s.son, s.seri.at(-1).donem);
    for (const [i, p] of s.seri.entries()) {
      assert.match(p.donem, /^\d{4}-(0[1-9]|1[0-2])$/);
      assert.ok(Number.isFinite(p.deger), `${s.id} ${p.donem}`);
      if (i) assert.ok(s.seri[i - 1].donem < p.donem, `${s.id}: artan ve tekrarsız`);
    }
  }
});

test("gömülü yedi seri CSV sütunlarıyla birebir aynı, boş hücreler satır üretmez", () => {
  const esleme = [
    ["tufe", "tuik_tufe_2025bazli.csv", "endeks"],
    ["tufe_b", "tuik_ozel_kapsamli_2025bazli.csv", "B_endeks"],
    ["tufe_c", "tuik_ozel_kapsamli_2025bazli.csv", "C_endeks"],
    ["yiufe", "tuik_yiufe_2003bazli.csv", "yiufe_endeks"],
    ["ma_genel", "tuik_tufe_mevsim_arindirilmis.csv", "genel_aylik"],
    ["ma_b", "tuik_tufe_mevsim_arindirilmis.csv", "B_aylik"],
    ["ma_c", "tuik_tufe_mevsim_arindirilmis.csv", "C_aylik"],
  ];
  for (const [id, dosya, sutun] of esleme) {
    const beklenen = oku(dosya).filter((r) => r[sutun] !== null).map((r) => ({ donem: r.donem, deger: r[sutun] }));
    assert.deepEqual(RESMI_SERILER.find((s) => s.id === id).seri, beklenen, id);
  }
});

for (const [id, aylik, yillik] of [["tufe_b", 1.04, 28.17], ["tufe_c", 0.94, 27.92]]) {
  test(`gömülü ${id}: Kasım 2026 aylık ve yıllık oranları TÜİK ile aynı`, () => {
    const { seri } = RESMI_SERILER.find((s) => s.id === id);
    const al = (f) => c.yuvarla(f(seri).find((p) => p.donem === "2026-11").deger, 2);
    assert.equal(al(c.aylikDegisim), aylik);
    assert.equal(al(c.yillikDegisim), yillik);
  });
}

test("gömülü Yİ-ÜFE: Kasım 2026 dört oran TÜİK ile aynı", () => {
  const { seri } = RESMI_SERILER.find((s) => s.id === "yiufe");
  assert.deepEqual(Object.values(FN).map((f) => c.yuvarla(f(seri).find((p) => p.donem === "2026-11").deger, 2)), [1.31, 27.05, 28, 27.89]);
});

test("gömülü arındırılmış genel TÜFE: Kasım 2026 yayımlanan aylık oranı", () => {
  const { seri } = RESMI_SERILER.find((s) => s.id === "ma_genel");
  if (seri.at(-1).donem === "2026-11") assert.equal(c.yuvarla(seri.at(-1).deger, 2), 1.71); // Yeni bültenler geçmişi revize eder.
  assert.equal(seri.at(-1).deger, oku("tuik_tufe_mevsim_arindirilmis.csv").at(-1).genel_aylik);
  assert.equal(seri[0].donem, "2005-02");
});

test("ana harcama grupları: gömülü 13 serinin Kasım 2026 oranları ve endeksi TÜİK kesit tablosuyla aynı", () => {
  // Beklenen değerler elle yazılmadı: dogrulama/resmi/tuik_tufe_ana_gruplar_kesit_Kasim2026.csv (resmi_ayikla_ek.py)
  const satirlar = readFileSync(new URL("../dogrulama/resmi/tuik_tufe_ana_gruplar_kesit_Kasim2026.csv", import.meta.url), "utf8")
    .trim().split(/\r?\n/).slice(1).map((l) => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((h) => h.replace(/,$/, "").replace(/^"|"$/g, "")));
  assert.equal(satirlar.length, 14);
  for (const [sira, adTablo, , aylik, aralik, yillik, ort12, endeksDeger] of satirlar) {
    const s = sira === "0" ? YERLESIK_TUFE : RESMI_SERILER.find((r) => r.id === `hg${sira}`);
    assert.ok(s, sira);
    if (sira !== "0") assert.ok(adTablo.startsWith(s.ad.replace(/^TÜFE \d+ /, "").replace(/ \(2025=100\)$/, "")), `${sira}: ${adTablo}`);
    const son = (fn) => c.yuvarla(fn(s.seri).find((p) => p.donem === "2026-11").deger, 2);
    assert.equal(son(c.aylikDegisim), Number(aylik), `${s.id} aylık`);
    assert.equal(son(c.aralikaGoreDegisim), Number(aralik), `${s.id} Aralık'a göre`);
    assert.equal(son(c.yillikDegisim), Number(yillik), `${s.id} yıllık`);
    assert.equal(son(c.onIkiAylikOrtDegisim), Number(ort12), `${s.id} 12 ay ort.`);
    assert.equal(c.yuvarla(s.seri.find((p) => p.donem === "2026-11").deger, 2), Number(endeksDeger), `${s.id} endeks`);
  }
});
