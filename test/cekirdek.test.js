// Elle hesaplanmış test vakaları. Her beklenen değerin hesabı yorumda yazılı.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as c from "../src/cekirdek.js";

test("çeyrek: tüm girdi biçimleri, Roma rakamları ve geçersiz çeyrekler", () => {
  for (const s of ["2024Q1", "2024-Q1", "2024 Q1", "Q1 2024", "2024/1Ç", "2024 1. Çeyrek", "I. Çeyrek 2024", "2024-I", "Ç1 2024", "2024 I", "2024 I. Çeyrek", "1. Çeyrek 2024", "2024-Ç1", "2024 Ç1", "2024:Q1"]) {
    assert.equal(c.donemCoz(s), "2024-Q1", s);
    assert.equal(c.tabloOku(`Dönem;X\n${s};100`).seriler[0].siklik, "ceyrek", s);
  }
  for (const [r, q] of [["II", 2], ["III", 3], ["IV", 4]]) {
    assert.equal(c.donemCoz(`${r}. Çeyrek 2024`), `2024-Q${q}`);
    assert.equal(c.donemCoz(`2024-${r}`), `2024-Q${q}`);
  }
  for (const s of ["2024Q0", "2024Q5", "2024-V", "2024-IIII", "Ç5 2024"]) assert.equal(c.donemCoz(s), null);
});

test("çeyrek: dönem aritmetiği, yıl geçişleri ve aylık API", () => {
  assert.deepEqual(c.donemParcala("2024-02"), { yil: 2024, ay: 2 });
  assert.deepEqual(c.donemParcala("2024-Q3"), { yil: 2024, ceyrek: 3 });
  assert.equal(c.donemNormalize(2024, 3, "ceyrek"), "2024-Q3");
  assert.equal(c.donemNormalize(2024, 5, "ceyrek"), null);
  assert.equal(c.donemEkle("2024-Q4", 1), "2025-Q1");
  assert.equal(c.ayEkle("2024-Q1", -5), "2022-Q4");
  assert.equal(c.donemFarki("2023-Q4", "2025-Q2"), 6);
  assert.equal(c.donemFarki("2025-Q2", "2023-Q4"), -6);
  assert.throws(() => c.donemFarki("2024-01", "2024-Q1"), /Aylık ve çeyreklik/);
});

test("çeyrek: tablo sıklığı, başlıksız okuma, sıralama ve eksik dönem uyarısı", () => {
  const r = c.tabloOku("2024Q4;140;280\n2024Q1;100;200\n2024Q2;110;220");
  assert.deepEqual(r.seriler.map((s) => s.siklik), ["ceyrek", "ceyrek"]);
  assert.deepEqual(r.seriler[0].seri.map((p) => p.donem), ["2024-Q1", "2024-Q2", "2024-Q4"]);
  assert.ok(r.uyarilar.some((u) => /1 eksik çeyrek.*2024-Q3/.test(u)));
  assert.equal(c.tabloOku("D;X\n2024-01;100").seriler[0].siklik, "ay");
});

test("çeyrek: karışık sıklık tablo ve çekirdekte reddedilir", () => {
  for (const t of ["D;X\n2024-01;100\n2024Q2;120", "2024Q1;120\n2024-02;100", "D;X\n2024Q1;\n15.04.2024;100"]) {
    assert.throws(() => c.tabloOku(t), /aynı tabloda aylık ve çeyreklik/i);
  }
  assert.throws(() => c.aylikDegisim([{ donem: "2024-Q1", deger: 100 }, { donem: "2024-04", deger: 110 }]), /Aylık ve çeyreklik/);
});

test("çeyrek F1–F3: önceki çeyrek, aynı çeyrek ve önceki Q4", () => {
  const s = seriYap("2023-Q4", [100, 110, 121, 133.1, 146.41]);
  assert.equal(c.aylikDegisim(s)[0].deger, null);
  for (const p of c.aylikDegisim(s).slice(1)) yakin(p.deger, 10);
  assert.equal(c.yillikDegisim(s)[3].deger, null);
  yakin(c.yillikDegisim(s)[4].deger, 46.41); // 146,41 / 100 − 1
  yakin(c.aralikaGoreDegisim(s)[2].deger, 21); // 2024 Q2 / 2023 Q4
  yakin(c.aralikaGoreDegisim(s)[4].deger, 46.41);
  const eksik = [s[0], s[2]];
  assert.equal(c.aylikDegisim(eksik)[1].deger, null); // Q1 yok, Q4'e kaymaz
});

test("çeyrek F4: iki dört çeyrek ortalaması ve eksik pencere", () => {
  const s = seriYap("2023-Q1", [100, 200, 300, 400, 120, 240, 360, 480]);
  const r = c.onIkiAylikOrtDegisim(s);
  assert.ok(r.slice(0, 7).every((p) => p.deger === null));
  yakin(r[7].deger, 20); // ort 300 / ort 250 − 1 = %20, toplam 1200/1000 da aynı
  s[1].deger = null;
  assert.equal(c.onIkiAylikOrtDegisim(s)[7].deger, null);
  s.splice(1, 1);
  assert.equal(c.onIkiAylikOrtDegisim(s).at(-1).deger, null);
});

test("çeyrek F5: birikim, başlangıç öncesi ve eksik başlangıç", () => {
  const s = seriYap("2024-Q1", [100, 200, 250]);
  assert.deepEqual(c.birikimliDegisim(s, "2024-Q2").map((p) => p.deger), [null, 0, 25]);
  assert.throws(() => c.birikimliDegisim(s, "2023-Q4"), /pozitif değer yok/);
});

test("çeyrek F6: dört çeyrek baz yılı, tek çeyrek ve oranların korunması", () => {
  const s = seriYap("2024-Q1", [100, 200, 300, 400]); // ortalama 250
  assert.equal(c.bazDegeri(s, { yil: 2024 }), 250);
  assert.deepEqual(c.bazDegistir(s, { yil: 2024 }).map((p) => p.deger), [40, 80, 120, 160]);
  assert.deepEqual(c.bazDegistir(s, { donem: "2024-Q2" }).map((p) => p.deger), [50, 100, 150, 200]);
  yakin(c.aylikDegisim(c.bazDegistir(s, { yil: 2024 }))[2].deger, 50);
  assert.throws(() => c.bazDegistir(s.slice(1), { yil: 2024 }), /veri eksik/);
});

test("çeyrek: aylık endeks üç tam ayla ortalamaya çevrilir", () => {
  const a = seriYap("2024-01", [90, 100, 110, 180, 200, 220, 300, null, 330, 400, 410]);
  assert.deepEqual(c.ceyregeCevir(a, "ortalama").map((p) => p.deger), [100, 200, null, null]);
  assert.deepEqual(c.ceyregeCevir([a[1], ...a.slice(2, 6)]).map((p) => p.deger), [null, 200]);
  assert.deepEqual(c.ceyregeCevir([a[0], ...a.slice(9)]).map((p) => p.deger), [null, null, null, null]);
  assert.deepEqual(c.ceyregeCevir([]), []);
  assert.throws(() => c.ceyregeCevir(a, "toplam"), /ortalama/);
  assert.throws(() => c.ceyregeCevir(seriYap("2024-Q1", [100])), /aylık seri/);
});

test("çeyrek F7: aylık ve çeyreklik fiyat endeksi, baz çeyreği ve yılı", () => {
  const n = seriYap("2024-Q1", [1000, 1200, 1400, 1600]);
  const p = seriYap("2024-01", [90, 100, 110, 180, 200, 220, 290, 300, 310, 380, 400, 420]);
  const q = c.ceyregeCevir(p);
  assert.deepEqual(c.reelDeger(n, p, { donem: "2024-Q2" }), c.reelDeger(n, q, { donem: "2024-Q2" }));
  assert.deepEqual(c.reelDeger(n, p, { donem: "2024-Q2" }).map((p) => p.deger), [2000, 1200, 1400 * 2 / 3, 800]);
  assert.equal(c.reelDeger(n, q, { yil: 2024 })[0].deger, 2500); // P_B = (100+200+300+400)/4=250
  p[4].deger = null;
  assert.equal(c.reelDeger(n, p, { donem: "2024-Q1" })[1].deger, null);
  assert.throws(() => c.reelDeger(n, p, { yil: 2024 }), /baz dönemi için veri eksik/);
  assert.throws(() => c.reelDeger(p, q, { yil: 2024 }), /sıklığıyla eşleşmeli/);
});

test("çeyrek F8: k çeyrek ortalaması ve eksik çeyrek", () => {
  const s = seriYap("2023-Q4", [100, 200, 300, 400]);
  assert.deepEqual(c.hareketliOrtalama(s, 2).map((p) => p.deger), [null, 150, 250, 350]);
  s.splice(1, 1);
  assert.deepEqual(c.hareketliOrtalama(s, 2).map((p) => p.deger), [null, null, 350]);
});

test("çeyrek F9: ilk ortak çeyrek, yıl referansı, boşluk ve sıçrama", () => {
  const eski = seriYap("2023-Q4", [100, 110, 120, 130, 140]);
  const yeni = seriYap("2024-Q1", [55, 60, 65, 70]);
  const z = c.zincirle(eski, yeni);
  assert.equal(z.katsayi, 0.5);
  assert.equal(z.gecis, "2024-Q1");
  assert.deepEqual(z.seri.map((p) => p.deger), [50, 55, 60, 65, 70]);
  yakin(z.gecisFarki, 0);
  assert.equal(c.zincirle(eski, yeni, { referans: { yil: 2024 } }).katsayi, 0.5);
  yeni[1].deger = null;
  assert.equal(c.zincirle(eski, yeni).seri[2].deger, null);
  yeni[1].deger = 60; yeni[3].deger = 140;
  assert.ok(Math.abs(c.zincirle(eski, yeni, { referans: { yil: 2024 } }).gecisFarki) > 1);
  assert.throws(() => c.zincirle(eski, seriYap("2024-01", [100])), /aynı sıklıkta/);
});

const yakin = (a, b, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol, `beklenen ${b}, çıkan ${a}`);

// Yardımcı: "2020-01"den başlayan ardışık aylık seri
const seriYap = (bas, degerler) =>
  degerler.map((deger, i) => ({ donem: c.ayEkle(bas, i), deger }));
const degerAl = (seri, donem) => seri.find((x) => x.donem === donem)?.deger;

// ---------------------------------------------------------------- dönem

test("ayEkle: yıl geçişleri ve negatif", () => {
  assert.equal(c.ayEkle("2024-12", 1), "2025-01");
  assert.equal(c.ayEkle("2024-01", -1), "2023-12");
  assert.equal(c.ayEkle("2024-03", -12), "2023-03");
  assert.equal(c.ayEkle("2024-03", -27), "2021-12"); // 2024-03 −24 = 2022-03, −3 = 2021-12
});

// ---------------------------------------------------------------- F1–F5

test("F1 aylık değişim", () => {
  const s = seriYap("2024-01", [100, 110, 99]);
  const r = c.aylikDegisim(s);
  assert.equal(r[0].deger, null); // önceki ay yok → null (0 değil)
  yakin(r[1].deger, 10); // 110/100 − 1 = %10
  yakin(r[2].deger, -10); // 99/110 − 1 = −%10
});

test("F1 eksik ayda yanlış aya kaymaz", () => {
  // 2024-02 hiç yok: 2024-03'ün önceki ayı 2024-02 olmalı → null
  const s = [
    { donem: "2024-01", deger: 100 },
    { donem: "2024-03", deger: 120 },
  ];
  assert.equal(c.aylikDegisim(s)[1].deger, null);
});

test("F2 yıllık değişim (önceki yılın aynı ayı)", () => {
  // 2023-01..2024-12: 2023 ayları 100, 2024 ayları 100 + ay no
  const v = [...Array(12).fill(100), ...Array.from({ length: 12 }, (_, i) => 101 + i)];
  const r = c.yillikDegisim(seriYap("2023-01", v));
  assert.equal(degerAl(r, "2023-12"), null);
  yakin(degerAl(r, "2024-01"), 1); // 101/100 − 1
  yakin(degerAl(r, "2024-12"), 12); // 112/100 − 1
});

test("F3 önceki yılın Aralık ayına göre", () => {
  // 2023-12 = 200; 2024-03 = 230 → %15; 2024-12 = 250 → %25
  const s = [
    { donem: "2023-12", deger: 200 },
    { donem: "2024-03", deger: 230 },
    { donem: "2024-12", deger: 250 },
    { donem: "2025-01", deger: 255 },
  ];
  const r = c.aralikaGoreDegisim(s);
  assert.equal(degerAl(r, "2023-12"), null); // 2022-12 yok
  yakin(degerAl(r, "2024-03"), 15);
  yakin(degerAl(r, "2024-12"), 25);
  yakin(degerAl(r, "2025-01"), 2); // 255/250 − 1 = %2 (artık baz 2024-12)
});

test("F2 = F3 Aralık ayında", () => {
  const v = Array.from({ length: 24 }, (_, i) => 100 * 1.02 ** i);
  const s = seriYap("2023-01", v);
  yakin(degerAl(c.yillikDegisim(s), "2024-12"), degerAl(c.aralikaGoreDegisim(s), "2024-12"));
});

test("F4 on iki aylık ortalamalara göre", () => {
  // 2023: 100..111 → ort 105,5 ; 2024: 112..123 → ort 117,5
  // (117,5 / 105,5 − 1) × 100 = 12/105,5 × 100 = 11,374407582938...
  const v = Array.from({ length: 24 }, (_, i) => 100 + i);
  const r = c.onIkiAylikOrtDegisim(seriYap("2023-01", v));
  yakin(degerAl(r, "2024-12"), (12 / 105.5) * 100);
  yakin(degerAl(r, "2024-12"), 11.374407582938389, 1e-12);
  assert.equal(degerAl(r, "2024-11"), null); // 24 ay yok
});

test("F4 24 aydan biri boşsa null", () => {
  const v = Array.from({ length: 24 }, (_, i) => 100 + i);
  v[5] = null;
  assert.equal(degerAl(c.onIkiAylikOrtDegisim(seriYap("2023-01", v)), "2024-12"), null);
});

test("F5 birikimli değişim", () => {
  const s = seriYap("2024-01", [80, 100, 120]);
  const r = c.birikimliDegisim(s, "2024-02");
  assert.equal(r[0].deger, null); // başlangıçtan önce
  yakin(r[1].deger, 0);
  yakin(r[2].deger, 20);
});

// ---------------------------------------------------------------- F6 baz

test("F6 baz yılı değiştirme: yıl ortalaması 100 olur", () => {
  // 2020: 100..111, ort 105,5 → 211 değeri 211/105,5×100 = 200
  const v = [...Array.from({ length: 12 }, (_, i) => 100 + i), 211];
  const r = c.bazDegistir(seriYap("2020-01", v), { yil: 2020 });
  yakin(degerAl(r, "2021-01"), 200);
  const ort = r.slice(0, 12).reduce((t, x) => t + x.deger, 0) / 12;
  yakin(ort, 100);
});

test("F6 baz değiştirme oranları değiştirmez", () => {
  const v = Array.from({ length: 30 }, (_, i) => 50 + 3 * i + (i % 5));
  const s = seriYap("2020-01", v);
  const b = c.bazDegistir(s, { donem: "2021-06" });
  yakin(degerAl(b, "2021-06"), 100);
  for (const f of [c.aylikDegisim, c.yillikDegisim, c.onIkiAylikOrtDegisim]) {
    const a1 = f(s), a2 = f(b);
    a1.forEach((x, i) => (x.deger === null ? assert.equal(a2[i].deger, null) : yakin(a2[i].deger, x.deger, 1e-9)));
  }
});

test("F6 baz yılında ay eksikse hata", () => {
  const s = seriYap("2020-01", [100, 101, 102]);
  assert.throws(() => c.bazDegistir(s, { yil: 2020 }));
});

// ---------------------------------------------------------------- F7 reel

test("F7 reel değer", () => {
  // Fiyat: 2024-01 = 100, 2025-01 = 200. Maaş 2025-01'de 30.000.
  // 2024-01 fiyatlarıyla: 30.000 × 100/200 = 15.000
  const fiyat = [
    { donem: "2024-01", deger: 100 },
    { donem: "2025-01", deger: 200 },
  ];
  const maas = [
    { donem: "2024-01", deger: 20000 },
    { donem: "2025-01", deger: 30000 },
  ];
  const r = c.reelDeger(maas, fiyat, { donem: "2024-01" });
  yakin(degerAl(r, "2024-01"), 20000);
  yakin(degerAl(r, "2025-01"), 15000);
  // Reel değişim: 15.000/20.000 − 1 = −%25 = (1,5/2 − 1)
  // Fiyat serisi olmayan ayda null
  const r2 = c.reelDeger([{ donem: "2024-06", deger: 1 }], fiyat, { donem: "2024-01" });
  assert.equal(r2[0].deger, null);
});

// ---------------------------------------------------------------- F8 hareketli ortalama

test("F8 hareketli ortalama", () => {
  const r = c.hareketliOrtalama(seriYap("2024-01", [1, 2, 3, 10]), 3);
  assert.equal(r[1].deger, null);
  yakin(r[2].deger, 2); // (1+2+3)/3
  yakin(r[3].deger, 5); // (2+3+10)/3
});

// ---------------------------------------------------------------- F9 zincirleme

test("F9 zincirleme: katsayı ve değerler", () => {
  // Eski: 01=100, 02=110, 03=121 ; Yeni: 03=50, 04=55. Referans 03.
  // k = 50/121. Eski 01 → 100×50/121 = 41,32231404958678
  const eski = seriYap("2024-01", [100, 110, 121]);
  const yeni = seriYap("2024-03", [50, 55]);
  const { seri, katsayi } = c.zincirle(eski, yeni);
  yakin(katsayi, 50 / 121);
  yakin(degerAl(seri, "2024-01"), 5000 / 121);
  yakin(degerAl(seri, "2024-02"), 5500 / 121);
  assert.equal(degerAl(seri, "2024-03"), 50); // yeni olan yerde yeni değer
  assert.equal(degerAl(seri, "2024-04"), 55);
  // Oranlar korunur: 02/01 = %10, 04/03 = %10, 03/02 = 121/110 − 1 = %10
  const a = c.aylikDegisim(seri);
  yakin(degerAl(a, "2024-02"), 10);
  yakin(degerAl(a, "2024-03"), 10);
  yakin(degerAl(a, "2024-04"), 10);
});

test("F9 yıl ortalamasıyla referans", () => {
  const eski = seriYap("2024-01", Array.from({ length: 12 }, (_, i) => 200 + 2 * i)); // ort 211
  const yeni = seriYap("2024-01", Array.from({ length: 13 }, (_, i) => 100 + i)); // 2024 ort 105,5
  const { katsayi } = c.zincirle(eski, yeni, { referans: { yil: 2024 } });
  yakin(katsayi, 0.5); // 105,5 / 211
});

test("F9 ortak dönem yoksa hata", () => {
  assert.throws(() => c.zincirle(seriYap("2020-01", [1, 2]), seriYap("2021-01", [1, 2])));
});

// ---------------------------------------------------------------- yuvarlama, biçim

test("yuvarla: yarım sıfırdan uzağa, ikili gösterim hatası yok", () => {
  assert.equal(c.yuvarla(1.005, 2), 1.01); // düz Math.round(1.005*100)/100 = 1,00 verirdi
  assert.equal(c.yuvarla(2.345, 2), 2.35);
  assert.equal(c.yuvarla(-2.345, 2), -2.35);
  assert.equal(c.yuvarla(30.885, 2), 30.89);
  assert.equal(c.yuvarla(0.0049, 2), 0);
  assert.equal(c.yuvarla(null), null);
});

test("sayiBicimle Türkçe", () => {
  assert.equal(c.sayiBicimle(1234.5), "1.234,50");
  assert.equal(c.sayiBicimle(-0.125), "−0,13");
  assert.equal(c.sayiBicimle(1234567.891, 1), "1.234.567,9");
  assert.equal(c.sayiBicimle(null), "");
});

// ---------------------------------------------------------------- girdi

test("sayiCoz", () => {
  assert.equal(c.sayiCoz("1.234,56"), 1234.56);
  assert.equal(c.sayiCoz("1,234.56"), 1234.56);
  assert.equal(c.sayiCoz("446.45"), 446.45);
  assert.equal(c.sayiCoz("446,45"), 446.45);
  assert.equal(c.sayiCoz("1.234.567"), 1234567);
  assert.equal(c.sayiCoz("−3,5"), -3.5);
  assert.equal(c.sayiCoz(" 12 345,6 "), 12345.6);
  assert.equal(c.sayiCoz("1.234", "virgul"), 1234);
  assert.equal(c.sayiCoz(""), null);
  assert.equal(c.sayiCoz("-"), null);
  assert.equal(c.sayiCoz("abc"), null);
});

test("donemCoz biçimleri", () => {
  const vakalar = {
    "2024-01": "2024-01", "2024-1": "2024-01", "2024/11": "2024-11", "2024M03": "2024-03",
    "01-2024": "2024-01", "1-2024": "2024-01", "12.2024": "2024-12",
    "Oca 2024": "2024-01", "Ocak 2024": "2024-01", "ŞUBAT 2024": "2024-02",
    "Ağu-2024": "2024-08", "agustos 2024": "2024-08", "2024 Aralık": "2024-12",
    "Kasım 2025": "2025-11", "İkinci": null, "2024-13": null, "Jan 2024": "2024-01",
    "2024-01-31": "2024-01", "31.01.2024": "2024-01",
  };
  for (const [g, b] of Object.entries(vakalar)) assert.equal(c.donemCoz(g), b, g);
});

test("tabloOku: EVDS benzeri sekmeli yapıştırma", () => {
  const metin = "Tarih\tTP FG J0\tMaaş\n2024-1\t2.739,40\t17002\n2024-2\t2.862,20\t\n2024-3\tx\t17002\n";
  const { seriler, uyarilar } = c.tabloOku(metin);
  assert.equal(seriler.length, 2);
  assert.equal(seriler[0].ad, "TP FG J0");
  assert.deepEqual(seriler[0].seri[1], { donem: "2024-02", deger: 2862.2 });
  assert.equal(seriler[1].seri[1].deger, null);
  assert.ok(uyarilar.some((u) => u.includes('"x" sayı değil')));
});

test("tabloOku: başlıksız noktalı virgüllü CSV ve eksik ay uyarısı", () => {
  const { seriler, uyarilar } = c.tabloOku("2024-01;10\n2024-03;12\n");
  assert.equal(seriler[0].ad, "Seri 1");
  assert.ok(uyarilar.some((u) => u.includes("1 eksik ay (ilk: 2024-02)")));
});

test("ondalikTahmin: sütunun bütününe bakar", () => {
  assert.deepEqual(c.ondalikTahmin(["20.000", "25.000", "30.000"]), { mod: "virgul", belirsiz: true }); // Türkçe binlik
  assert.deepEqual(c.ondalikTahmin(["20.000", "446.45"]), { mod: "nokta", belirsiz: false });
  assert.deepEqual(c.ondalikTahmin(["3.596523", "142.33"]), { mod: "nokta", belirsiz: false }); // EVDS
  assert.deepEqual(c.ondalikTahmin(["88,58", "142,33"]), { mod: "virgul", belirsiz: false });
  assert.deepEqual(c.ondalikTahmin(["1,234,567", "2,000"]), { mod: "nokta", belirsiz: true }); // hepsi 3'lü grup: İngilizce binlik, uyarılır
  assert.deepEqual(c.ondalikTahmin(["1.234,56", "17.002"]), { mod: "virgul", belirsiz: false });
  assert.deepEqual(c.ondalikTahmin(["1,234.56"]), { mod: "nokta", belirsiz: false });
  assert.deepEqual(c.ondalikTahmin(["1500", "1.250.000"]), { mod: "virgul", belirsiz: true });
});

test("tabloOku: '20.000' yirmi bin okunur ve uyarılır (UI testinde bulunan hata)", () => {
  const { seriler, uyarilar } = c.tabloOku("Tarih;Ücret\n1.2024;20.000\n2.2024;25.000\n");
  assert.equal(seriler[0].seri[0].deger, 20000);
  assert.equal(seriler[0].seri[1].deger, 25000);
  assert.ok(uyarilar.some((u) => u.includes("binlik")));
  // Kullanıcı açıkça "nokta" seçerse ondalık okunur
  assert.equal(c.tabloOku("Tarih;Ücret\n1.2024;20.000\n", "nokta").seriler[0].seri[0].deger, 20);
});

test("tabloOku: sütunlar ayrı ayrı tahmin edilir", () => {
  const { seriler } = c.tabloOku("Tarih\tTÜFE\tÜcret\n2024-01\t62.327275\t17.002\n2024-02\t65.150195\t17.002\n");
  assert.equal(seriler[0].seri[0].deger, 62.327275);
  assert.equal(seriler[1].seri[0].deger, 17002);
});

test("aynı dönem iki kez → hata", () => {
  assert.throws(() => c.aylikDegisim([{ donem: "2024-01", deger: 1 }, { donem: "2024-01", deger: 2 }]));
});

// ---------------------------------------------------------------- 4. adım: bağımsız denetim bulguları
// Codex (kod) ve Gemini (yöntem) denetiminde bulunan, Claude'un yeniden üretip düzelttiği hatalar.

test("denetim: '250,000' sütunu iki yüz elli bin okunur ve uyarılır", () => {
  const r = c.tabloOku("Tarih;X\n2024-01;250,000\n2024-02;115,432\n");
  assert.deepEqual(r.seriler[0].seri.map((p) => p.deger), [250000, 115432]);
  assert.ok(r.uyarilar.some((u) => u.includes("binlik")));
});

test("denetim: aynı sütunda karışık biçim hücre hücre okunur ve uyarılır", () => {
  const r = c.tabloOku("Tarih;A\n2024-01;3.596523\n2024-02;4,25");
  assert.deepEqual(r.seriler[0].seri.map((p) => p.deger), [3.596523, 4.25]);
  assert.ok(r.uyarilar.some((u) => u.includes("karış") || u.includes("hem virgüllü")));
});

test("denetim: bozuk binlik grupları ve taşan sayı reddedilir", () => {
  for (const s of ["1.2.3", "1,2,3", "1,23.45", "1e309"]) assert.equal(c.sayiCoz(s), null, s);
  assert.equal(c.sayiCoz("3.596523", "virgul"), null); // virgül modunda nokta yalnız binlik olabilir
  assert.equal(c.sayiCoz("1.234.567,8"), 1234567.8);
});

test("denetim: tırnaklı CSV başlığı ve hücreleri", () => {
  const r = c.tabloOku('Tarih,"A,B",C\n2024-01,10,20\n"2024-02","1,234.5",3');
  assert.deepEqual(r.seriler.map((s) => s.ad), ["A,B", "C"]);
  assert.deepEqual(r.seriler[0].seri.map((p) => p.deger), [10, 1234.5]);
});

test("denetim: sırasız girdi okunurken sıralanır", () => {
  const r = c.tabloOku("Tarih\tP\n2024-03\t120\n2024-01\t100\n2024-02\t110");
  assert.deepEqual(r.seriler[0].seri.map((p) => p.donem), ["2024-01", "2024-02", "2024-03"]);
});

test("denetim: günlük veri reddedilir, ABD tarih sırası algılanır, APRIL tanınır", () => {
  const gunluk = "Tarih\tKur\n" + Array.from({ length: 40 }, (_, i) => `${String((i % 28) + 1).padStart(2, "0")}.0${Math.floor(i / 28) + 1}.2024\t30`).join("\n");
  assert.throws(() => c.tabloOku(gunluk), /günlük ya da haftalık/);
  const abd = c.tabloOku("Tarih\tX\n01/15/2024\t1\n02/15/2024\t2");
  assert.deepEqual(abd.seriler[0].seri.map((p) => p.donem), ["2024-01", "2024-02"]);
  assert.equal(c.donemCoz("APRIL 2024"), "2024-04");
  assert.throws(() => c.donemParcala("2024-13"));
});

test("denetim: sıfır/negatif payda ve baz", () => {
  assert.equal(c.aylikDegisim([{ donem: "2024-01", deger: -100 }, { donem: "2024-02", deger: -50 }])[1].deger, null);
  assert.throws(() => c.reelDeger([{ donem: "2024-02", deger: 100 }], [{ donem: "2024-01", deger: 0 }, { donem: "2024-02", deger: 200 }], { donem: "2024-01" }));
  assert.throws(() => c.zincirle([{ donem: "2024-01", deger: 100 }, { donem: "2024-02", deger: 110 }], [{ donem: "2024-02", deger: 0 }]));
  assert.throws(() => c.birikimliDegisim([{ donem: "2024-01", deger: 100 }], "2023-12"));
});

test("denetim: bağlamada yeni serideki boşluk eski seriyle yamanmaz", () => {
  const z = c.zincirle(
    [{ donem: "2024-01", deger: 100 }, { donem: "2024-02", deger: 110 }, { donem: "2024-03", deger: 120 }],
    [{ donem: "2024-01", deger: 50 }, { donem: "2024-02", deger: null }, { donem: "2024-03", deger: 70 }]);
  assert.deepEqual(z.seri.map((p) => p.deger), [50, null, 70]);
});

test("denetim: bağlamada geçiş sıçraması ölçülür (yıl ortalaması referansı, orantısız seriler)", () => {
  const eski = [{ donem: "2024-12", deger: 100 }], yeni = [];
  for (let a = 1; a <= 12; a++) {
    const d = `2025-${String(a).padStart(2, "0")}`;
    eski.push({ donem: d, deger: 100 + a }); yeni.push({ donem: d, deger: 100 + 2 * a });
  }
  const yil = c.zincirle(eski, yeni, { referans: { yil: 2025 } });
  assert.equal(yil.gecis, "2025-01");
  assert.ok(Math.abs(yil.gecisFarki) > 4); // %1 yerine %−3,87: yapay sıçrama, arayüz uyarır
  const ay = c.zincirle(eski, yeni); // ilk ortak ay = geçiş ayı: eski serinin değişimi korunur
  assert.ok(Math.abs(ay.gecisFarki) < 1e-9);
});

test("denetim: yuvarlama büyük sayılarda bozulmaz", () => {
  assert.equal(c.yuvarla(45000000000000.35, 2), 45000000000000.35);
  assert.equal(c.yuvarla(1.005, 2), 1.01);
  assert.equal(c.yuvarla(2.675, 2), 2.68);
  assert.equal(c.yuvarla(-0.125, 2), -0.13);
  assert.equal(c.yuvarla(0.285, 2), 0.29);
});

// ---- Yıl × ay (geniş) TÜİK tablosu
test("geniş tablo: TÜİK biçimi uzun seriye çevrilir", () => {
  const T = [
    "Tüketici fiyat endeksi (2025=100)",
    "Yıl\tOcak\tŞubat\tMart\tNisan\tMayıs\tHaziran\tTemmuz\tAğustos\tEylül\tEkim\tKasım\tAralık\tYıllık ort.",
    "2025\t88,58\t90,59\t92,20\t94,00\t95,10\t96,30\t98,00\t99,50\t101,10\t103,00\t104,50\t106,00\t97,41",
    "2026\t110,10\t112,00\t-\t\t\t\t\t\t\t\t\t\t",
  ].join("\n");
  const r = c.tabloOku(T);
  assert.equal(r.seriler.length, 1);
  assert.equal(r.seriler[0].ad, "Tüketici fiyat endeksi (2025=100)");
  const s = r.seriler[0].seri;
  assert.equal(s.length, 14);
  assert.deepEqual(s[0], { donem: "2025-01", deger: 88.58 });
  assert.deepEqual(s[11], { donem: "2025-12", deger: 106 });
  assert.deepEqual(s[13], { donem: "2026-02", deger: 112 });
  assert.ok(r.uyarilar.some((u) => u.startsWith("Yıl × ay tablosu tanındı")));
});
test("geniş tablo: kısaltılmış ay adları, ikinci blok uyarısı", () => {
  const T = [
    "Yıl;Oca;Şub;Mar;Nis;May;Haz;Tem;Ağu;Eyl;Eki;Kas;Ara",
    "2024;1;2;3;4;5;6;7;8;9;10;11;12",
    "Yıllık % değişim",
    "2025;5;5;5;5;5;5;5;5;5;5;5;5",
  ].join("\n");
  const r = c.tabloOku(T);
  assert.equal(r.seriler[0].seri.length, 12);
  assert.equal(r.seriler[0].seri[11].donem, "2024-12");
  assert.ok(r.uyarilar.some((u) => u.includes("ikinci bir yıl bloğu")));
});
test("geniş tablo: normal uzun tablo etkilenmez", () => {
  const r = c.tabloOku("Dönem\tTÜFE\n2025-01\t88,58\n2025-02\t90,59");
  assert.equal(r.genis, undefined);
  assert.equal(r.seriler[0].seri.length, 2);
});

import { YERLESIK_TUFE, RESMI_SERILER } from "../src/veri.js";


test("F10 tüm TÜFE dönemlerinde iki katkı yıllık oran farkını verir",()=>{
  const seri=YERLESIK_TUFE.seri;
  const y=c.yillikDegisim(seri);
  const sonuc=c.bazAyrisimi(seri);
  assert.equal(sonuc.length,seri.length-13);
  sonuc.forEach((x,i)=>{
    yakin(x.baz+x.cari,y[i+13].deger-y[i+12].deger);
    yakin(x.cari,100*(seri[i+13].deger-seri[i+12].deger)/seri[i+1].deger);
  });
  assert.equal(c.bazAyrisimi(seri.slice(0,14).filter((_,i)=>i!==1)).length,0);
});

test("F11 geçmiş 12 ayın oranlarıyla TÜFE endeksini ve yıllık oranları yeniden üretir",()=>{
  const s=YERLESIK_TUFE.seri, y=c.yillikDegisim(s).slice(-12);
  const yol=c.enflasyonYolu(s.slice(0,-12),c.aylikDegisim(s).slice(-12).map(x=>x.deger));
  yol.forEach((x,i)=>{
    assert.equal(x.donem,y[i].donem);
    yakin(x.yillik,y[i].deger);
    yakin(x.endeks,s.at(i-12).deger);
  });
});
test("F11 sıfır, deflasyon, eksik baz ve geçersiz girdi",()=>{
  const s=YERLESIK_TUFE.seri;
  const oranlar=Array(12).fill(0);
  yakin(c.enflasyonYolu(s,oranlar)[11].yillik,0);
  oranlar[0]=-10;
  yakin(c.enflasyonYolu(s,oranlar)[11].yillik,-10);
  assert.throws(()=>c.enflasyonYolu(s.slice(-11),oranlar));
  for(const v of [null,-100,NaN]) assert.throws(()=>c.enflasyonYolu(s,[v,...oranlar.slice(1)]));
});
test("F12 gerçekleşen ve beklenen oranlar aynı Fisher eşitliğini kullanır",()=>{
  yakin(c.reelFaiz(32,20),10);
  yakin(c.reelFaiz(10,10),0);
  yakin(c.reelFaiz(-1,-10),10);
  assert.throws(()=>c.reelFaiz(12,-100));
});
test("F13 eksiksiz gruplarda işaret sayımı, sabit değer ve eksik ay",()=>{
  const s=Array.from({length:13},(_,i)=>[{donem:"2020-01",deger:100},{donem:"2020-02",deger:100+i-6}]);
  const [x]=c.grupYayilimi(s);
  assert.deepEqual([x.artan,x.azalan,x.sabit],[6,6,1]);
  yakin(x.pay,600/13);
  s[0][0].deger=null;
  assert.equal(c.grupYayilimi(s).length,0);
  const resmi=c.grupYayilimi(RESMI_SERILER.filter(s=>s.id.startsWith("hg")).map(s=>s.seri));
  assert.ok(resmi.length>200);
  for(const r of resmi) assert.equal(r.artan+r.azalan+r.sabit,13);
});
test("F14 ücret karşılaştırması",()=>{
  const r=c.ucretFarki(1000,1100,100,125);
  yakin(r.esdeger,1250); yakin(r.reel,-12); yakin(r.fark,-150);
  assert.throws(()=>c.ucretFarki(0,10,100,125));
});
test("kalite kontrolü eksik aylardan fark üretmez",()=>{
  const seri=Array.from({length:10},(_,i)=>({donem:c.ayEkle("2020-01",i),deger:i===9?500:i}));
  assert.deepEqual(c.siraDisi(seri),["2020-10"]);
  seri[8].deger=null;
  assert.equal(c.siraDisi(seri),null);
});

function gozlem(d,v) { return v.map((deger,i)=>({donem:c.ayEkle(d,i),deger})); }
test("F15 ortak gözlemler, ters ilişki ve sabit seri",()=>{
  const x=gozlem("2020-01",[1,4,2,3]), y=gozlem("2020-01",[8,2,null,4]);
  const p=c.korelasyon(x,y.reverse());
  yakin(p.r,-1); assert.equal(p.n,3);
  assert.equal(c.korelasyon(x,x.slice(0,2)).r,null);
  assert.equal(c.korelasyon(x,gozlem("2020-01",[2,2,2,2])).r,null);
  assert.throws(()=>c.korelasyon(x,gozlem("2020-Q1",[1,2,3])));
});
test("F15 artı gecikme X önce, kayıp çeyrek hizayı bozmaz",()=>{
  const x=gozlem("2020-Q4",[1,3,8,2]), y=gozlem("2021-Q1",[2,6,16,4]);
  y.splice(1,1);
  const r=c.korelasyon(x,y,1);
  assert.equal(r.n,3); yakin(r.r,1); yakin(c.korelasyon(y,x,-1).r,1);
});
test("F16 örneklem, eksik ay ve bantlar",()=>{
  const s=gozlem("2021-01",[0,1,2,3,4,5]); s.splice(1,1);
  const r=c.hareketliBant(s,3);
  assert.equal(r[2].ss,null); yakin(r[3].ss,1); yakin(r[3].ort,3);
  yakin(r[3].alt,2); yakin(r[3].ust,4);
  assert.throws(()=>c.hareketliBant(s,1));
});
test("F17 satır aralığı yerine takvim süresi",()=>{
  for(const bas of ["2022-02","2022-Q3"]){
    const son=c.ayEkle(bas,bas.includes("Q")?8:24);
    const s=[{donem:son,deger:121},{donem:bas,deger:100}];
    const r=c.bilesikBuyume(s,bas,son);
    yakin(r.yillik,10); yakin(r.toplam,21);
    assert.equal(c.bilesikBuyume(s,son,son),null);
    s[1].deger=0; assert.equal(c.bilesikBuyume(s,bas,son),null);
  }
});
test("F18 mevsim profili, boş ve negatif değerler",()=>{
  const r=c.mevsimProfili(gozlem("2023-Q1",[1,null,-4,0,5,null,-2,2]));
  assert.equal(r.length,4); assert.equal(r[1].ort,null);
  assert.equal(r[1].n,0); yakin(r[0].medyan,3); yakin(r[2].ort,-3);
  assert.equal(r[3].min,0);
  assert.equal(c.mevsimProfili(gozlem("2023-11",[1,2])).length,12);
});
