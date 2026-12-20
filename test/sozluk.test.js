import {test} from "node:test";
import assert from "node:assert/strict";
import {sozluk} from "../src/sozluk.js";
import {RESMI_SERILER} from "../src/veri.js";
test("Sözlük terimleri eksiksiz ve kimlikleri tekil",()=>{
  const l=sozluk();
  assert.ok(l.length>=30);
  assert.equal(new Set(l.map(k=>k.id)).size,l.length);
  for(const k of l) for(const a of ["grup","terim","tanim","oku","yer"]) assert.ok(k[a]?.trim(),k.id+" "+a);
});
test("Çekirdek gösterge adları gömülü TÜİK serisinden gelir",()=>{
  const k=sozluk().find(x=>x.id==="cekirdek");
  for(const id of ["tufe_b","tufe_c"]) assert.ok(k.tanim.includes(RESMI_SERILER.find(s=>s.id===id).ad));
});
