// Standart, şifresiz XLSX için yalnız gerekli XML üyelerini yerel olarak aç.
import { t as L } from "./dil.js";
const limit=24*1024*1024;
const hata=m=>{throw new Error(m);};
const eleman=(x,ad)=>Array.from(x.getElementsByTagNameNS("*",ad));
const ilk=(x,ad)=>x.getElementsByTagNameNS("*",ad)[0];
function arsiv(buffer){
  const v=new DataView(buffer), d=new TextDecoder();
  const u16=i=>v.getUint16(i,true), u32=i=>v.getUint32(i,true);
  let son=v.byteLength-22;
  while(son>=0 && son>=v.byteLength-65557 && u32(son)!==0x06054b50) son--;
  if(son<0 || u32(son)!==0x06054b50) hata(L("Şifreli veya geçersiz Excel dosyası.","Encrypted or invalid Excel file."));
  let i=u32(son+16);
  const map=new Map();
  for(let n=0;n<u16(son+10);n++){
    if(u32(i)!==0x02014b50 || u16(i+8)&1) hata(L("Excel arşivi desteklenmiyor.","Excel archive not supported."));
    const ad=d.decode(new Uint8Array(buffer,i+46,u16(i+28)));
    map.set(ad,{pos:u32(i+42),tip:u16(i+10),boy:u32(i+20),ham:u32(i+24)});
    i+=46+u16(i+28)+u16(i+30)+u16(i+32);
  }
  return async (ad,opsiyonel=false)=>{
    if(!map.has(ad)) return opsiyonel?null:hata(L("Excel bileşeni eksik: ","Missing Excel part: ")+ad);
    const {pos,tip,boy,ham}=map.get(ad);
    if(ham>limit || ![0,8].includes(tip) || u32(pos)!==0x04034b50) hata(L("Excel sayfası çok büyük veya biçimi desteklenmiyor.","Excel sheet too large or format not supported."));
    const veri=new Uint8Array(buffer,pos+30+u16(pos+26)+u16(pos+28),boy);
    let akim=new Blob([veri]).stream();
    if(tip===8) akim=akim.pipeThrough(new DecompressionStream("deflate-raw"));
    const r=akim.getReader(), metin=new TextDecoder(), parc=[]
    let toplam=0;
    while(true){
      const {done,value}=await r.read();
      if(done)break;
      toplam+=value.length;
      if(toplam>ham){await r.cancel();hata(L("Geçersiz Excel boyutu.","Invalid Excel size."));}
      parc.push(metin.decode(value,{stream:true}));
    }
    const s=parc.join("")+metin.decode();
    if(toplam!==ham || /<!DOCTYPE/i.test(s)) hata(L("Excel içeriği geçersiz.","Invalid Excel content."));
    const xml=new DOMParser().parseFromString(s,"application/xml");
    if(ilk(xml,"parsererror")) hata(L("Excel XML içeriği okunamadı.","Could not read Excel XML."));
    return xml;
  };
}
export function excelTarih(n,eski){
  if(!Number.isFinite(n) || n<0 || n>2958465 || (!eski && Math.floor(n)===60)) hata(L("Geçersiz Excel tarihi.","Invalid Excel date."));
  const tarih=new Date((Math.floor(n)-(eski?24107:n<60?25568:25569))*86400000);
  return tarih.toISOString().slice(0,10);
}
const yazi=x=>eleman(x,"t").map(t=>t.textContent).join("");
async function kitapAc(f){
  if(f.size>limit) hata(L("Excel dosyası 24 MB sınırını aşıyor.","Excel file exceeds the 24 MB limit."));
  const xml=arsiv(await f.arrayBuffer());
  const w=await xml("xl/workbook.xml"), rel=await xml("xl/_rels/workbook.xml.rels");
  const eski=["1","true"].includes(ilk(w,"workbookPr")?.getAttribute("date1904"));
  const bag=new Map(eleman(rel,"Relationship").filter(x=>x.getAttribute("Type").endsWith("/worksheet") && !x.hasAttribute("TargetMode")).map(x=>[x.getAttribute("Id"),x.getAttribute("Target")]));
  const sayfalar=eleman(w,"sheet").map(x=>{
    const id=Array.from(x.attributes).find(a=>a.localName==="id")?.value;
    const yol=bag.get(id);
    return yol && {ad:x.getAttribute("name"),yol:yol.startsWith("/")?yol.slice(1):"xl/"+yol};
  }).filter(Boolean);
  if(!sayfalar.length) hata(L("Çalışma sayfası bulunamadı.","No worksheet found."));
  const s=await xml("xl/sharedStrings.xml",true), st=await xml("xl/styles.xml",true);
  const metin=s?eleman(s,"si").map(yazi):[];
  const bicimler=new Map(st?eleman(st,"numFmt").map(x=>[+x.getAttribute("numFmtId"),x.getAttribute("formatCode")]):[]);
  const stiller=st && ilk(st,"cellXfs")?eleman(ilk(st,"cellXfs"),"xf").map(x=>+x.getAttribute("numFmtId")):[];
  async function oku(i,bas){
    const sayfa=await xml(sayfalar[i].yol);
    let gen=0, form=0, bos=0, yuzde=0, boy=0;
    const satirlar=[];
    let satirNo=0;
    for(const row of eleman(sayfa,"row")){
      satirNo=Number(row.getAttribute("r")) || satirNo+1;
      if(satirNo<bas) continue;
      const satir=[];
      for(const cell of eleman(row,"c")){
        const ref=cell.getAttribute("r")?.match(/^[A-Z]+/)?.[0];
        const j=ref?[...ref].reduce((a,b)=>a*26+b.charCodeAt(0)-64,0)-1:satir.length;
        const t=cell.getAttribute("t"), val=ilk(cell,"v")?.textContent;
        const formul=!!ilk(cell,"f");
        if(formul) form++;
        if(t==="e" || (formul && !val)){bos++;continue;}
        if(!val && t!=="inlineStr") continue;
        let text=val;
        if(t==="s") text=metin[+val]??"";
        else if(t==="inlineStr") text=yazi(cell);
        else if(t==="d") text=val.slice(0,10);
        else if(t==="n" || !t){
          const stil=stiller[Number(cell.getAttribute("s"))];
          const kod=(bicimler.get(stil)||"").replace(/"[^"]*"|\\.|\[[^\]]*\]/g,"");
          if(j===0 && ((stil>=14 && stil<=17)||stil===22||/[yd]/i.test(kod))) text=excelTarih(+val,eski);
          else if(stil===9||stil===10||kod.includes("%")){text=String(Number((+val*100).toPrecision(15)));yuzde++;}
          else if(/[Ee]/.test(val)) text=Number(val).toLocaleString("en-US",{useGrouping:false,maximumSignificantDigits:15});
        }
        if(j>0 && ["s","inlineStr","str"].includes(t) && /^[-+]?(?:\d{1,3}(?:\.\d{3})+|\d+),\d+$/.test(text.trim())){
          text=text.trim().replaceAll(".","").replace(",",".");
        }
        if(j>=512 || (boy+=text.length)>limit) hata(L("Tablo çok geniş. İlgili sütunları seçip yapıştır.","Table too wide. Select the columns you need and paste them."));
        satir[j]=text.replace(/[\t\n\r]/g," ").replaceAll('"','""');
        if(satir[j].includes('"'))satir[j]='"'+satir[j]+'"';
      }
      if(satir.length){satirlar.push(satir);gen=Math.max(gen,satir.length);}
      if(satirlar.length*gen>500000) hata(L("Tablo 500.000 hücreyi aşıyor.","Table exceeds 500,000 cells."));
    }
    if(gen<2 || !satirlar.length) hata(L("İlk sütunda dönem, yanında en az bir seri gerekli.","Put periods in the first column and at least one series next to it."));
    return {metin:satirlar.map(r=>{r.length=gen;return r.join("\t");}).join("\n"),
      not:[form?L(`${form} formül hücresi için yalnız kayıtlı sonuçlar okunur.`,`Saved results only were read for ${form} formula cells.`):"",bos?L(`${bos} hatalı veya sonuçsuz hücre boş bırakıldı.`,`${bos} cells with errors or no result were left blank.`):"",yuzde?L(`${yuzde} yüzde hücresi 100 ile çarpıldı.`,`${yuzde} percentage cells were multiplied by 100.`):""].join(" ")};
  }
  return {sayfalar,oku};
}
export function dosyaKur(aktar){
  const el=id=>document.getElementById(id), mesaj=el("dosyaNot"), sec=el("excelSayfa");
  let kitap, istek=0;
  function hataGoster(e){
    mesaj.textContent=L("Dosya okunamadı. ","Could not read the file. ")+e.message+L(" Gerekirse tabloyu kopyalayıp yapıştır."," If needed, copy and paste the table.");
  }
  el("dosya").onchange=async e=>{
    const f=e.target.files[0]; if(!f)return;
    e.target.value="";
    const id=++istek;
    el("excelSec").hidden=true;
    mesaj.textContent=L("Dosya okunuyor…","Reading file…");
    try{
      if(/\.xls[xmb]?$/i.test(f.name)){
        if(!/\.xlsx$/i.test(f.name)) hata(L("Excel dosyasını .xlsx olarak kaydet.","Save the Excel file as .xlsx."));
        const yeni=await kitapAc(f);
        if(id!==istek)return;
        kitap=yeni;
        sec.replaceChildren(...kitap.sayfalar.map((s,i)=>new Option(s.ad,i)));
        el("excelSatir").value="1";
        el("excelSec").hidden=false;
        mesaj.textContent=f.name+L(" · Sayfayı ve ilk satırı seç."," · Choose the sheet and first row.");
      }else{
        const metin=await f.text();
        if(id===istek){aktar(metin,false);mesaj.textContent=f.name;}
      }
    }catch(e){if(id===istek)hataGoster(e);}
  };
  for(const alan of [sec,el("excelSatir")]) alan.oninput=()=>{istek++;};
  el("excelAktar").onclick=async()=>{
    const id=++istek;
    try{
      const bas=Number(el("excelSatir").value);
      if(!Number.isInteger(bas)||bas<1) hata(L("İlk satır pozitif tam sayı olmalı.","First row must be a positive whole number."));
      const i=Number(sec.value);
      const sonuc=await kitap.oku(i,bas);
      if(id!==istek)return;
      aktar(sonuc.metin,true);
      mesaj.textContent=kitap.sayfalar[i].ad+" · "+sonuc.not+L(" Okuma özetini ve kaynak satırını kontrol et."," Check the import summary and source line.");
    }catch(e){if(id===istek)hataGoster(e);}
  };
}