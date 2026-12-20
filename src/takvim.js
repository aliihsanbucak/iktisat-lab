import { t as L } from "./dil.js";
const al=id=>document.getElementById(id);
const liste=al("tkListe"), satirlar=[...liste.children];
const zaman=al("tkZaman"), ay=al("tkAy"), kurum=al("tkKurum");
const bolge={timeZone:"Europe/Istanbul"};
const tarih=d=>new Date(d).toLocaleDateString(L("tr-TR","en-GB"),{...bolge,day:"numeric",month:"long",year:"numeric"});
for(const m of new Set(satirlar.map(x=>x.dataset.gun.slice(0,7)))){
  ay.add(new Option(new Date(m+"-01").toLocaleDateString(L("tr-TR","en-GB"),{...bolge,month:"long",year:"numeric"}),m));
}
let sonGun;
function goster(){
  const bugun=new Date().toLocaleDateString("sv-SE",bolge);
  sonGun=bugun;
  const ileri=satirlar.filter(x=>x.dataset.gun>=bugun && x.dataset.veri==="0");
  const ilk=ileri[0]?.dataset.gun;
  const adlar=ileri.filter(x=>x.dataset.gun===ilk).map(x=>x.querySelector("strong").textContent);
  al("siradaki").textContent=ilk?(ilk===bugun?L("Bugün","Today"):tarih(ilk))+" · "+adlar.join(", "):L("İleri tarihli kayıt yok","No upcoming entries");
  let say=0;
  const ters=["gecmis","veri"].includes(zaman.value);
  for(const x of ters?[...satirlar].reverse():satirlar){
    const d=x.dataset.gun, yuklu=x.dataset.veri==="1";
    const uygun={gelecek:d>=bugun,gecmis:d<bugun,veri:yuklu,hepsi:true}[zaman.value];
    x.hidden=!uygun||!d.startsWith(ay.value)||(kurum.value!==""&&kurum.value!==x.dataset.kurum);
    x.querySelector("span").textContent=yuklu?L("Veri yüklü","Data loaded"):d===bugun?L("Bugün","Today"):d<bugun?L("Tarih geçti","Date passed"):L("Planlandı","Scheduled");
    if(!x.hidden) say++;
    liste.append(x);
  }
  al("tkSay").textContent=say?say+L(" kayıt · Türkiye saati"," entries · Türkiye time"):L("Bu seçimde kayıt yok. Tüm tarihleri görmek için filtreleri temizleyin.","No entries for this selection. Clear the filters to see all dates.");
  liste.scrollTop=0;
}
for(const sec of [zaman,ay,kurum]) sec.onchange=goster;
al("tkSifir").onclick=()=>{zaman.value="hepsi";kurum.value=ay.value="";goster();};
al("veriDurumu").ontoggle=goster;
function gunKontrol(){if(!document.hidden && sonGun!==new Date().toLocaleDateString("sv-SE",bolge))goster();}
document.addEventListener("visibilitychange",gunKontrol);
setInterval(gunKontrol,30000);
goster();
