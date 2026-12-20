import { t } from "./dil.js";
import { el, kac, indir, tarih } from "./ortak.js";
import * as g from "./grafik.js";

// Uzun satırlar ve boşluksuz kodlar da çerçevede kalır.
export function satirla(metin,gen,olc){
  const satir=[];
  for(const p of metin.trim().split(/\r?\n/)){
    let s="";
    for(let kelime of p.trim().split(/\s+/)){
      if(s&&olc(s+" "+kelime)>gen){satir.push(s);s="";}
      if(olc(kelime)>gen){
        let parca="";
        for(const harf of kelime){
          if(parca&&olc(parca+harf)>gen){satir.push(parca);parca="";}
          parca+=harf;
        }
        kelime=parca;
      }
      s+=(s?" ":"")+kelime;
    }
    if(s)satir.push(s);
  }
  return satir;
}
export function sekil(liste,o,olc=(s,px)=>s.length*px*.62){
  const mm=o.kolon===1?90:170, W=o.kolon===1?405:760;
  const siyah=!!o.siyah, renk=siyah?"#161616":"#102239",vurgu=siyah?"#333333":"#006d65";
  const x=18,gen=W-2*x,sol=gen-12;
  const parca=[];
  let y=16;
  function metin(v,px,agirlik=400,dolgu=renk,tip="Libre Franklin"){
    const satir=satirla(v,sol,s=>olc(s,px,agirlik,tip));
    for(const s of satir){
      y+=Math.ceil(px*1.35);
      parca.push(`<text x="${x}" y="${y}" font-family="'${tip}', sans-serif" font-size="${px}" font-weight="${agirlik}" fill="${dolgu}">${kac(s)}</text>`);
    }
  }
  metin(o.no,14,650,vurgu);
  metin(o.baslik,23,600,renk,"Lab Serif");
  y+=4;
  metin(o.alt,14,450);
  y+=13;
  const legend=[];
  let lx=x;
  for(let i=0;i<liste.length;i++){
    const s=liste[i],etiket=s.etiket||s.ad;
    const satir=satirla(etiket,gen-54,v=>olc(v,13,550,"Libre Franklin"));
    const genislik=40+Math.max(...satir.map(v=>olc(v,13,550,"Libre Franklin")),0);
    if(lx>x&&lx+genislik>W-x){lx=x;y+=23;}
    const ty=y+15;
    legend.push(`<path d="M${lx} ${ty-4}h29" stroke="${siyah?"#222":g.PALET[i]}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="${g.DESEN[i]}"/>`);
    satir.forEach((v,j)=>legend.push(`<text x="${lx+37}" y="${ty+18*j}" font-size="13" font-weight="550" fill="${renk}">${kac(v)}</text>`));
    if(satir.length>1){y+=18*satir.length+5;lx=x;}
    else lx+=genislik+22;
  }
  if(lx>x)y+=23;
  parca.push(...legend);
  const H=o.kolon===1?276:370;
  const r=g.grafikCiz(liste,{kompakt:true,desen:true,siyah,genislik:W,yukseklik:H,tur:o.tur,ucGizle:true});
  if(!r.yerlesim) throw Error(t("Çizilecek veri yok.","No data to plot."));
  parca.push(`<g transform="translate(0 ${y})">${r.svg.slice(r.svg.indexOf(">")+1,-6)}</g>`);
  y+=H+5;
  parca.push(`<path d="M${x} ${y}H${W-x}" stroke="${vurgu}" stroke-width="1.2"/>`);
  y+=4;
  if(o.kaynak)metin(t("Kaynak · ","Source · ")+o.kaynak,13,550);
  if(o.not){y+=3;metin(t("Not · ","Note · ")+o.not,13);}
  if(o.kurum){y+=3;metin(o.kurum,13,550,vurgu);}
  const boy=y+17;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${kac(o.baslik)}" width="${mm}mm" height="${(mm*boy/W).toFixed(3)}mm" viewBox="0 0 ${W} ${boy}" font-family="'Libre Franklin', sans-serif"><title>${kac(o.no+" · "+o.baslik)}</title><desc>${kac([o.alt,...liste.map(s=>s.ad),o.kaynak,o.not].join(" · "))}</desc><rect width="100%" height="100%" fill="white"/>${parca.join("")}</svg>`;
  return {svg,W,H:boy,mm};
}

// W3C PNG, pHYs. Canvas'ın varsayılan çözünürlük bilgisini seçime göre değiştir.
export function pngDpi(veri,dpi){
  const gor=new DataView(veri.buffer,veri.byteOffset,veri.byteLength);
  if(gor.getUint32(0)!==0x89504e47||gor.getUint32(4)!==0x0d0a1a0a)throw Error("PNG");
  const ek=new Uint8Array(21),dv=new DataView(ek.buffer);
  dv.setUint32(0,9);dv.setUint32(4,0x70485973);
  dv.setUint32(8,Math.round(dpi/.0254));dv.setUint32(12,Math.round(dpi/.0254));ek[16]=1;
  let crc=0xffffffff;
  for(const b of ek.subarray(4,17)){
    crc^=b;
    for(let i=0;i<8;i++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1;
  }
  dv.setUint32(17,(crc^0xffffffff)>>>0);
  const d=[veri.subarray(0,8)];
  for(let p=8;p<veri.length;){
    const ad=gor.getUint32(p+4),son=p+12+gor.getUint32(p);
    if(son>veri.length)throw Error("PNG");
    if(ad!==0x70485973)d.push(veri.subarray(p,son));
    if(ad===0x49484452)d.push(ek);
    p=son;
  }
  return new Blob(d,{type:"image/png"});
}

const $=id=>el("y"+id);
export function yayinKur(fontluSvg){
  const modal=el("yayin"),ctx=document.createElement("canvas").getContext("2d");
  const olc=(s,px,w,f)=>{
    ctx.font=`${w} ${px}px '${f}', sans-serif`;
    return ctx.measureText(s).width;
  };
  let secim,mevcut,hazirlaniyor=false;
  const durum=m=>$("Durum").textContent=m;
  function ciz(){
    mevcut=null;
    $("Onizleme").replaceChildren();
    const text=k=>$(k).value.trim();
    const o={no:text("No"),baslik:text("Baslik"),alt:text("Alt"),kaynak:text("Kaynak"),not:text("Not"),kurum:text("Kurum"),kolon:+text("Kolon"),siyah:text("Renk")==="siyah",tur:secim.tur};
    try{
      const r=sekil(secim.liste,o,olc);
      const dpi=+$("Dpi").value,w=Math.round(r.mm*dpi/25.4),h=Math.round(r.H*w/r.W);
      $("Onizleme").innerHTML=r.svg;
      if(!o.baslik||!o.alt||!o.kaynak)throw Error(t("Başlığı, birimi, dönemi ve kaynağı tamamla.","Include a title, units, dates and a source."));
      if(r.mm*r.H/r.W>260)throw Error(t("Şekil A4 sayfaya sığmıyor. Metni kısalt veya genişliği değiştir.","The figure is too tall for A4. Shorten the text or change the width."));
      mevcut={...r,w,h,dpi};
      durum(`${w} × ${h} px · ${dpi} dpi · ${r.mm} mm`);
    }catch(e){durum(e.message);}
    $("Svg").disabled=$("Pdf").disabled=!mevcut;
    $("Png").disabled=!mevcut||hazirlaniyor;
  }
  $("Kapat").onclick=()=>modal.close();
  $("Ayar").oninput=ciz;
  $("Svg").onclick=()=>{
    if(mevcut)indir(new Blob([fontluSvg(mevcut.svg)],{type:"image/svg+xml;charset=utf-8"}),"iktisat-lab-figure.svg");
  };
  $("Png").onclick=async()=>{
    const r=mevcut;
    if(!r||hazirlaniyor)return;
    hazirlaniyor=true;$("Png").disabled=true;
    durum(t("Baskı dosyası hazırlanıyor…","Preparing print image…"));
    try{
      const img=new Image();
      img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(fontluSvg(r.svg));
      await img.decode();
      const canvas=document.createElement("canvas");
      canvas.width=r.w;canvas.height=r.h;
      canvas.getContext("2d").drawImage(img,0,0,r.w,r.h);
      const b=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
      if(!b)throw Error("PNG");
      const veri=new Uint8Array(await b.arrayBuffer());
      if(mevcut===r&&modal.open){
        indir(pngDpi(veri,r.dpi),`iktisat-lab-figure-${r.dpi}dpi.png`);
        durum(`${r.w} × ${r.h} px · ${r.dpi} dpi · ${r.mm} mm`);
      }
    }catch{durum(t("PNG oluşturulamadı. SVG seçeneğini kullan.","PNG creation failed. Try SVG."));}
    finally{hazirlaniyor=false;$("Png").disabled=!mevcut;}
  };
  $("Pdf").onclick=()=>{
    if(!mevcut)return;
    $("Baski").innerHTML=mevcut.svg;
    $("Baski").hidden=false;
    el("kagitStil").textContent="@page {size:A4;margin:17mm}";
    document.body.classList.add("sekil-baski");
    window.print();
  };
  window.addEventListener("afterprint",()=>{
    if(!document.body.classList.contains("sekil-baski"))return;
    document.body.classList.remove("sekil-baski");
    $("Baski").hidden=true;$("Baski").replaceChildren();
  });
  return async r=>{
    if(!r?.liste?.length)return;
    secim=r;
    $("Baslik").value=r.baslik;
    $("Alt").value=r.alt;
    $("Kaynak").value=r.kaynak.replace(/^\s*(Kaynak|Source)\s*[:·]\s*/i,"");
    $("Not").value=r.not||"";
    modal.showModal();
    modal.scrollTop=0;
    ciz();
    await document.fonts.ready;
    if(modal.open)ciz();
  };
}
