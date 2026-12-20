# Seri Atölyesi Araştırma Raporu: Ek Resmî Seriler (Madde 4) ve Mevsimsellikten Arındırma (Madde 6)

*Araştırma tarihi: 19 Aralık 2026. Doğrudan resmî kaynaktan teyit edilemeyen ayrıntılar açıkça **"doğrulanmadı"** olarak işaretlenmiştir.*

---

## Soru A — Araca Gömülebilecek Ek Resmî Seriler (Madde 4)

### 1. TÜFE Özel Kapsamlı Göstergeler (Çekirdek B ve C)

* **Resmî kaynak:** Türkiye İstatistik Kurumu (TÜİK), aylık *Tüketici Fiyat Endeksi* haber bülteni — *"Özel Kapsamlı TÜFE Göstergeleri"* istatistiksel tablosu .
  * **B göstergesi:** İşlenmemiş gıda ürünleri, enerji, alkollü içkiler ve tütün ile altın hariç TÜFE .
  * **C göstergesi:** Enerji, gıda ve alkolsüz içecekler, alkollü içkiler ile tütün ürünleri ve altın hariç TÜFE .
  * **EVDS seri kodu:** 2003=100 döneminde `TP.FE.OKTG*` ön eki kullanılıyordu . 2025=100 geçişiyle üçüncü parti kaynaklarda yeni kodların **`TP.FE25.OKTG03` (B)** ve **`TP.FE25.OKTG04` (C)** olduğu aktarılmaktadır ; ancak bu yeni kodların doğrudan `tcmb.gov.tr` kataloğundaki birebir karşılığı **doğrulanmadı** (kullanım öncesi EVDS3 arayüzünden teyit edilmelidir).
* **İndirme yolu:** TÜİK Veri Portalı (TÜFE haber bülteni Excel istatistiksel tabloları / MEDAS)  ve TCMB EVDS (`evds3.tcmb.gov.tr` / `evds2.tcmb.gov.tr` > Fiyat Endeksleri > Özel Kapsamlı TÜFE Göstergeleri) .
* **Baz yılı:** **2025=100** (Ocak 2026 bülteni itibarıyla) .
* **Başlangıç ayı:** TÜİK'in 2026 Ocak geçişiyle geriye dönük tüm TÜFE tablolarını (özel kapsamlı göstergeler dahil) **2005 yılından itibaren** (`2005/01`) COICOP-2018 ve 2025=100 bazına dönüştürerek yayımladığı belirtilmektedir . *(Tarihsel olarak özel kapsamlı göstergeler 2005–2006'da yayımlanmaya başlamıştır; 2025=100 Excel dosyasının tam ilk gözlem ayı dosya içi kontrolle teyit edilmelidir).*
* **Kullanım / lisans koşulu:** **Yeniden dağıtım serbest.** TÜİK Yasal Uyarı metnine göre veri tabanlarından, yayınlardan ve bültenlerden elde edilen toplulaştırılmış istatistiksel veriler **"Kaynak: Türkiye İstatistik Kurumu (TÜİK)"** gösterilmek şartıyla ayrıca izin alınmaksızın yeniden kullanılabilir ve dağıtılabilir . *(5429 sayılı Türkiye İstatistik Kanunu md. 13 yasağı yalnızca bireysel/mikro veriler içindir — ).*
* **2025=100 baz değişikliğinin etkisi:** **Doğrudan ve kapsamlı.** Eski 2003=100 özel kapsamlı seriler kapatıldı . Yalnızca baz yılı değişmekle kalmadı, **COICOP-2018 (ECOICOP v2)** sınıflamasına geçildi ve grup ağırlık kaynağı Ulusal Hesaplar Hanehalkı Nihai Tüketim Harcamalarına kaydırıldı (, ). Sınıflama alt kalemleri değiştiği için eski 2003=100 serisiyle uç uca eklenmemeli; doğrudan TÜİK'in 2025=100 geriye dönük tam serisi kullanılmalıdır.
* **Doğrulama yolu:** TÜİK aylık *Tüketici Fiyat Endeksi* bülteninin *"Özel Kapsamlı TÜFE Göstergeleri (2025=100)"* Excel tablosundaki endeks seviyeleri + aylık/yıllık değişim oranlarıyla birebir eşleştirme ve 2025 yılı 12 aylık aritmetik ortalamasının 100,00 kontrolü.

---

### 2. Yurt İçi Üretici Fiyat Endeksi (Yİ-ÜFE)

* **Resmî kaynak:** TÜİK, aylık *Yurt İçi Üretici Fiyat Endeksi* haber bülteni — NACE Rev.2 / CPA 2008 sınıflaması (B: Madencilik ve taş ocakçılığı, C: İmalat, D: Elektrik, gaz, buhar ve iklimlendirme, E: Su temini) .
  * **EVDS seri kodu:** Genel endeks için yaygın kullanılan kod **`TP.TUFE1YI.T1`** ; EVDS3'te kodun değişmediği doğrudan `tcmb.gov.tr` üzerinden **doğrulanmadı**.
* **İndirme yolu:** TÜİK Veri Portalı (*Yurt İçi Üretici Fiyat Endeksi* bülteni istatistiksel Excel tabloları / MEDAS)  ve TCMB EVDS.
* **Baz yılı:** **2003=100** (güncel olarak devam etmektedir) .
* **Başlangıç ayı:** TÜİK metaverisine göre aylık seri **1982** yılından (`1982/01`) itibaren mevcuttur . *Teknik not:* 2005 öncesi değerler 1 ondalık basamakla, 2005/01'den itibaren 2 ondalık basamakla yayımlanmaktadır .
* **Kullanım / lisans koşulu:** **Yeniden dağıtım serbest** (TÜİK Yasal Uyarı; "Kaynak: TÜİK" ibaresi zorunlu) .
* **2025=100 baz değişikliğinin etkisi:** **Yok.** 2025=100 ve ECOICOP v2 dönüşümü yalnızca TÜFE için uygulanmış, Yİ-ÜFE **2003=100** temel yılıyla devam etmiştir (, ). *(Yİ-ÜFE için yakın dönemde planlanan bir baz yılı değişikliği tarihi **doğrulanmadı**).*
* **Doğrulama yolu:** TÜİK aylık *Yurt İçi Üretici Fiyat Endeksi* bültenindeki *"Yurt İçi Üretici Fiyat Endeksi ve Değişim Oranları (2003=100)"* Excel tablosuyla genel endeks değerlerinin ve aylık/yıllık değişim oranlarının birebir karşılaştırılması.

---

### 3. TÜFE Ana Harcama Grupları (Gıda, Konut, Ulaştırma…)

* **Resmî kaynak:** TÜİK, aylık *Tüketici Fiyat Endeksi* haber bülteni — *"Ana Harcama Gruplarına Göre Endeks Sayıları (2025=100, COICOP-2018 / ECOICOP v2)"* tablosu .
  * **Güncel 13 ana harcama grubu:** (1) Gıda ve alkolsüz içecekler, (2) Alkollü içecekler, tütün ve tütün ürünleri, (3) Giyim ve ayakkabı, (4) Konut, su, elektrik, gaz ve diğer yakıtlar, (5) Mobilya, mefruşat ve evde kullanılan ekipmanlar ile rutin ev bakım ve onarımı, (6) Sağlık, (7) Ulaştırma, (8) Bilgi ve iletişim, (9) Eğlence, dinlence, spor ve kültür, (10) Eğitim hizmetleri, (11) Lokantalar ve konaklama hizmetleri, (12) Sigorta ve finansal hizmetler *(yeni)*, (13) Kişisel bakım, sosyal koruma ve çeşitli mal ve hizmetler (, , ).
  * **EVDS seri kodu:** Eski 2003=100 döneminde `TP.FG.J01` – `TP.FG.J12` kullanılıyordu (ör. `TP.FG.J01` Gıda ve alkolsüz içecekler — ). Yeni 2025=100 sisteminde genel seri `TP.TUKFIY2025.GENEL` olarak geçmektedir ; 13 ana grubun yeni EVDS3 tekil seri kodları doğrudan `tcmb.gov.tr` üzerinden **doğrulanmadı**.
* **İndirme yolu:** TÜİK Veri Portalı (TÜFE haber bülteni Excel ekleri / MEDAS) ve TCMB EVDS.
* **Baz yılı:** **2025=100** .
* **Başlangıç ayı:** TÜİK açıklamasına göre geriye dönük dönüşüm **2005 yılından itibaren** (`2005/01`) yayımlanmıştır . *(Yeni ayrıştırılan 12. grup "Sigorta ve finansal hizmetler" için 2005/01'e kadar eksiksiz veri bulunup bulunmadığı bülten Excel dosyası açılmadan **doğrulanmadı**).*
* **Kullanım / lisans koşulu:** **Yeniden dağıtım serbest** (TÜİK Yasal Uyarı; "Kaynak: TÜİK" belirtilerek) .
* **2025=100 baz değişikliğinin etkisi:** **Yapısal kırılma / çok yüksek etki.** Ana grup sayısı 12'den 13'e çıktı , "Çeşitli mal ve hizmetler" bölündü , alt madde tasnifleri ve ağırlık kaynakları değişti. Eski 12 gruplu 2003=100 serileriyle karıştırılamaz; tek başına 2025=100 COICOP-2018 tablosu esas alınmalıdır.
* **Doğrulama yolu:** TÜİK aylık TÜFE bülteninin *"Ana Harcama Gruplarına Göre Endeks ve Değişim Oranları"* Excel tablosu ile birebir karşılaştırma + her bir grupta 2025 yılı 12 aylık ortalamasının 100,00'a eşitlenmesi testi.

---

### 4. Asgari Ücret (Net / Brüt)

* **Resmî kaynak:** T.C. Çalışma ve Sosyal Güvenlik Bakanlığı (ÇSGB) — Çalışma Genel Müdürlüğü, *"Yıllar İtibarıyla Net ve Brüt Asgari Ücretler"* sayfası (, ); birincil hukuki kaynak **Resmî Gazete**'de yayımlanan *Asgari Ücret Tespit Komisyonu Kararları*.
  * **EVDS seri kodu:** EVDS'de doğrudan standart bir resmî asgari ücret serisi bulunduğu **doğrulanmadı**.
* **İndirme yolu:** [csgb.gov.tr](https://www.csgb.gov.tr) > Asgari Ücret / İstatistik sayfaları (PDF/Excel/HTML tabloları) ve `resmigazete.gov.tr`. *(Güncel doğrulanan tutarlar: 2024 Brüt 20.002,50 / Net 17.002,12 TL; 2025 Brüt 26.005,50 / Net 22.104,67 TL; 2026 Brüt 33.030,00 / Net 28.075,50 TL — , , ).*
* **Baz yılı:** Yok (nominal TL tutarı).
* **Başlangıç ayı:** ÇSGB'nin toplu arşiv tabloları **1996'dan günümüze** uzanmaktadır ; 1996 öncesi ulusal kararların aynı tabloda yer alıp almadığı **doğrulanmadı**. 2005/01'den itibaren YTL/TL (altı sıfır atılmış) olarak kesintisizdir.
* **Aylık seriye çevirme yöntemi ve metodolojik uyarılar:**
  1. **Basamak fonksiyonu (step function):** Asgari ücret dönemlik (yılda 1 veya ara zamlı yıllarda 2 kez) belirlenir. Yürürlük dönemindeki her takvim ayına aynı nominal TL tutarı atanır (ör. ara zam yapılan yıllarda Ocak–Haziran ilk tutar, Temmuz–Aralık yeni tutar; yıllık dönemlerde Ocak–Aralık aynı tutar).
  2. **2005 öncesi ölçek:** 1 Ocak 2005 öncesi tutarlar alınacaksa $10^6$'ya bölünerek TL ölçeğine indirilmelidir.
  3. **Net ücret serisindeki vergi kırılmaları:** 2008'de Asgari Geçim İndirimi (AGİ) devreye girmiş , **1 Ocak 2022**'de 7349 sayılı Kanun ile asgari ücret tutarı kadar kazançtan gelir ve damga vergisi kaldırılarak AGİ yürürlükten kaldırılmıştır (, ). Bu nedenle 2008–2021 arası net ücretin "bekar/çocuksuz AGİ dahil" tanımı açıkça belirtilmeli; uzun dönemli homojen karşılaştırmalarda **brüt** seri de mutlaka sunulmalıdır.
* **Kullanım / lisans koşulu:** **Yeniden dağıtım serbest.** Asgari Ücret Tespit Komisyonu kararları Resmî Gazete'de yayımlanan resmî düzenlemelerdir; **5846 sayılı Fikir ve Sanat Eserleri Kanunu (FSEK) md. 31** uyarınca resmen yayımlanan mevzuat, tebliğ ve kararların çoğaltılması, yayılması ve işlenmesi tamamen serbesttir (, ).
* **2025=100 baz değişikliğinin etkisi:** Nominal seriye etkisi **yoktur**; araç içinde reel asgari ücret hesaplandığında 2025=100 TÜFE ile defle edileceği için yalnızca baz fiyat düzeyi 2025 fiyatlarına taşınır (reel değişim oranları değişmez).
* **Doğrulama yolu:** ÇSGB *"Yıllar İtibarıyla Net ve Brüt Asgari Ücretler"* tablosu ve ilgili yılların Resmî Gazete kararlarıyla (aylık brüt = günlük brüt × 30; yasal SGK/işsizlik/vergi kesintileriyle net teyidi) karşılaştırma.

---

### 5. TCMB Politika Faizi ve USD/TRY Aylık Ortalama Kur (EVDS)

#### 5a. USD/TRY Aylık Ortalama Kur
* **Resmî kaynak:** TCMB, *Gösterge Niteliğindeki Merkez Bankası Kurları*.
  * **EVDS seri kodları:** **`TP.DK.USD.A.YTL`** (ABD Doları Döviz Alış) ve **`TP.DK.USD.S.YTL`** (ABD Doları Döviz Satış) (, ).
* **İndirme yolu:** TCMB EVDS (`evds3.tcmb.gov.tr` / `evds2.tcmb.gov.tr` — frekans: Aylık, gözlem formülü: Ortalama) .
* **Baz yılı:** Yok (nominal kur).
* **Başlangıç ayı:** EVDS'de ilk kayıt **`02-01-1950`** (`1950/01` aylık) tarihindedir .
* **2025=100 baz değişikliğinin etkisi:** Doğrudan etkisi **yoktur**.
* **Doğrulama yolu:** EVDS aylık ortalama `TP.DK.USD.A.YTL` serisi ile TCMB günlük gösterge kurlarının ilgili aydaki iş günleri aritmetik ortalamasının karşılaştırılması (alış mı satış mı seçildiği serinin adında açıkça yazılmalıdır).

#### 5b. TCMB Politika Faizi (1 Hafta Vadeli Repo İhale Faiz Oranı)
* **Resmî kaynak:** TCMB Para Politikası Kurulu (PPK) kararları — *"1 Hafta Vadeli Repo İhale Faiz Oranı"* tablosu .
  * **EVDS seri kodu:** Üçüncü parti kaynaklarda politika faizi için **`TP.PY.P02.1H`** ve Ağırlıklı Ortalama Fonlama Maliyeti (AOFM) için **`TP.APIFON4`** kodları aktarılmaktadır (, ); ancak `TP.PY.P02.1H` kodunun doğrudan `tcmb.gov.tr` resmî EVDS3 kataloğundaki karşılığı **doğrulanmadı**.
* **İndirme yolu:** `tcmb.gov.tr` > Para Politikası > Merkez Bankası Faiz Oranları (karar tarihli tablo) ve EVDS.
* **Baz yılı:** Yok (yıllık basit % oran).
* **Başlangıç ayı:** **20 Mayıs 2010** (`2010/05`, ilk oran %7,00 — 18 Mayıs 2010 PPK kararı) (, ). *Önemli kısıt:* Mevcut 2005/01 TÜFE serisinden 5 yıl daha kısadır ve PPK kararları ay içinde yürürlüğe girdiğinden aylığa çevrilirken **"ay sonu"** ile **"gün ağırlıklı ortalama"** farklı sonuç verir.
* **2025=100 baz değişikliğinin etkisi:** Yok.
* **Doğrulama yolu:** TCMB *"1 Hafta Vadeli Repo İhale Faiz Oranı"* resmî karar tarihçesi tablosu ve ilgili PPK basın duyurularıyla karşılaştırma.

#### TCMB / EVDS Kullanım ve Yeniden Dağıtım Koşulu (Hem Kur Hem Faiz İçin)
* TCMB'nin Yasal Uyarı metnine göre sitedeki ve EVDS'deki veriler **yalnızca bilgilendirme amacıyla** yayımlanır, kaynak belirtilmesi esastır ve içerik/veri tabanı hakları TCMB'ye aittir .
* TÜİK'in açık *"izne gerek duymaksızın yeniden kullanımı mümkündür"* hükmüne veya FSEK md. 31 kapsamındaki Resmî Gazete serbestisine karşılık, TCMB verilerinin üçüncü taraf bir yazılıma gömülerek yeniden dağıtılmasına izin veren açık bir lisans / serbest yeniden dağıtım metni **doğrulanmadı** (özellikle ticari kullanım açısından kısıtlıdır; gömülecekse TCMB yasal uyarısı gözetilmeli veya ticari dağıtım için izin teyidi alınmalıdır).

---

### Madde 4 Özet Karşılaştırma Tablosu

| Seri | Kurum | Baz Yılı | Başlangıç | 2025=100 Etkisi | Yeniden Dağıtım |
|---|---|---|---|---|---|
| **Özel Kapsamlı TÜFE (B, C)** | TÜİK | 2025=100 | 2005/01* | Yüksek (ECOICOP v2) | Serbest (kaynaklı) |
| **Yİ-ÜFE (Genel)** | TÜİK | 2003=100 | 1982/01 | Yok | Serbest (kaynaklı) |
| **TÜFE 13 Ana Grup** | TÜİK | 2025=100 | 2005/01* | Yapısal (12→13 grup) | Serbest (kaynaklı) |
| **Asgari Ücret (Brüt/Net)** | ÇSGB / RG | Yok (TL) | 1996 (arşiv)* | Yok (nominal) | Serbest (FSEK md. 31) |
| **USD/TRY Ort. Kur** | TCMB (EVDS) | Yok (TL) | 1950/01 | Yok | Açık lisans doğrulanmadı |
| **Politika Faizi (1H Repo)** | TCMB | Yok (%) | 2010/05 | Yok | Açık lisans doğrulanmadı |

*\*Gömme öncesinde ilgili resmî Excel/tablo dosyasının ilk satırı doğrudan teyit edilmelidir.*

---

## Soru B — Mevsimsellikten Arındırma (Madde 6)

### 1. TÜİK ve TCMB Hangi Yöntem ve Yazılımı Kullanıyor?

* **TÜİK:** Eurostat (Avrupa İstatistik Sistemi) tavsiyeleri doğrultusunda **TRAMO-SEATS** (Gómez ve Maravall, 1996) yöntemini ve Belçika Merkez Bankası, Eurostat ile Bundesbank/ECB iş birliğiyle geliştirilen **JDemetra+** yazılımını kullanmaktadır (, ).
* **TCMB:** Enflasyon Raporları, Ekonomi Notları, makroekonomik analizler ve *Merkez'in Güncesi* (`tcmbblog.org`) çalışmalarında enflasyon (TÜFE, çekirdek B/C, hizmetler) ve reel sektör göstergelerinin mevsim ve takvim etkilerinden arındırılmasında yaygın olarak **TRAMO-SEATS** yöntemini ve **JDemetra+** altyapısını kullanmaktadır (, ). *(TCMB'nin belirli alt çalışmalarda X-13ARIMA-SEATS'i de kullanıp kullanmadığı bu araştırmada doğrudan **doğrulanmadı**; kurumsal ana standart TRAMO-SEATS / JDemetra+'tır).*

---

### 2. Saf JavaScript ile Tarayıcıda Yapılabilecek Seçenekler

| Seçenek | Tarayıcı / WASM Durumu | Doğruluk | Lisans | Uygulama Zorluğu |
|---|---|---|---|---|
| **X-13ARIMA-SEATS / JDemetra+ portu** | **Resmî veya yaygın WASM/JS portu yok.** X-13 Fortran (`x13as`) ve dosya G/Ç tabanlı (, ); JDemetra+ Java tabanlı . | En yüksek (ancak Türkiye takvim regresörleri ayrıca kurulmalı) | X-13: ABD Kamu Malı  / JDemetra+: EUPL copyleft  | **Çok yüksek.** Emscripten + sanal dosya sistemiyle özel WASM derlemesi ve tek HTML'e MB'larca gömme gerektirir; pratik değil. |
| **STL (Cleveland et al., 1990)** | Olgun saf JS tam STL paketi nadir *(dikkat: `node-stl` 3B CAD dosyası içindir)*. WASM/Rust tarafında [grafana/augurs](https://github.com/grafana/augurs) (MSTL/STL, JS/WASM), `@iyulab/u-analytics`, `isocline` var (, , ). Saf JS'de [stdlib-js/stats-lowess](https://github.com/stdlib-js/stats-lowess) üzerine ya da sıfırdan (~300–500 satır) yazılabilir. | **Orta.** Değişen mevsimselliği ve aykırı değerleri yakalar; **ancak RegARIMA ve takvim/bayram düzeltmesi yoktur**, uç nokta revizyonu yüksektir. | `augurs`: MIT / Apache-2.0 ; sıfırdan saf JS yazımı: kısıt yok. | **Orta.** Sıfırdan saf JS yazımı ve R/Python referans testleri gerekir; tek HTML'e sığar. |
| **Klasik Oranlı-Hareketli Ortalama (2×12 CMA)** | Harici kütüphanesiz ~50–100 satır saf JS ile doğrudan yazılır. | **Düşük.** Sabit mevsimsellik varsayar; **ilk 6 ve son 6 ayda trend vermez**; şoklara (pandemi, kur sıçraması) aşırı duyarlıdır; takvim/bayramı tamamen ıskalar. | Kısıt yok (özgün kod). | **Çok düşük** (fakat istatistiksel hata maliyeti çok yüksek). |

---

### 3. Sonuç Doğrulama ve Resmî Arındırılmış Türkiye Serileri

Bir araç mevsimsellikten arındırma sunuyorsa iki katmanlı doğrulama şarttır:
1. **Algoritmik doğrulama:** Kullanılan algoritmanın referans motorlarla (ör. STL için R `stats::stl` / Python `statsmodels.tsa.seasonal.STL`; TRAMO/X-13 için JDemetra+ / R `seasonal`) birebir sayısal eşleşmesi.
2. **Resmî seri karşılaştırması:** TÜİK'in hem ham hem de mevsim etkilerinden arındırılmış olarak yayımladığı resmî seriler üzerinde çalıştırılıp, özellikle **aylık % değişimlerde (MoM)**, bayram aylarında ve son 6 gözlemde sapma (MAE/RMSE/yön uyumu) ölçümü.

**Türkiye'de TÜİK tarafından resmî olarak mevsim (ve takvim) etkilerinden arındırılmış yayımlanan başlıca seriler:**
* **Mevsim Etkilerinden Arındırılmış TÜFE Göstergeleri:** TÜİK ve TCMB iş birliğiyle **4 Ekim 2024**'ten beri her ay TÜFE bülteninden bir iş günü sonra (saat 16.00'da) yayımlanmaktadır; Genel TÜFE, özel kapsamlı B ve C göstergeleri, işlenmemiş gıda, enerji, mallar ve hizmetler kırılımlarını içerir (, ).
* **Sanayi Üretim Endeksi** (aylık; takvim + mevsim ve takvim arındırılmış) .
* **İşgücü İstatistikleri** (aylık; işsizlik, istihdam, işgücüne katılma oranı).
* **Dönemsel GSYH** (çeyreklik; mevsim ve takvim arındırılmış + takvim arındırılmış) .
* **Perakende Satış Endeksleri, Ciro Endeksleri ve Güven Endeksleri** (Hizmet, Perakende Ticaret, İnşaat — aylık) (, ).

---

### 4. Takvim / Bayram Etkisi Türkiye İçin Neden Önemli ve Basit Yöntemler Bunu Nasıl Iskalar?

* **Hicri takvim kayması:** Hicri yıl Miladi yıldan yaklaşık **10–11 gün kısa** olduğu için Ramazan ayı, Ramazan Bayramı ve Kurban Bayramı her yıl geriye kayar ve ~33 yılda tüm takvim aylarını dolaşır .
* **Ekonomik etkiler:**
  * *Üretim ve çalışma günü etkisi:* Arefe ve idari izinlerle birleşen dini bayram tatilleri ay içindeki iş günü sayısını sert biçimde değiştirir; sanayi üretimi, perakende satışlar ve dış ticaret verilerinde büyük geçici sıçramalar/düşüşler yaratır (Atabek, Atuk, Coşar ve Sarıkaya, TCMB Ekonomi Notu 09/03 — ; Atabek, TCMB Ekonomi Notu 10/14 — ).
  * *Fiyat ve tüketim etkisi:* Ramazan ayında gıda fiyatları (et, sebze, bakliyat), Kurban Bayramı'nda et/giyim/ulaştırma fiyatları öncü, eş anlı ve gecikmeli olarak etkilenir (Özmen ve Sarıkaya, TCMB Ekonomi Notu 2014-14 — ; Atabek Demirhan, Bahça ve Bayraktar, TCMB Ekonomi Notu 26/05 — ).
* **Resmî modelleme vs. basit yöntemler:** TÜİK ve TCMB, JDemetra+ / TRAMO-SEATS içinde 4 takvim bileşenini (hafta sonu, sabit resmî tatiller, **arefe günleri dahil Hicri hareketli bayramlar**, artık yıl) özel kukla değişkenlerle (RegARIMA) modeller . Klasik CMA ve STL ise yalnızca **sabit 12 aylık periyodu** görür; dışsal takvim regresörü içermezler. Bayram bir yıl Nisan'a, birkaç yıl sonra Mart'a kaydığında basit yöntemler bunu mevsimsellik olarak ayıklayamaz ve **doğrudan o ayın ana eğilimine / arındırılmış aylık değişimine** yansıtır; bu da ekonomisti yanlış trend yorumuna sürükler.

---

## Öneri

### Madde 4 — Gömülecek Ek Seriler ve Öncelik Sırası

Seri Atölyesi'nin *"çevrimdışı tek HTML + kaynaksız/doğrulanamayan sayı yok + sıfır lisans riski"* ilkelerine göre önerilen **3 seri ve öncelik sırası**:

1. **TÜFE Özel Kapsamlı Göstergeler — B ve C (TÜİK, 2025=100, 2005/01–2026/11):**
   * *Neden 1. sıra:* Araçtaki mevcut manşet TÜFE ile aynı kurum, aynı bülten, aynı baz yılı (2025=100), aynı başlangıç ayı ve aynı açık yeniden dağıtım serbestisi (TÜİK Yasal Uyarı). Ekonomistlerin enflasyon ana eğilimini ölçerken manşet TÜFE'nin hemen yanında baktığı ilk iki çekirdek seridir; güncelleme maliyeti neredeyse sıfırdır.
2. **Yurt İçi Üretici Fiyat Endeksi — Yİ-ÜFE Genel (TÜİK, 2003=100, 2005/01–2026/11 veya 1982/01–2026/11):**
   * *Neden 2. sıra:* Üretici/sanayi/maliyet serilerini defle etmek, ÜFE–TÜFE makasını ve geçişkenliği izlemek ve vergi/ihale hesaplamaları için ekonomistlerin en sık ihtiyaç duyduğu ikinci fiyat endeksidir. 2025=100 revizyonundan etkilenmediği için tarihsel bütünlüğü sağlam, kaynağı TÜİK olduğu için yeniden dağıtımı serbesttir.
3. **TÜFE Ana Harcama Grupları (TÜİK, 2025=100, 13 grup — 2005/01–2026/11):**
   * *Neden 3. sıra:* Gıda, konut, ulaştırma, lokanta-otel gibi sektör bazlı reel değer ve alt enflasyon analizleri için çok yüksek talep görür. 2025=100 TÜFE bülteniyle tek hamlede doğrulanıp güncellenir, 13 seri toplamda birkaç kilobayt yer tutar ve TÜİK lisans serbestisi altındadır.
   * *Alternatif / 4. sıra notu:* Sektör deflatöründen ziyade ücret/gelir analizi hedefleniyorsa 3. sıraya (ya da hemen arkasına) **Brüt ve Net Asgari Ücret (ÇSGB / Resmî Gazete, FSEK md. 31 ile tamamen serbest)** konabilir; ancak net seride 2008 AGİ ve 2022 vergi istisnası kırılmaları arayüzde açık dipnotla gösterilmelidir.
   * *TCMB USD/TRY ve Politika Faizi neden ilk 3'te değil?* TCMB'nin açık yeniden dağıtım lisansı TÜİK/Resmî Gazete kadar net doğrulanmamıştır; politika faizi yalnızca Mayıs 2010'dan başlar ve ay içi kararların aylığa çevrimi (ay sonu vs ağırlıklı ortalama, AOFM sapması) yoruma açıktır. Bu iki seri gömmek yerine kullanıcının EVDS'den yapıştırmasına bırakılmalıdır.

---

### Madde 6 — Mevsimsellikten Arındırma Kararı: **(a) Hiç Yapmamak**

Doğruluk ilkesi açısından net öneri **(a) araca otomatik mevsimsellikten arındırma hesaplama motoru koymamak**tır:

* **Neden (c) değil?** X-13ARIMA-SEATS (Fortran) ve JDemetra+ (Java / EUPL) için tarayıcıda çalışan olgun bir WASM/JS portu yoktur. Çevrimdışı tek HTML dosyasında güvenilir bir TRAMO-SEATS + Türkiye Hicri bayram regresör motoru yaşatmak hem teknik hem bakım açısından orantısızdır.
* **Neden (b) değil?** Klasik oranlı-hareketli ortalama son 6 ayda trend bile üretemez; STL ise Türkiye için kritik olan Ramazan/Kurban kaymasını ve çalışma günü etkisini ıskalar. "Yaklaşık" etiketi kullanıcı sayıyı raporuna ya da grafiğine kopyaladığında kaybolur ve araç, TÜİK/TCMB'nin resmî TRAMO-SEATS serisinden özellikle bayram aylarında ve seri sonunda ciddi sapma gösteren "doğrulanamaz" sayılar üretmiş olur — bu da Seri Atölyesi'nin çekirdek doğruluk ilkesini zedeler.
* **Doğruluk ilkesine uygun pratik çözüm:** Hesaplama uydurmak yerine (1) mevsimsellikten arındırma ihtiyacı olan kullanıcıyı masaüstü **JDemetra+** ve TÜİK resmî tablolarına yönlendirmek; (2) enflasyon özelinde bu ihtiyaç güçlü ise algoritma yazmak yerine **TÜİK'in 4 Ekim 2024'ten beri resmen yayımladığı "Mevsim Etkilerinden Arındırılmış TÜFE (Genel, B, C)" serilerini doğrudan kaynaklı veri olarak araca gömmek** hem %100 doğru hem de bakım açısından sorunsuzdur.
