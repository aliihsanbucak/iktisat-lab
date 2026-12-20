import test from "node:test";
import assert from "node:assert/strict";
import {katalog, hazirla, karsilastir, kaynaklar} from "../src/karsilastir.js";
import {csvYaz} from "../src/ortak.js";
import {yuvarla} from "../src/cekirdek.js";
const o=(id,v)=>({ad:id,id,tip:"kisisel",seri:v.map((deger,i)=>({donem:"2025-0"+(i+1),deger}))});
const a=o("a",[10,15,null,20]),b=o("b",[100,200,300,400,500]);
const hesap=(l,t,bas="2025-01",son="2025-04")=>karsilastir(hazirla(l,t),bas,son);
test("Karşılaştırma başlangıçta 100 ve boş ayı korur, örneklem ortak uçlarla sınırlanır",()=>{
  const r=hesap([a,b],"baz");
  assert.deepEqual(r.satirlar.map(x=>x.slice(1)),[[100,100],[150,200],[null,300],[200,400]]);
  assert.equal(r.ortak.length,3);
  assert.equal(r.liste[0].fark,100);
  assert.throws(()=>hesap([a,b],"baz","2025-03"),/pozitif/);
  assert.throws(()=>hesap([a,b],"ham","2025-01","2025-05"),/tarih/);
});
test("Dönem öncesindeki baz kullanılır, eksik ay doldurulmaz, yüzde yeniden dönüştürülmez",()=>{
  const r=hesap([b,{...a,oran:true}],"donem","2025-02","2025-03");
  assert.deepEqual(r.satirlar,[["2025-02",100,15],["2025-03",50,null]]);
  assert.equal(r.liste[1].fark,null);
  assert.equal(r.liste[0].fark,-50);
});
test("TÜFE ve Yİ-ÜFE, bülten manşetleri ve aynı çeyreğin reel GSYH karşılaştırması",()=>{
  const ay=katalog("ay"), q=katalog("ceyrek");
  const r=hesap(ay.filter(x=>["tufe","yiufe"].includes(x.id)),"yil","2026-10","2026-11");
  assert.deepEqual(r.liste.map(s=>yuvarla(s.bitis)),[30.08,28]);
  const liste=q.filter(x=>["tufe","q0"].includes(x.id));
  const h=hesap(liste,"yil","2026-Q2","2026-Q3");
  assert.equal(yuvarla(h.liste[1].bitis,1),3);
  const toplam=y=>ay[0].seri.filter(x=>x.donem>=y+"-07"&&x.donem<=y+"-09").reduce((v,x)=>v+x.deger,0);
  assert.ok(Math.abs(h.liste[0].bitis-100*(toplam(2026)/toplam(2025)-1))<1e-10);
  assert.match(kaynaklar(liste),/TÜİK.*GSYH/);
  assert.throws(()=>hazirla(liste,"baz"));
  assert.throws(()=>hazirla([ay[0],liste[1]],"yil"));
  assert.throws(()=>hazirla([ay[0],ay[0]],"yil"));
  assert.throws(()=>hazirla(ay.slice(0,5),"yil"));
  assert.throws(()=>hazirla([ay.find(x=>x.id==="ma_c")],"yil"));
});
test("CSV metinlerinde formül ve ayraç korunması, eksik hücre ve negatif veri",()=>{
  assert.equal(csvYaz([[' @x','a;b','"test"',null,-1.2]]),"'@x;\"a;b\";\"\"\"test\"\"\";;-1,2");
});
