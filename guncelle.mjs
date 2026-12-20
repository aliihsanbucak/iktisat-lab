import {cpSync, mkdtempSync, mkdirSync, readFileSync, renameSync, rmSync, watch, writeFileSync, existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {execFileSync} from "node:child_process";
const kok=fileURLToPath(new URL(".",import.meta.url));
const resmi=join(kok,"dogrulama/resmi");

async function guncelle() {
  const gecici=mkdtempSync(join(tmpdir(),"iktisat-lab-"));
  const cikti=["src/veri.js","deneme/Iktisat-Lab.html","deneme/Seri-Atolyesi.html","dist/index.html"];
  try {
    for(const ad of ["src","test","dogrulama/resmi","package.json","build.mjs","bulten.mjs"])
      cpSync(join(kok,ad),join(gecici,ad),{recursive:true});
    mkdirSync(join(gecici,"deneme"));
    const calistir=(...args)=>execFileSync(process.execPath,args,{cwd:gecici,encoding:"utf8",windowsHide:true});
    calistir("build.mjs");
    const sonuc=calistir("--test","test/");
    console.log(sonuc.trim().split("\n").slice(-8).join("\n"));
    const arsivler=["Iktisat-Lab-Deneme.zip","Seri-Atolyesi-Deneme.zip"];
    const paket=["Iktisat-Lab.html","BENI_OKU.txt","Deneme-Rehberi-ve-Form.html"];
    for(const ad of paket.slice(1)) cpSync(join(kok,"deneme",ad),join(gecici,"deneme",ad));
    const py=process.platform==="win32"?"py":"python3";
    const zip=(...args)=>execFileSync(py,[...(py==="py"?["-3"]:[]),"-m","zipfile",...args],{cwd:join(gecici,"deneme"),windowsHide:true});
    const eski=cikti.map(ad=>existsSync(join(kok,ad))?readFileSync(join(kok,ad)):null);
    const yeni=cikti.map(ad=>readFileSync(join(gecici,ad)));
    const ayni=yeni.every((v,i)=>eski[i]?.equals(v));
    if(ayni&&arsivler.every(ad=>existsSync(join(kok,ad)))) return console.log("Veri ve uygulama zaten güncel.");
    if(eski[0]){
      const once=await import("./src/veri.js?once="+Date.now());
      const sonra=await import(pathToFileURL(join(gecici,"src/veri.js")));
      const sonCeyrek=m=>m.GSYH.map(x=>x.donem).sort().at(-1);
      if(sonra.YERLESIK_TUFE.son<once.YERLESIK_TUFE.son||sonCeyrek(sonra)<sonCeyrek(once))
        throw Error("Önceki bir bültene dönüş engellendi.");
    }
    zip("-c",join(gecici,arsivler[0]),...paket);
    zip("-t",join(gecici,arsivler[0]));
    for(const ad of arsivler){
      cikti.push(ad);
      eski.push(existsSync(join(kok,ad))?readFileSync(join(kok,ad)):null);
      yeni.push(readFileSync(join(gecici,arsivler[0])));
    }
    const yaz=(i,veri)=>{
      const ad=join(kok,cikti[i]), ara=ad+".tmp-"+process.pid;
      if(!veri) return rmSync(ad,{force:true});
      try {
        writeFileSync(ara,veri);
        renameSync(ara,ad);
      } finally {rmSync(ara,{force:true});}
    };
    let i=0;
    try {for(;i<cikti.length;i++) yaz(i,yeni[i]);}
    catch(e) {while(i>0){i--;yaz(i,eski[i]);} throw e;}
    console.log("Doğrulanmış sürüm hazır. Açık sayfayı yenileyin.");
  } finally {rmSync(gecici,{recursive:true,force:true});}
}
const izle=process.argv.includes("--izle");
async function dene(){
  try {await guncelle();}
  catch(e){
    console.error("Güncelleme tamamlanamadı.",e.stdout?.slice(-2500)||e.message);
    if(!izle) process.exitCode=1;
  }
}
if(izle){
  let bekle;
  watch(resmi,(_,ad)=>{
    if(ad && !/\.(csv|md|json)$/i.test(ad)) return;
    clearTimeout(bekle);
    bekle=setTimeout(dene,1500);
  });
  console.log("Yerel TÜİK dosyaları izleniyor. Durdurmak için Ctrl+C.");
}
dene();
