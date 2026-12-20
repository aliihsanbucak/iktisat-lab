import {test} from "node:test";
import assert from "node:assert/strict";
import {bosDepo,dosyaDogrula,birlestir} from "../src/depo.js";
const zaman="2026-12-20T08:00:00Z";
const grafik=[{ad:"a",siklik:"ay",seri:[{donem:"2025-01",deger:1},{donem:"2025-02",deger:2}],birim:"%",formul:"",alt:"",islemAd:""}];
const oturum={surum:1,zaman,girdi:"",ondalik:"otomatik",birim:"TL",baslik:"X",altBaslik:"",kaynak:"Kaynak: X",otoKaynak:"",sablon:"standart",tur:"cizgi",basD:"2025-01",sonD:"2025-02",ondalikGoster:"2",grafik,ek:[],okundu:false};
const k={ad:"X",not:"",zaman,favori:true,sayfa:"atolye",oturum,lab:null,analiz:{},surumAy:"2026-11"};
const a={...bosDepo(),kayitlar:[k]};
test("Çalışma dosyası tam gidiş dönüşte aynı, düzen desteklenmeyen alanları almaz",()=>{
  assert.deepEqual(dosyaDogrula(JSON.parse(JSON.stringify(a))),a);
  assert.deepEqual(dosyaDogrula({...a,istenmeyen:1}),a);
});
test("Kayıt birleştirmede ad çakışması eski çalışmayı ezmez",()=>{
  assert.deepEqual(birlestir(a,a),a);
  const b=birlestir(a,{...a,kayitlar:[{...k,not:"test"}]});
  assert.deepEqual(b.kayitlar.map(x=>x.ad),["X","X (2)"]);
  assert.equal(a.kayitlar.length,1);
});
test("Bozuk dönem, yanlış birim ve geçersiz pano reddedilir",()=>{
  for(const degis of [
    o=>o.panom[0]="yok",o=>o.panom[0]=o.panom[1],o=>o.surum=2,
    o=>o.kayitlar[0].oturum.grafik[0].seri[1].donem="b",
    o=>o.kayitlar[0].oturum.grafik[0].seri.reverse(),
    o=>o.kayitlar[0].oturum.grafik[0].seri[0].deger=Infinity,
    o=>o.kayitlar[0].oturum.grafik.push({...grafik[0],birim:"TL"}),
    o=>o.kayitlar[0].sayfa="lab"
  ]){
    const b=structuredClone(a);degis(b);assert.throws(()=>dosyaDogrula(b));
  }
});
test("Grafik serisinin kısa etiketi kayıtta korunur",()=>{
  const b=structuredClone(a); b.kayitlar[0].oturum.grafik[0].etiket="TÜFE, yıllık %";
  assert.equal(dosyaDogrula(b).kayitlar[0].oturum.grafik[0].etiket,"TÜFE, yıllık %");
});
