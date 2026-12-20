import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as g from "../src/grafik.js";
import { YERLESIK_TUFE } from "../src/veri.js";

test("çeyrek: kısa ve uzun etiketler, yıl işaretleri", () => {
  assert.equal(g.donemEtiketi("2024-Q3"), "2024 Ç3");
  assert.equal(g.donemEtiketi("2024-Q3", true), "2024 Ç3");
  assert.deepEqual(g.xIsaretleri("2024-Q1", "2024-Q4").map((t) => t.etiket), ["2024 Ç1", "2024 Ç2", "2024 Ç3", "2024 Ç4"]);
  assert.equal(g.xIsaretleri("2024-Q1", "2025-Q4").length, 4);
  assert.ok(g.xIsaretleri("2005-Q2", "2026-Q4").every((t) => t.donem.endsWith("Q1") && +t.etiket % 2 === 0));
  assert.ok(g.xIsaretleri("1990-Q1", "2026-Q4").every((t) => +t.etiket % 5 === 0));
});

test("çeyrek: SVG, çubuk, boşluk ve imleç koordinatları", () => {
  const seri = [{ donem: "2024-Q1", deger: 100 }, { donem: "2024-Q2", deger: 110 }, { donem: "2024-Q4", deger: 130 }];
  for (const tur of ["cizgi", "cubuk"]) {
    const { svg, yerlesim } = g.grafikCiz([{ ad: "GSYH", siklik: "ceyrek", seri }], { tur });
    assert.match(svg, /2024 Ç3/);
    assert.doesNotMatch(svg, /NaN|Infinity/);
    for (const d of ["2024-Q1", "2024-Q2", "2024-Q3", "2024-Q4"]) {
      assert.equal(g.xtenDonem(yerlesim, g.donemdenX(yerlesim, d)), d);
    }
    if (tur === "cizgi") assert.equal((svg.match(/<path d="([^"]+)"/)[1].match(/M/g) || []).length, 2);
  }
  assert.equal(g.ayFarki("2023-Q4", "2025-Q1"), 5);
});

test("çeyrek: grafik karışık sıklığı ve yanlış sıklık alanını reddeder", () => {
  const q = { ad: "Q", seri: [{ donem: "2024-Q1", deger: 100 }] };
  const a = { ad: "A", seri: [{ donem: "2024-01", deger: 100 }] };
  assert.throws(() => g.grafikCiz([q, a]), /aynı grafiğe.*yeniden başlat/);
  assert.throws(() => g.grafikCiz([{ ...q, siklik: "ay" }]), /uyuşmuyor/);
  assert.throws(() => g.grafikCiz([{ ad: "Karışık", seri: [...q.seri, ...a.seri] }]), /aynı seride/);
});

test("guzelAdim: 1-2-2,5-5 dizisi", () => {
  assert.equal(g.guzelAdim(100), 20);
  assert.equal(g.guzelAdim(12), 2.5);
  assert.equal(g.guzelAdim(0.9), 0.2);
  assert.equal(g.guzelAdim(70), 20); // 14 → 20
});

test("yEkseni: aralığı kapsar, ondalık adıma göre", () => {
  const e = g.yEkseni(3.1, 142.33);
  assert.ok(e.alt <= 3.1 && e.ust >= 142.33);
  assert.equal(e.ondalik, 0);
  assert.equal(g.yEkseni(0.1, 1.2).adim, 0.25); // 1,1/5 = 0,22 → 0,25
  assert.equal(g.yEkseni(0.1, 1.2).ondalik, 2);
  assert.equal(g.yEkseni(0, 0.5).ondalik, 1); // adım 0,1
  assert.equal(g.yEkseni(10, 22).ondalik, 1); // adım 2,5
  const cub = g.yEkseni(2, 5, true);
  assert.equal(cub.alt, 0); // sütunda sıfır dahil
});

test("xIsaretleri: uzun aralıkta yıl, kısada ay", () => {
  const uzun = g.xIsaretleri("2005-01", "2026-11");
  assert.ok(uzun.every((t) => t.donem.endsWith("-01")));
  assert.equal(uzun[0].etiket, "2006"); // ~22 yıl → 2 yılda bir, çift yıllar
  assert.ok(uzun.every((t) => Number(t.etiket) % 2 === 0));
  const kisa = g.xIsaretleri("2025-01", "2025-12");
  assert.equal(kisa[0].etiket, "Oca 25");
  assert.deepEqual(kisa.map((t) => t.etiket), ["Oca 25", "Nis 25", "Tem 25", "Eki 25"]); // 12 ayda çeyreklik
  assert.equal(g.xIsaretleri("2025-01", "2025-06").length, 6); // ≤8 ayda her ay
});

test("grafikCiz: tek seride lejant yok, uç etiketi Türkçe biçimli", () => {
  const { svg } = g.grafikCiz([{ ad: "A", seri: [{ donem: "2024-01", deger: 1000.5 }, { donem: "2024-02", deger: 1234.5 }] }], { baslik: "T", kaynak: "Kaynak: X" });
  assert.match(svg, /1\.234,50/);
  assert.doesNotMatch(svg, />A<\/text>/); // tek seride ad lejantta yazmaz
  assert.match(svg, /Kaynak: X/);
});

test("grafikCiz: eksik ayda çizgi kesilir (veri uydurulmaz)", () => {
  const seri = [{ donem: "2024-01", deger: 1 }, { donem: "2024-02", deger: 2 }, { donem: "2024-03", deger: null }, { donem: "2024-04", deger: 3 }];
  const { svg } = g.grafikCiz([{ ad: "A", seri }]);
  const d = svg.match(/<path d="([^"]+)"/)[1];
  assert.equal((d.match(/M/g) || []).length, 2);
});

test("grafikCiz: metin kaçışı", () => {
  const { svg } = g.grafikCiz([{ ad: "<b>", seri: [{ donem: "2024-01", deger: 1 }, { donem: "2024-02", deger: 2 }] }, { ad: "x&y", seri: [{ donem: "2024-01", deger: 1 }] }], { baslik: "a<b" });
  assert.doesNotMatch(svg, /<b>/);
  assert.match(svg, /a&lt;b/);
  assert.match(svg, /x&amp;y/);
});

test("grafikCiz: boş veri", () => {
  assert.match(g.grafikCiz([{ ad: "A", seri: [{ donem: "2024-01", deger: null }] }]).svg, /Çizilecek veri yok/);
});

test("xtenDonem / donemdenX tutarlı", () => {
  const { yerlesim } = g.grafikCiz([{ ad: "A", seri: Array.from({ length: 24 }, (_, i) => ({ donem: `202${4 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`, deger: i })) }]);
  for (const d of ["2024-01", "2024-07", "2025-12"]) assert.equal(g.xtenDonem(yerlesim, g.donemdenX(yerlesim, d)), d);
});

test("yerleşik TÜFE = resmî CSV (birebir)", () => {
  const csv = readFileSync(new URL("../dogrulama/resmi/tuik_tufe_2025bazli.csv", import.meta.url), "utf8").trim().split(/\r?\n/).slice(1);
  assert.equal(YERLESIK_TUFE.seri.length, csv.length);
  csv.forEach((l, i) => {
    const [d, e] = l.split(",");
    assert.equal(YERLESIK_TUFE.seri[i].donem, d);
    assert.equal(YERLESIK_TUFE.seri[i].deger, Number(e));
  });
  assert.equal(YERLESIK_TUFE.son, csv.at(-1).split(",")[0]);
});

test("denetim: çok yakın değerlerde eksen döngüsü sonlanır", () => {
  assert.ok(g.yEkseni(100, 100.00000000000001).ticks.length < 20);
  assert.ok(g.yEkseni(1e16, 1e16 + 2).ticks.length < 20);
});

test("denetim: çok küçük sayılarda eksen etiketleri ayırt edilir", () => {
  const e = g.yEkseni(1e-8, 2e-8);
  assert.ok(e.ondalik >= 9);
});

test("grafik: uzun adlı dört seride lejant alt satıra geçer, uç etiketi kısalır ama değer tam kalır", () => {
  const seri = (k) => YERLESIK_TUFE.seri.slice(-24).map((p) => ({ donem: p.donem, deger: p.deger * k }));
  const uzun = "Konut, su, elektrik, gaz ve diğer yakıtlar ile çok uzun bir resmî grup adı, yıllık %";
  const seriler = [1, 1.1, 1.2, 1.3].map((k, i) => ({ ad: `${uzun} ${i}`, seri: seri(k) }));
  const { svg } = g.grafikCiz(seriler, { genislik: 960, yukseklik: 540, ondalik: 2 });
  const W = Number(/viewBox="0 0 (\d+)/.exec(svg)[1]);
  // Lejant öğeleri farklı satırlarda (y değerleri) ve hiçbiri sağ kenarı aşmıyor
  const lejantY = new Set([...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="14"/g)].map((m) => m[2]));
  assert.ok(lejantY.size > 1, "lejant tek satıra sıkışmamalı");
  for (const m of svg.matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="14"/g)) assert.ok(Number(m[1]) < W - 24);
  // Uç etiketlerinde kısaltma işareti ve tam değer var
  const son = g.grafikCiz([seriler[0]], {}).svg; // tek seride ad yazılmaz
  assert.ok(!/…/.test(son));
  const uc = [...svg.matchAll(/font-weight="600"[^>]*>([^<]+)</g)].map((m) => m[1]).filter((t) => /\d,\d\d$/.test(t));
  assert.equal(uc.length, 4);
  assert.ok(uc.every((t) => t.includes("…")));
  const deger = (k) => (YERLESIK_TUFE.seri.at(-1).deger * k).toFixed(2).replace(".", ",");
  assert.ok(uc.some((t) => t.endsWith(deger(1))));
});
