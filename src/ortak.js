import { t, en, dil } from "./dil.js";
import * as c from "./cekirdek.js";
export const el = id=>document.getElementById(id);
export const kac = x=>String(x??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
export const kisa = (s,n=32)=>s.length>n?s.slice(0,n-1).trimEnd()+"…":s;
export const fmt = (v,k=2)=>Number.isFinite(v)?c.yuvarla(v,k).toLocaleString(dil,{minimumFractionDigits:k,maximumFractionDigits:k}):"—";
export function tarih(d,tam=false){
  if(!d) return "—";
  if(d.includes("-Q")) return d.slice(0,4)+" "+t("Ç","Q")+d.at(-1);
  return new Date(d+"-01").toLocaleDateString(dil,{timeZone:"UTC",month:tam?"long":"short",year:"numeric"});
}
export function indir(blob,ad){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download=ad;
  document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
export function csvYaz(satirlar,ayrac=en?",":";"){
  return satirlar.map(satir=>satir.map(v=>{
    if(v==null)return "";
    if(typeof v==="number")return Number.isFinite(v)?String(v).replace(".",en?".":","):"";
    const y=String(v).replace(/[\t\r\n]/g," ").trim();
    const x=/^[=+\-@]/.test(y)?"'"+y:y;
    return x.includes(ayrac)||x.includes('"')?'"'+x.replaceAll('"','""')+'"':x;
  }).join(ayrac)).join("\r\n");
}
export function csvIndir(satirlar,ad){
  indir(new Blob(["\ufeff"+csvYaz(satirlar)],{type:"text/csv;charset=utf-8"}),"iktisat-lab-"+ad+".csv");
}
export function tablo(bas,rows){
  return `<table><thead><tr>${bas.map(x=>`<th scope="col">${kac(x)}</th>`).join("")}</tr></thead><tbody>`+
    rows.map(r=>`<tr>${r.map((x,i)=>i?`<td data-col="${kac(bas[i])}">${kac(x)}</td>`:`<th scope="row">${kac(x)}</th>`).join("")}</tr>`).join("")+"</tbody></table>";
}
export function secenek(sec,liste,deger){
  sec.replaceChildren(...liste.map(([id,ad])=>new Option(ad,id)));
  if(liste.some(([id])=>String(id)===String(deger)))sec.value=deger;
}
