// Tarayıcı gerektirmeyen akış testleri. Yalnız DOM yüzeyi taklit edilir,
// hesaplar, arayüz işlevleri ve SVG üretimi gerçek kaynak kodundan çalışır.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as c from "../src/cekirdek.js";
import * as g from "../src/grafik.js";
import { YERLESIK_TUFE, RESMI_SERILER } from "../src/veri.js";

import {donemAdi} from "../bulten.mjs";
const ay=donemAdi(YERLESIK_TUFE.son);
function arayuz() {
  const elements = new Map();
  class Element {
    constructor() { this.value = ""; this.dataset = {}; this.textContent = ""; this.listeners = {}; this.options = []; }
    set innerHTML(html) {
      this.html = html;
      this.options = [...html.matchAll(/<option([^>]*)>([^<]*)<\/option>/g)].map((m) => ({
        value: /value="([^"]*)"/.exec(m[1])?.[1] ?? m[2], textContent: m[2], selected: /\bselected\b/.test(m[1]),
      }));
      if (this.options.length) this.value = (this.options.find((o) => o.selected) || this.options[0]).value;
      for (const m of html.matchAll(/<select id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) {
        const child = get(m[1]); if (child !== this) child.innerHTML = m[2];
      }
    }
    get innerHTML() { return this.html || ""; }
    get selectedOptions() { return this.options.filter((o) => o.value === this.value); }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    dispatchEvent(event) { this.listeners[event.type]?.(event); }
    querySelectorAll() { return []; }
  }
  const get = (id) => { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); };
  const html = readFileSync(new URL("../src/index.html", import.meta.url), "utf8");
  get("islem").innerHTML = /<select id="islem"[^>]*>([\s\S]*?)<\/select>/.exec(html)[1];
  get("resmiSeri").innerHTML = /<select id="resmiSeri"[^>]*>([\s\S]*?)<\/select>/.exec(html)[1];
  for (const [id, value] of Object.entries({ ondalik: "otomatik", birim: "Endeks", ondalikGoster: "2", tur: "cizgi" })) get(id).value = value;
  const context = vm.createContext({
    c, g, YERLESIK_TUFE, RESMI_SERILER, L: (tr) => tr, en: false, dil: "tr-TR", Blob, Event, setTimeout: () => 0, clearTimeout() {},
    document: { readyState: "loading", getElementById: get, querySelectorAll: () => [], addEventListener() {} },
    navigator: { clipboard: { async writeText(t) { context.pano = t; } } },
  });
  const code = readFileSync(new URL("../src/arayuz.js", import.meta.url), "utf8").replace(/^import .*;\r?\n/gm, "");
  vm.runInContext(code, context);
  // PNG rasterleştirmesi bu DOM taklidinin dışında. SVG gerçek üreticiden gelir.
  vm.runInContext("pngHazirla = () => {}; indir = (blob) => { globalThis.indirilen = blob; };", context);
  const api = vm.runInContext("({ durum, oku, hesapla, parametreleriKur, sonAylar, fiyatSerisi, tabloMetni, kopyala, csvIndir, taslakCumle, seriOzeti, yilTamlayanEki, resmiSeriYukle, ornekYukle, ORNEKLER, ornekListesi })", context);
  const yukle = (bas, sayilar) => {
    get("girdi").value = "Dönem;X\n" + sayilar.map((v, i) => `${c.donemEkle(bas, i)};${v}`).join("\n");
    api.oku();
  };
  const hesap = (islem) => { get("islem").value = islem; api.parametreleriKur(); api.hesapla(); };
  return { ...api, get, yukle, hesap, context };
}

test("arayüz: işlem adları ve parametreler sıklıkla değişir, aylığa geri döner", () => {
  const a = arayuz();
  a.yukle("2024-Q1", [100, 200, 300, 400]);
  assert.match(a.get("islem").options.find((o) => o.value === "aylik").textContent, /Çeyreklik %/);
  a.get("islem").value = "baz"; a.parametreleriKur();
  assert.equal(a.get("pBazDeger").value, "2024");
  assert.match(a.get("parametreler").innerHTML, /Tek bir çeyrek/);
  a.get("islem").value = "ho"; a.parametreleriKur();
  assert.equal(a.get("pK").value, "4");
  a.yukle("2024-01", [100, 110]);
  assert.match(a.get("islem").options.find((o) => o.value === "aylik").textContent, /^Aylık %/);
  assert.equal(a.get("pK").value, "12");
});

test("arayüz: çeyreklik hesap, önceki dönem notları ve Türkçe yıl eki", () => {
  const a = arayuz();
  a.yukle("2025-Q1", [100, 100, 100, 100, 110, 120, 130]);
  a.hesap("yillik");
  assert.equal(a.durum.grafik[0].siklik, "ceyrek");
  assert.match(a.get("formul").textContent, /Iₜ₋₄/);
  assert.match(a.get("okumaTablo").innerHTML, /Önceki çeyrek/);
  assert.match(a.get("taslakMetin").textContent, /2026'nın 3\. çeyreğinde %30,00 oldu/);
  assert.match(a.get("taslakMetin").textContent, /Bir önceki çeyrek %20,00/);
  assert.equal(a.yilTamlayanEki(2024), "ün");
  assert.equal(a.yilTamlayanEki(2025), "in");
  assert.equal(a.yilTamlayanEki(2030), "un");
  assert.equal(a.yilTamlayanEki(2000), "in");
});

test("arayüz: okuma notunda bir yıl önce dört çeyrek geriye gider", () => {
  const a = arayuz();
  a.yukle("2024-Q1", [100, 110, 120, 130, 140, 150]);
  a.hesap("ham");
  const s = a.durum.grafik[0], o = a.seriOzeti(s, s, 2);
  assert.equal(o.onceki, 140);
  assert.equal(o.yilOnce, 110);
});

test("arayüz: yetersiz çeyrek mesajları ve eksik baz yılı", () => {
  const a = arayuz();
  a.yukle("2024-Q1", [100, 110, 120]);
  a.hesap("yillik");
  assert.match(a.get("islemMesaj").textContent, /5 çeyrek/);
  a.hesap("ort12");
  assert.match(a.get("islemMesaj").textContent, /8 çeyrek/);
  a.hesap("ho");
  assert.match(a.get("islemMesaj").textContent, /4 ardışık çeyrek/);
  a.hesap("baz");
  assert.match(a.get("islemMesaj").textContent, /4 çeyreği tam/);
});

test("arayüz: 5 yıl ve 2 yıl kısayolları 20 ve 8 çeyrek seçer", () => {
  const a = arayuz();
  a.yukle("2018-Q1", Array(36).fill(100)); a.hesap("ham");
  a.sonAylar(60); assert.equal(a.get("basD").value, "2022-Q1");
  a.sonAylar(24); assert.equal(a.get("basD").value, "2025-Q1");
  a.sonAylar(0); assert.equal(a.get("basD").value, "2018-Q1");
});

test("arayüz: aylık TÜFE dönüşüm notu ve son tam fiyat çeyreği", () => {
  const a = arayuz();
  const [y,m]=YERLESIK_TUFE.son.split("-").map(Number);
  const son=y*4+Math.floor(m/3)-1;
  a.yukle(Math.floor((son-2)/4)+"-Q"+((son-2)%4+1),[1000,1200,1400,1600]);
  a.hesap("reel");
  assert.match(a.get("pFiyatNot").textContent, /çeyrek ortalamasına çevrildi/);
  assert.match(a.get("pReelBaz").options[0].textContent, new RegExp(Math.floor(son/4)+" Ç"+(son%4+1)));
  assert.equal(a.durum.grafik[0].seri.at(-1).deger, null);
  assert.match(a.durum.grafik[0].alt, /çeyrek ortalamasına çevrildi/);
  assert.match(a.get("islemMesaj").textContent, /1 dönemde fiyat endeksi/);
  a.get("pFiyat").value = "s0";
  assert.equal(a.fiyatSerisi().cevrildi, undefined);
});

test("arayüz: farklı sıklık aynı grafiğe girmez, düğmeyle yeniden başlar", () => {
  const a = arayuz();
  a.yukle("2024-01", [100, 110]); a.hesap("ham");
  a.yukle("2024-Q1", [100, 110]); a.hesap("ham");
  assert.equal(a.durum.grafik.length, 1);
  assert.match(a.get("islemMesaj").innerHTML, /Aylık ve çeyreklik.*yeniden başlat/);
  a.get("btnYeniden").onclick();
  assert.equal(a.durum.grafik.length, 1);
  assert.equal(a.durum.grafik[0].siklik, "ceyrek");
});

test("arayüz: çeyreklik CSV ve pano kanonik dönem ve Türkçe sayı verir", async () => {
  const a = arayuz();
  a.yukle("2024-Q1", [100, 125.5]); a.hesap("ham");
  assert.match(a.tabloMetni(";", true), /2024-Q2;125,50/);
  await a.kopyala();
  assert.match(a.context.pano, /2024-Q2\t125,50/);
  a.csvIndir();
  assert.match(await a.context.indirilen.text(), /2024-Q1;100,00\r\n2024-Q2;125,50/);
});

for (const [paket, ids] of [
  ["tufe", ["tufe"]], ["cekirdek", ["tufe", "tufe_b", "tufe_c"]], ["yiufe", ["yiufe"]],
  ["tufe_yiufe", ["tufe", "yiufe"]], ["ma", ["ma_genel", "ma_b", "ma_c"]],
]) {
  test(`arayüz: resmî ${paket} paketi dönemlere göre birleşir ve kayıpsız okunur`, () => {
    const a = arayuz();
    assert.ok(a.get("resmiSeri").options.some((o) => o.value === paket));
    a.get("resmiSeri").value = paket; a.resmiSeriYukle();
    assert.equal(a.durum.okunan.seriler.length, ids.length);
    ids.forEach((id, i) => {
      const kaynak = RESMI_SERILER.find((s) => s.id === id);
      const okunan = a.durum.okunan.seriler[i];
      assert.equal(okunan.ad, kaynak.ad);
      assert.deepEqual(JSON.parse(JSON.stringify(okunan.seri.filter((p) => p.deger !== null))), kaynak.seri);
      assert.match(a.get("kaynak").value, new RegExp("TÜİK.*"+ay+" bülten"));
      if (ids.length === 1 || paket === "ma") assert.ok(a.get("kaynak").value.includes(kaynak.kaynakKisa));
      assert.equal(a.get("birim").value, kaynak.birim);
    });
  });
}

test("arayüz: farklı baz ve başlangıç uyarısı, eksik Yİ-ÜFE hücreleri boş kalır", () => {
  const a = arayuz(); a.resmiSeriYukle("tufe_yiufe");
  assert.equal(a.get("girdi").value.split("\n")[1].split("\t")[2], "");
  assert.equal(a.durum.okunan.seriler[1].seri[0].deger, null);
  assert.equal(a.get("resmiNot").hidden, false);
  assert.match(a.get("resmiNot").textContent, /Ocak 2010.*2025=100.*2003=100.*değişim oranlarını/);
});

test("arayüz: arındırılmış yüzde doğrudan çizilir, sürüm ve revizyon notu görünür", () => {
  const a = arayuz(); a.get("islem").value = "yillik"; a.resmiSeriYukle("ma");
  assert.equal(a.get("islem").value, "ham");
  assert.match(a.get("resmiNot").textContent, new RegExp("zaten yüzde.*Seriyi olduğu gibi göster.*TÜİK.*hesaplamaz.*revize.*"+ay));
  assert.equal(a.get("resmiNot").hidden, false);
  a.hesapla();
  assert.equal(a.durum.grafik[0].birim, "%");
  assert.equal(a.durum.grafik[0].seri.at(-1).deger, RESMI_SERILER.find(x=>x.id==="ma_genel").seri.at(-1).deger);
  a.ornekYukle(); assert.equal(a.get("resmiNot").hidden, true);
  a.hesap("reel");
  assert.equal(a.get("pFiyat").options.length, 2);
  assert.ok(a.get("pFiyat").options.every((o) => !o.textContent.includes("Yİ-ÜFE")));
});

test("arayüz: resmî paketler kullanıcının kaynak satırını korur", () => {
  const a = arayuz(); a.get("kaynak").value = "Kaynak: Kendi notum";
  a.resmiSeriYukle("cekirdek"); assert.equal(a.get("kaynak").value, "Kaynak: Kendi notum");
  a.get("kaynak").value = "Kaynak: "; a.resmiSeriYukle("cekirdek");
  assert.match(a.get("kaynak").value, /Tüketici Fiyat Endeksi.*Özel Kapsamlı TÜFE Göstergeleri/);
});

test("arayüz: araç doldurduğu kaynağı yeni pakette ve örnekte günceller, eski kaynak kalmaz", () => {
  const a = arayuz();
  a.resmiSeriYukle("tufe_yiufe"); assert.match(a.get("kaynak").value, /Yİ-ÜFE/);
  a.resmiSeriYukle("cekirdek"); assert.doesNotMatch(a.get("kaynak").value, /Yİ-ÜFE/);
  a.resmiSeriYukle("tufe_yiufe");
  a.ORNEKLER.find((o) => o.id === "cekirdek").calis();
  assert.doesNotMatch(a.get("kaynak").value, /Yİ-ÜFE/);
  assert.match(a.get("kaynak").value, /Özel Kapsamlı TÜFE Göstergeleri/);
  a.resmiSeriYukle("ma"); a.hesap("ham");
  assert.match(a.get("kaynak").value, /Özel Kapsamlı TÜFE Göstergeleri.*; .*Mevsim etkisinden arındırılmış/);
  a.get("kaynak").value = "Kaynak: Kendi notum";
  a.ORNEKLER.find((o) => o.id === "manset").calis();
  assert.equal(a.get("kaynak").value, "Kaynak: Kendi notum");
});

for (const [id, sonlar] of [["manset", [30.08]], ["yilbasi", [28.94]], ["alim", [98.54]], ["baz", [964.82]], ["iki", [30.08, 31.13]]]) {
  test(`arayüz: mevcut ${id} örneğinin sonucu korunur`, () => {
    const a = arayuz(); a.ORNEKLER.find((o) => o.id === id).calis();
    assert.deepEqual(Array.from(a.durum.grafik, (s) => c.yuvarla(s.seri.find(x=>x.donem==="2026-11").deger, 2)), sonlar);
  });
}

test("arayüz: çekirdek örneği rehberde listelenir, üç yıllık yüzde tek eksene eklenir", () => {
  const a = arayuz();
  assert.equal(a.ORNEKLER.length, 6);
  assert.match(a.ornekListesi(false), /data-ornek="cekirdek".*Çekirdek enflasyon: TÜFE, B ve C yıllık/);
  a.ORNEKLER.find((o) => o.id === "cekirdek").calis();
  assert.deepEqual(Array.from(a.durum.grafik, (s) => c.yuvarla(s.seri.find(x=>x.donem==="2026-11").deger, 2)), [30.08, 28.17, 27.92]);
  assert.ok(a.durum.grafik.every((s) => s.birim === "%" && s.siklik === "ay"));
  assert.match(a.durum.sonCizim.svg, />TÜFE B, yıllık %</);
  assert.doesNotMatch(a.durum.sonCizim.svg, /İşlenmemiş gıda/);
  assert.match(a.get("kunye").innerHTML, /İşlenmemiş gıda/);
  assert.match(a.tabloMetni(";", true), /İşlenmemiş gıda/);
  const oran=c.yuvarla(c.yillikDegisim(RESMI_SERILER.find(s=>s.id==="tufe_b").seri).at(-1).deger,2).toFixed(2).replace(".",",");
  assert.match(a.get("taslakMetin").textContent,new RegExp("TÜFE B, yıllık %: "+ay+".*%"+oran+" oldu"));
  assert.doesNotMatch(a.get("taslakMetin").textContent, /İşlenmemiş gıda/);
  assert.match(a.get("okumaTablo").innerHTML, /title="TÜFE B \(2025=100\): İşlenmemiş gıda[^"]*">.*TÜFE B, yıllık %/);
  a.hesap("aylik"); assert.equal(a.durum.grafik.length, 4);
  a.hesap("ort12"); assert.equal(a.durum.grafik.length, 4);
  assert.match(a.get("islemMesaj").textContent, /4|dört/);
});

test("TÜFE kesiti tüm ortak aylarda 13 grubu sıralar ve medyanı ağırlıksız hesaplar", () => {
  const a = arayuz();
  for (const tur of ["aylik", "yillik"]) {
    const sonuc = vm.runInContext(`kesitHazirla("${tur}")`, a.context);
    assert.ok(sonuc.size > 200);
    for (const [ay, k] of sonuc) {
      assert.equal(k.liste.length, 13);
      assert.equal(k.medyan, k.liste[6].deger);
      assert.equal(k.ust, k.liste.filter(x => x.deger > k.oran).length);
      for (const [j,s] of k.liste.entries()) {
        assert.ok(j === 0 || k.liste[j-1].deger >= s.deger);
        const seri = RESMI_SERILER.find(r => r.ad === s.tam).seri;
        const baz = c.ayEkle(ay, tur === "aylik" ? -1 : -12);
        const v = d => seri.find(p => p.donem === d).deger;
        assert.ok(Math.abs(s.fark - ((v(ay)/v(baz)-1)*100-k.oran)) < 1e-9);
      }
    }
  }
});

test("TÜFE kesiti genel oranı, medyanı, grup sayısını ve kaynaklı Excel tablosunu verir", () => {
  const a = arayuz();
  a.get("kesitTur").value = "yillik";
  a.get("kesitAy").value = "2026-11";
  const metin = vm.runInContext("kesitKur(); kesitMetni()", a.context);
  const satir = readFileSync(new URL("../dogrulama/resmi/tuik_tufe_ana_gruplar_kesit_Kasim2026.csv",import.meta.url),"utf8")
    .trim().split(/\r?\n/).slice(1).map(s => Number(s.split(",").at(-3)));
  const [genel,...oran] = satir;
  const ozet = a.get("kesitOzet").innerHTML;
  assert.ok(ozet.includes(c.sayiBicimle(genel,2)));
  assert.ok(ozet.includes(c.sayiBicimle(oran.sort((x,y)=>x-y)[6],2)));
  assert.ok(ozet.includes(`<b>${oran.filter(x=>x>genel).length} `));
  assert.equal(metin.match(/2026-11\t/g).length,14);
  assert.ok(metin.includes("Kaynak: TÜİK"));
});

test("boş ve hatalı girdi eski hesap seçimini geçersiz kılar", () => {
  const a = arayuz();
  for(const metin of ["", "bozuk"]) {
    a.yukle("2023-01", [90,92]);
    a.get("girdi").value = metin;
    a.oku();
    assert.equal(a.durum.okunan,null);
    assert.equal(a.get("adimIslem").hidden,true);
  }
});

test("okuma tablosunda birim düz metin olarak gösterilir", () => {
  const a = arayuz();
  a.yukle("2023-01", [90,92]);
  a.get("birim").value = "<b>test</b>";
  a.hesap("ham");
  assert.ok(a.get("okumaTablo").innerHTML.includes("&lt;b&gt;test&lt;/b&gt;"));
});

test("mini grafikte eksik aylar birleşmez ve sabit seri sonlu kalır", () => {
  const {context} = arayuz();
  const svg = vm.runInContext("miniGrafik([1,1,null,1,1])",context);
  assert.equal(svg.match(/M/g).length,2);
  assert.doesNotMatch(svg,/NaN|Infinity/);
  assert.equal(vm.runInContext("miniGrafik([null,null])",context),"");
});

test("grafik şablonları veri ve dönemi değiştirmeden boyutları ayarlar", () => {
  const a = arayuz();
  a.yukle("2024-01",[100,102,108]);
  a.hesap("ham");
  const tablo = a.tabloMetni(";",true);
  for (const [ad,h] of [["rapor",720],["kare",960],["standart",540]]) {
    a.get("sablon").value=ad;
    vm.runInContext("ciz()",a.context);
    assert.equal(a.durum.sonCizim.yerlesim.H,h);
    assert.equal(a.tabloMetni(";",true),tablo);
  }
});
