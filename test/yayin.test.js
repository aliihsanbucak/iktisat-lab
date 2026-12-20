import test from "node:test";
import assert from "node:assert/strict";
import {sekil,satirla,pngDpi} from "../src/yayin.js";
const seri=[{donem:"2026-01",deger:1.8},{donem:"2026-02",deger:2.7}];
test("Uzun kaynak satırı ve kesintisiz kodlar taşmadan bölünür",()=>{
  assert.deepEqual(satirla("12345678 abc def",5,s=>s.length),["12345","678","abc","def"]);
  assert.deepEqual(satirla("ilk satır\nikinci",20,s=>s.length),["ilk satır","ikinci"]);
});
test("Akademik grafik, baskı boyutu, güvenli başlık ve dört çizgi deseni",()=>{
  const ayar={kolon:1,siyah:true,baslik:"ÜFE & <TÜFE>",no:"Şekil 1",alt:"Endeks",kaynak:"A".repeat(250),not:"Not",kurum:"İktisat Lab"};
  const l=["1","2","3","4"].map(ad=>({ad,seri}));
  const r=sekil(l,ayar);
  assert.equal(r.mm,90);assert.match(r.svg,/width="90mm"/);
  assert.match(r.svg,/ÜFE &amp; &lt;TÜFE&gt;/);
  assert.equal(new Set([...r.svg.matchAll(/stroke-dasharray="([^"]+)"/g)].map(x=>x[1])).size,4);
  assert.doesNotMatch(r.svg,/#257de0/);
  assert.ok(sekil(l,{...ayar,kaynak:"A"}).H<r.H);
  assert.throws(()=>sekil([],ayar));
});
test("PNG fiziksel çözünürlük tek kez kaydedilir",async()=>{
  const ornek=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/w8AAwMCAO+jRZkAAAAASUVORK5CYII=","base64");
  const b=Buffer.from(await pngDpi(ornek,300).arrayBuffer());
  assert.equal(b.readUInt32BE(b.indexOf("pHYs")+4),11811);
  const c=Buffer.from(await pngDpi(b,600).arrayBuffer());
  assert.equal(c.length,b.length);
  assert.equal(c.readUInt32BE(c.indexOf("pHYs")+4),23622);
  assert.equal(c[49],1);
});
