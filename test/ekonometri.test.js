import {test} from "node:test";
import assert from "node:assert/strict";
import {tOlasilik,ekk,orneklem,adf,kpss} from "../src/ekonometri.js";
import {donemEkle} from "../src/cekirdek.js";

const x=[1,2,3,4,5],y=[2,4,5,4,5];
const yakin=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<tol,a+" ≠ "+b);
const seri=a=>a.map((deger,i)=>({deger,donem:donemEkle("2000-01",i)}));
test("EKK küçük örnek, artıklar ve klasik standart hata",()=>{
  const r=ekk(y,[x]);
  yakin(r.katsayilar[0].deger,2.2);yakin(r.katsayilar[1].deger,.6);
  yakin(r.sse,2.4);yakin(r.r2,.6);yakin(r.duzeltilmis,7/15);
  yakin(r.katsayilar[1].sh,Math.sqrt(.08));yakin(r.dw,4.84/2.4);
  assert.equal(r.df,3);
  yakin(r.katsayilar[1].p,.124027062657554);
  yakin(r.katsayilar[1].ust,1.50013174529);
});
test("t olasılığı Cauchy özdeşliği ve simetri",()=>{
  for(const v of [0,.01,1,5,200]){
    yakin(tOlasilik(v,1),1-2*Math.atan(v)/Math.PI);
    yakin(tOlasilik(v,13),tOlasilik(-v,13));
  }
  assert.equal(tOlasilik(null,2),null);
});
test("HC1, Bartlett gecikme 0 ve 1 doğrudan hesap",()=>{
  // (x−x̄)u / Sxx = [0.16, −0.06, 0, −0.06, −0.04]
  const s=.0256+.0036+.0036+.0016;
  yakin(ekk(y,[x],{yontem:"hc1"}).katsayilar[1].sh,Math.sqrt(5*s/3));
  yakin(ekk(y,[x],{yontem:"hac"}).katsayilar[1].sh,Math.sqrt(5*s/3));
  yakin(ekk(y,[x],{yontem:"hac",gecikme:1}).katsayilar[1].sh,Math.sqrt(5*(s-.0096+.0024)/3));
});
test("EKK iki açıklayıcı, ölçek, tam uyum ve doğrusal bağımlılık",()=>{
  const z=[0,5,1,2,3],r=ekk(x.map((v,i)=>17+v*2-3*z[i]),[x,z.map(v=>v*1e8)]);
  [17,2,-3e-8].forEach((v,i)=>yakin(r.katsayilar[i].deger,v));
  assert.ok(r.tam);assert.equal(r.katsayilar[0].p,null);assert.equal(r.dw,null);
  assert.throws(()=>ekk(y,[x,x.map(a=>1-a)]));
  assert.throws(()=>ekk(y,[x.map(()=>1)]));
  assert.throws(()=>ekk(x.map(()=>1),[x]));
  assert.throws(()=>ekk(y,[x.slice(1)]));
});
test("Gecikme takvim üzerinden yapılır. Boşluklar DW ve HAC ile sıkıştırılmaz",()=>{
  const r=orneklem([{ad:"Y",seri:seri(y)},{ad:"X",seri:seri([1,2,null,4,5])}],0,1);
  assert.deepEqual(r.xler,[[1,2,4]]);assert.deepEqual(r.y,[4,5,5]);
  assert.equal(ekk(r.y,r.xler,r).dw,null);
  assert.throws(()=>ekk(r.y,r.xler,{...r,yontem:"hac",gecikme:1}),/Kesintisiz/);
});
test("KPSS testinde [1,−1] tekrarı, sıfır gecikme",()=>{
  const a=seri(Array.from({length:40},(_,i)=>i%2?-1:1));
  const r=kpss(a,{gecikme:0});
  yakin(r.istatistik,20/1600);assert.equal(r.red,false);
});
test("ADF ve KPSS eksik gözlem, küçük örnek, sabit ve kesintiler",()=>{
  const a=seri(Array(55).fill(7));
  for(const f of [adf,kpss]){
    assert.throws(()=>f(a));assert.throws(()=>f(seri(x)));
    assert.throws(()=>f([...a.slice(0,8),...a.slice(9)]),/Kesintisiz/);
    assert.throws(()=>f([...a,{donem:"2004-08",deger:null}]));
  }
});
test("ADF, sabit gecikmede örneklem boyutu ve kritik değer",()=>{
  const a=seri(Array.from({length:100},(_,i)=>Math.sin(i*i)+i*.1));
  const r=adf(a,{gecikme:2});
  assert.equal(r.n,97);yakin(r.kritik[1],-2.86154-2.8903/97-4.234/97**2-40.04/97**3);
  assert.equal(adf(a,{fark:true,trend:true,gecikme:2}).n,96);
  assert.ok(kpss(a).red);assert.ok(!kpss(a,{trend:true}).red);
});