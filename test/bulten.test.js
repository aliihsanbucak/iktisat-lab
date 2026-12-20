import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {dogrula,panel} from "../bulten.mjs";
import {RESMI_SERILER,GSYH} from "../src/veri.js";
const oku=ad=>readFileSync(new URL("../dogrulama/resmi/"+ad,import.meta.url),"utf8");
const b=JSON.parse(oku("bultenler.json")), kaynak=oku("KAYNAK.md");
test("Bültenler her veri grubunun resmî bağlantısını taşır",()=>{
  dogrula(b,RESMI_SERILER,GSYH,kaynak);
  for(const k of Object.values(b)) assert.ok(panel(b).includes("/press/"+k.no+'"'));
});
for(const [ad,boz,hata] of [
  ["tekrar",(_,s)=>s[0].seri.splice(1,0,s[0].seri[0]),/tekrarlı/],
  ["eksik ay",(_,s)=>s[1].seri.splice(5,1),/eksik/],
  ["geçersiz endeks",(_,s)=>s[2].seri[0].deger=0,/değer/],
  ["geçersiz tarih",m=>m.tufe.erisim="2026-02-30",/tarihi/],
  ["kayıtsız bülten",m=>m.tufe.no=99999999,/KAYNAK/],
  ["yarım çeyrek",(_,s,g)=>g.pop(),/son dönem/],
  ["eksik grup",(_,s)=>s.at(-1).seri.pop(),/son dönem/],
]){
  test("Güncelleme reddedilir · "+ad,()=>{
    const veriler=structuredClone([b,RESMI_SERILER,GSYH]);
    boz(...veriler);
    assert.throws(()=>dogrula(...veriler,kaynak),hata);
  });
}

const plan=JSON.parse(oku("takvim.json"));
test("Ekonomik takvim sıralı ve yüklü bültenlerden ayrılmış",()=>{
  const html=panel(b,plan);
  const gunler=Array.from(html.matchAll(/data-gun="([^"]+)"/g),m=>m[1]);
  assert.deepEqual(gunler,[...gunler].sort());
  assert.equal(html.match(/data-veri="1"/g).length,3);
  assert.equal(html.match(/data-kurum="TCMB"/g).length,plan.tcmb.length);
  assert.equal(gunler.length,3+plan.tcmb.length+Object.values(b).filter(x=>plan.tuik[x.no]).length);
});
test("Takvim geçersiz tarih, kaynak ve tekrarlanan kaydı reddeder",()=>{
  for(const tcmb of [[["2027-02-29",1]],[plan.tcmb[0],plan.tcmb[0]]])
    assert.throws(()=>panel(b,{...plan,tcmb}));
  assert.throws(()=>panel(b,{...plan,kaynak:"https://example.org"}));
});
