const tarih = s => s.split("-").reverse().join(".");
function gecerli(s) {
  return /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
}
export function donemAdi(d, en = false) {
  return d.includes("Q") ? d.slice(0,4)+" · "+(en ? "Q"+d.at(-1) : d.at(-1)+". çeyrek") :
    new Date(d+"-01").toLocaleDateString(en ? "en-GB" : "tr-TR",{month:"long",year:"numeric",timeZone:"UTC"});
}
export function dogrula(b,seriler,gsyh,kaynak) {
  for(const k of ["tufe","yiufe","gsyh"]) {
    const {no,donem,yayim,erisim}=b[k];
    const q=k==="gsyh";
    if(!(q ? /^\d{4}-Q[1-4]$/ : /^\d{4}-(0[1-9]|1[012])$/).test(donem)) throw Error(k+" dönem hatası");
    const ay=q?Number(donem.at(-1))*3:Number(donem.slice(5));
    if(!gecerli(yayim)||!gecerli(erisim)||erisim<yayim||Date.parse(yayim)<Date.UTC(+donem.slice(0,4),ay,1))
      throw Error(k+" bülten tarihi hatalı");
    if(!Number.isSafeInteger(no)||no<=0||!kaynak.split("\n").some(l=>l.includes(tarih(yayim))&&new RegExp("/press/"+no+"(?![0-9])").test(l)))
      throw Error(k+" bülteni ve yayım tarihi KAYNAK.md içinde bulunamadı");
  }
  if(b.tufe.donem!==b.yiufe.donem) throw Error("Fiyat bültenleri aynı aya ait olmalı");
  function kontrol(id,seri,son,q=false) {
    let once;
    for(const {donem,deger} of seri) {
      const [y,a]=donem.split(q?"-Q":"-");
      const n=Number(y)*(q?4:12)+Number(a);
      if(!(q ? /^\d{4}-Q[1-4]$/ : /^\d{4}-(0[1-9]|1[012])$/).test(donem) || (once!==undefined && n!==once+1))
        throw Error(id+" eksik, tekrarlı veya sırasız dönem "+donem);
      if(!Number.isFinite(deger)||(!q&&!id.startsWith("ma_")&&deger<=0)) throw Error(id+" geçersiz değer "+donem);
      once=n;
    }
    if(seri.at(-1)?.donem!==son) throw Error(id+" son dönem bültenle uyuşmuyor");
  }
  for(const s of seriler) kontrol(s.id,s.seri,b.tufe.donem);
  const adlar=new Set(gsyh.map(x=>x.ad));
  if(adlar.size!==7||!adlar.has("GSYH")) throw Error("GSYH bileşenleri eksik");
  const ilk=new Set();
  for(const ad of adlar) {
    const seri=gsyh.filter(x=>x.ad===ad);
    kontrol(ad,seri,b.gsyh.donem,true);
    ilk.add(seri[0].donem);
  }
  if(ilk.size!==1) throw Error("GSYH başlangıç dönemleri farklı");
}
export function kunye(b) {
  return donemAdi(b.donem)+" bülteni (sayı "+b.no+", "+tarih(b.yayim)+").";
}
export function panel(b, plan={tcmb:[],tuik:{}}, en=false) {
  const ad=en?{tufe:"CPI and subgroups",yiufe:"D-PPI",gsyh:"Real GDP"}:{tufe:"TÜFE ve alt gruplar",yiufe:"Yİ-ÜFE",gsyh:"Reel GSYH"};
  const K=en?{tuik:"TurkStat",tcmb:"CBRT",bulten:"Release ",erisim:"Accessed ",yeni:"New release",kaynak:"Source ",saat:"14:00 TRT",takvim:"Calendar · Annex 2"}:{tuik:"TÜİK",tcmb:"TCMB",bulten:"Bülten ",erisim:"Erişim ",yeni:"Yeni bülten",kaynak:"Kaynak ",saat:"14.00 TSİ",takvim:"Takvim · Ek 2"};
  const liste=[];
  for(const k of Object.keys(ad)){
    const {donem,no,yayim,erisim}=b[k];
    const url="https://veriportali.tuik.gov.tr/tr/press/"+no;
    liste.push([yayim,"TÜİK",ad[k],donemAdi(donem,en),url,K.bulten+no,K.erisim+tarih(erisim)]);
    const gun=plan.tuik[no];
    if(gun) {
      if(gun<=yayim) throw Error("Sonraki bülten tarihi geçersiz");
      liste.push([gun,"TÜİK",ad[k],K.yeni,url,K.kaynak+no,""]);
    }
  }
  const turler=en?["MPC interest rate decision","Summary of the MPC meeting","Inflation Report","Financial Stability Report"]:["PPK faiz kararı","PPK toplantı özeti","Enflasyon Raporu","Finansal İstikrar Raporu"];
  for(const [gun,i] of plan.tcmb){
    if(!Number.isInteger(i)||!turler[i]||!/^https:\/\/www\.tcmb\.gov\.tr\/[\w%?=.\/#-]+$/.test(plan.kaynak)) throw Error("TCMB takvim kaydı geçersiz");
    liste.push([gun,"TCMB",turler[i],i===0?K.saat:"",plan.kaynak,K.takvim,""]);
  }
  const gorulen=new Set();
  return liste.sort(([a],[b])=>a.localeCompare(b)).map(([gun,kurum,baslik,not,url,kaynak,erisim])=>{
    const id=gun+baslik;
    if(!gecerli(gun)||gorulen.has(id)) throw Error("Takvim tarihi geçersiz veya tekrarlı");
    gorulen.add(id);
    const ad=new Date(gun).toLocaleDateString(en?"en-GB":"tr-TR",{weekday:"long",timeZone:"UTC"});
    return `<article data-gun="${gun}" data-kurum="${kurum}" data-veri="${erisim?1:0}">
      <time datetime="${gun}"><b>${+gun.slice(-2)}</b> ${donemAdi(gun.slice(0,7),en)}<small>${ad}</small></time>
      <div><strong>${baslik}</strong><small>${[en?(kurum==="TÜİK"?K.tuik:K.tcmb):kurum,not,erisim].filter(Boolean).join(" · ")}</small></div>
      <span></span><a href="${url}" target="_blank" rel="noopener noreferrer">${kaynak} ↗</a>
    </article>`;
  }).join("");
}
export { tarih };
