# İktisat Lab — Yöntem

Bu dosya, araçtaki her hesabın tanımını, dayanağını ve doğrulama durumunu gösterir. Formül numaraları (F1…F18) `src/cekirdek.js` ve ilgili modüllerdeki yorumlarla aynıdır. Resmî kaynakların listesi: `dogrulama/resmi/KAYNAK.md`.

**Genel kurallar**
- Dönemler tarih aritmetiğiyle bulunur. Seride bir ay eksikse, "bir önceki ay" ya da "12 ay önce" yanlış aya kaymaz; sonuç boş kalır.
- Gereken veri yoksa sonuç **boş** olur, asla 0 olmaz.
- Hesaplar yuvarlanmamış değerle yapılır. Yuvarlama yalnız gösterimdedir: yarım değer sıfırdan uzağa yuvarlanır (2,345 → 2,35).
- **Aylık ve çeyreklik** seriler desteklenir. Sıklık dönem sütunundan çıkarılır. Bir tabloda veya grafikte iki sıklık karışamaz. Günlük ya da haftalık veri önce aylıklaştırılmalıdır. Yıllık veri doğrudan desteklenmez.
- Payda sıfır ya da negatifse yüzde değişim tanımsızdır; sonuç boş kalır. Baz, referans ve fiyat endeksi değerleri pozitif olmalıdır, değilse işlem reddedilir.

## Formüller

| No | Hesap | Formül | Dayanak | Resmî veriyle sınama |
|---|---|---|---|---|
| F1 | Aylık % değişim | (Iₜ / Iₜ₋₁ − 1) × 100 | TÜİK bülteni: "bir önceki aya göre" | TÜİK'in iki tablosunda 513 ay; 512'si birebir (istisna aşağıda) |
| F2 | Yıllık % değişim | (Iₜ / Iₜ₋₁₂ − 1) × 100 | TÜİK: "bir önceki yılın aynı ayına göre" | 491 ay, hepsi birebir |
| F3 | Önceki yılın Aralık ayına göre | (Iₜ / I₍ᵧ₋₁₎₋Aralık − 1) × 100 | TÜİK: "bir önceki yılın Aralık ayına göre" | 491 ay, hepsi birebir |
| F4 | 12 aylık ortalamalara göre | (ort(Iₜ₋₁₁…Iₜ) / ort(Iₜ₋₂₃…Iₜ₋₁₂) − 1) × 100. 24 ayın tamamı gerekir | TÜİK: "on iki aylık ortalamalara göre" | 469 ay, hepsi birebir |
| F5 | Birikimli % değişim | (Iₜ / I₀ − 1) × 100. I₀: seçilen başlangıç ayının değeri; öncesi boş kalır | Tanım gereği. **Dikkat:** 2024'ün tamamının birikimi için başlangıç 2023 Aralık seçilmeli; 2024 Ocak seçilirse 11 aylık birikim çıkar | Elle hesaplanmış testler; pandas karşılaştırması |
| F6 | Baz değiştirme | I′ₜ = Iₜ / B × 100. B: bir ayın değeri ya da bir yılın 12 aylık ortalaması | **TÜİK TÜFE Metodoloji Dokümanı (2026), PDF s. 44:** "her bir endeks değeri, 2025 yılının ortalama endeksine bölünerek 100 ile çarpılır" | Eski seri (2003=100), 2025 ortalamasına bölündü: 252 ayın 250'si TÜİK'in yeni serisiyle 6 ondalığa kadar aynı (istisna aşağıda) |
| F7 | Reel değer | Rₜ = Nₜ × P_B / Pₜ. P_B: fiyat endeksinin son ayı, seçilen bir ay ya da bir yılın 12 aylık ortalaması | Deflate etme: nominal değer, fiyat endeksiyle baz dönem fiyatlarına çevrilir. "2025 ortalama fiyatlarıyla" ile "Kasım 2026 fiyatlarıyla" farklı düzeyler verir; grafik alt başlığı seçimi yazar | Elle hesaplanmış testler; pandas karşılaştırması |
| F8 | Hareketli ortalama | ort(Xₜ₋ₖ₊₁…Xₜ), geriye dönük. k ayın tamamı gerekir | Tanım gereği. Geriye dönük olduğu için dönüm noktalarını yaklaşık (k−1)/2 ay gecikmeli gösterir | Elle hesaplanmış testler; pandas karşılaştırması |
| F9 | Zincirleme bağlama | k = Yeni(R) / Eski(R). Geçiş ayı = yeni serinin ilk dolu ayı. Geçişten önce Eski × k, geçişten sonra yalnız yeni seri (yeni serideki boşluk eski seriyle doldurulmaz). R: ilk ortak ay (varsayılan) ya da ortak bir yılın ortalaması | Oran yöntemiyle bağlama. R, yeni serinin kendi baz yılıysa (o yılın ortalaması 100) işlem F6 ile aynıdır; TÜİK'in 2025=100 geçişi böyledir | 12 aylık ortalama oranlarla TÜİK'e karşı sınandı (aşağıda). Geçiş sıçraması ayrıca ölçülür ve uyarılır |

## Çeyreklik hesaplar

Dönemler `YYYY-Qn` olarak saklanır. Her seri nesnesinde `siklik` alanı `ay` veya `ceyrek` olur. Mevcut dizi API'si korunur. `donemEkle` dönem sıklığında adım atar, `donemFarki` aynı sıklıktaki iki dönem arasındaki adım sayısını verir. Eski `ayEkle` ve grafik `ayFarki` çağrıları aylık dönemlerde aynı sonucu verir. Eksik çeyreklerde dizi sırasına kayılmaz.

Aşağıdaki formüllerde t bir çeyrektir. Gerekli dönemlerden biri eksik ya da boşsa sonuç boştur. Payda ve baz için aylık hesapların pozitiflik kuralları geçerlidir.

| No | Çeyreklik hesap | Formül ve gereken veri |
|---|---|---|
| F1 | Çeyreklik % | (Iₜ / Iₜ₋₁ − 1) × 100. Bir önceki çeyrek gerekir |
| F2 | Yıllık % | (Iₜ / Iₜ₋₄ − 1) × 100. En az 5 çeyrek gerekir |
| F3 | Önceki yılın 4. çeyreğine göre % | (Iₜ / I₍ᵧ₋₁₎Q4 − 1) × 100 |
| F4 | Son 4 çeyreğin ortalamasının önceki 4 çeyreğe göre % | (ort(Iₜ₋₃…Iₜ) / ort(Iₜ₋₇…Iₜ₋₄) − 1) × 100. 8 çeyreğin tamamı gerekir |
| F5 | Birikimli % | (Iₜ / I₀ − 1) × 100. Başlangıçtan öncesi boş kalır. Tam yıl değişimi için başlangıç önceki yılın Q4 dönemidir |
| F6 | Baz değiştirme | I′ₜ = Iₜ / B × 100. B seçilen çeyreğin değeri veya baz yılındaki 4 çeyreğin aritmetik ortalamasıdır |
| F7 | Reel değer | Rₜ = Nₜ × P_B / Pₜ. P_B seçilen çeyrek, son tam fiyat çeyreği veya bir yılın 4 çeyrek ortalamasıdır |
| F8 | Hareketli ortalama | ort(Xₜ₋ₖ₊₁…Xₜ). k çeyreğin tamamı gerekir |
| F9 | Bağlama | k = Yeni(R) / Eski(R). R ilk ortak çeyrek veya ortak yılın 4 çeyrek ortalamasıdır. Geçişten önce Eski × k, geçişten itibaren yalnız yeni seri kullanılır |

F4'te ortalamaların oranı, toplamların oranıyla aynıdır. Her iki toplam da 4'e bölündüğünden bu katsayı sadeleşir. Akım değişkenlerinde bu yıllıklandırılmış büyüme TÜİK'in **dört çeyrek toplamı** mantığıyla aynıdır. Bir çeyreğin önceki çeyreğe göre büyümesini dördüncü kuvvete yükselten yıllıklandırma bu hesap değildir.

`ceyregeCevir(aylikSeri, "ortalama")` açık dönüşüm fonksiyonudur. PᵧQq = (Pᵧ,₃q₋₂ + Pᵧ,₃q₋₁ + Pᵧ,₃q) / 3. Üç ayın tamamı gerekir. Kısmi ilk veya son çeyrek, boş ay ve eksik satır bulunan çeyrek boş kalır. Aradaki tamamen eksik çeyrekler de boş olarak üretilir. Yöntem yalnız aritmetik ortalamadır.

Nominal seri çeyreklik ve fiyat endeksi aylıksa F7 bu dönüşümü kullanır. Arayüz dönüşümü seçimde, sonuç mesajında ve grafik alt başlığında belirtir. Fiyat endeksi zaten çeyreklikse doğrudan kullanılır. Aylık nominal seri ile çeyreklik fiyat endeksi eşleştirilmez. Aylık TÜFE'nin son iki ayı bulunan bir çeyrek tam sayılmaz. Örneğin Kasım 2026'da biten yerleşik endeksin son tam çeyreği 2026-Q3'tür.

**Doğrulama durumu:** Çeyreklik F1–F9, dönem okuma, eksik veri, sıklık ayrımı, fiyat endeksi dönüşümü ve grafik etiketleri elle hesaplanmış otomatik testlerle sınandı. Resmî çeyreklik sınama: TÜİK'in Dönemsel GSYH bültenindeki (III. Çeyrek 2026) yedi harcama bileşeninin zincirlenmiş hacim ve endeksinden hesaplanan yıllık büyüme, TÜİK'in yayımladığı 98 oranla birebir aynı (en büyük fark 10⁻¹⁴ puan; `test/resmi_ceyrek.test.js`). Veri, aracın okuyacağı biçimde ("2024 I", Türkçe ondalık) metin tablo olarak verildi, okuma da sınandı. Önceki çeyreğe göre ve dört çeyrek ortalamasına göre oranlar için TÜİK tablosunda yayımlanmış oran yok, bunlar resmî veriyle sınanmadı. Aşağıdaki diğer resmî karşılaştırmalar aylık seriler içindir.

## Gömülü resmî seriler

`build.mjs`, `dogrulama/resmi/` altındaki CSV'lerden 20 aylık seri üretir. Sayılar elle kopyalanmaz. Boş CSV hücreleri gömülü seriye satır olarak eklenmez. Paket yüklerken dönemler birleştirilir, bulunmayan değerler tabloda boş kalır. `RESMI_SERILER` kaynak, birim ve son dönem bilgisini taşır. Geriye uyumlu `YERLESIK_TUFE`, bu listedeki genel TÜFE ile aynı nesnedir.

| Seri | Gömülen değer | Dönem | Bülten |
|---|---|---|---|
| Genel TÜFE, B ve C | Endeks (2025=100) | 2005/01–2026/11 | TÜFE, Kasım 2026, sayı 58299 (03.12.2026) |
| Yİ-ÜFE | Endeks (2003=100) | 2010/01–2026/11 | Yİ-ÜFE, Kasım 2026, sayı 58036 (03.12.2026) |
| Arındırılmış genel TÜFE, B ve C | Yayımlanan aylık değişim (%) | 2005/02–2026/11 | TÜFE, Kasım 2026, sayı 58299 (03.12.2026) |
| 13 ana harcama grubu (COICOP 2018) | Endeks (2025=100) | 2005/01–2026/11 | TÜFE, Kasım 2026, sayı 58299 (03.12.2026), 'Harcama gruplarına göre endeks sonuçları' Düzey 2 |

B ve C göstergelerinin tam kapsam adları resmî özel kapsamlı göstergeler tablosundan alınmıştır. TÜFE ile Yİ-ÜFE farklı bazlardadır. Birlikte analizde değişim oranları karşılaştırılmalıdır. Reel değer işlemindeki yerleşik fiyat endeksi genel TÜFE olarak kalır.

### Mevsimsellik kararı

Araç mevsimsellikten arındırma hesaplamaz. TÜİK'in kendi yöntemiyle, takvim etkileri dahil arındırdığı seriler kullanılır. Bayramların yer değiştirmesi gibi etkiler, tarayıcıda yalnız STL veya hareketli ortalamayla güvenilir biçimde ayıklanamaz.

Arındırılmış serilerin 2005–2022 endeksleri iki ondalıkla yayımlandığı için endeksten yeniden hesaplanan aylık oranlar yayımlanan oranlardan 0,19 puana kadar ayrışır. TÜİK dipnotunda geçmiş dönemlerde küsurat farkları oluşabileceğini belirtir. Bu nedenle endeks yerine doğrudan CSV'deki yayımlanan aylık yüzde sütunları gömülür. Bu serilere **Seriyi olduğu gibi göster** uygulanır. Yeniden aylık değişim hesaplamak farklı bir ölçü üretir.

TÜİK arındırılmış serileri her ay geriye dönük revize eder. Gömülü sürüm Kasım 2026 bültenidir. Kaynaklar, dosyalar ve veri kontrolü `dogrulama/resmi/KAYNAK.md` içindeki **Ek seriler** bölümündedir. Otomatik testler yedi gömülü seriyi CSV sütunlarıyla birebir karşılaştırır. B ve C'nin Kasım 2026 aylık ve yıllık oranları, Yİ-ÜFE'nin dört oranı çekirdek fonksiyonlarla hesaplanıp TÜİK yayımıyla iki ondalıkta eşleştirilir. Arındırılmış genel TÜFE'nin aynı aydaki yayımlanan aylık oranı da sınanır.

## Doğrulama durumu özeti (20.12.2026)

| Hesap | Nasıl sınandı | Sonuç |
|---|---|---|
| F1–F8 aylık dönüşümler | Elle testler, pandas ile ikinci uygulama, TÜİK'in yayımladığı oranlar | 90.480 değerde fark 0; resmî oranlarda en çok 0,005 puan (yuvarlama) |
| F6 baz değiştirme, F9 bağlama | TÜİK'in 2003=100 ve 2025=100 serileri | TÜİK sonucuyla aynı; kırılmalı gerçek seri çiftiyle sınanmadı |
| Çeyreklik yıllık değişim | TÜİK GSYH harcama tablosu, 98 oran | Birebir; önceki çeyreğe ve 4 çeyrek ortalamasına göre oranlar resmî veriyle sınanmadı |
| F10 baz etkisi, F11 senaryo, F12 reel faiz | Elle testler; F10 tüm TÜFE aylarında ayrıştırma toplamı; F11 son 12 ayın gerçekleşen oranlarıyla geriye dönük yeniden üretim | Tutarlı |
| F13 yayılım, F14 reel ücret | Elle testler | Tanım gereği basit oranlar; resmî karşılığı yok |
| F15–F18 istatistikler | pandas ile ayrı hesap (korelasyon 5 gecikme, hareketli sapma, bileşik büyüme, mevsim profili) | Birebir |
| EKK, HC1, Newey–West, Durbin–Watson | **R 4.6.1** `lm`, `sandwich::vcovHC(type="HC1")`, `sandwich::NeweyWest(prewhite=FALSE, adjust=TRUE)`, `lmtest::dwtest` | 43 model, en büyük göreli fark 5·10⁻¹³ |
| ADF | R `lm` ile yardımcı regresyon, gecikme seçimi R'ın `AIC()` / `BIC()` fonksiyonlarıyla | 180 vaka, seçilen gecikme ve gözlem sayısı hep aynı, istatistik farkı 5·10⁻¹⁵ |
| KPSS | R'da tanımdan (Kwiatkowski vd. 1992, Bartlett çekirdeği, kısa bant) | 108 vaka, fark 1·10⁻¹⁵ |
| Ekonomik takvim | TCMB 2027 Para Politikası metni Ek 2 ve 8. madde (PDF metni çıkarılıp okundu) | 22 tarihin 22'si ve 14.00 karar saati aynı |
| Arayüz akışları | Taklit DOM ile testler ve tarayıcıda gözle kontrol (Türkçe ve İngilizce) | 155 test geçiyor |

Kritik değer tabloları (MacKinnon 2010, N=1; Kwiatkowski vd. 1992 Tablo 1) kaynaktaki sayılarla karşılaştırıldı. R'da `urca` ve `tseries` kurulu olmadığı için ADF ve KPSS bu paketlerle ayrıca çalıştırılmadı. ADF regresyonu ve KPSS istatistiği R'da yeniden kuruldu.

**Gösterim kuralı.** Genel bakış ve makro özet kartları TÜİK'in manşet yazımını izler: fiyat oranları iki ondalık, GSYH büyümesi tek ondalık. Örneğin 2026 Ç3 GSYH büyümesi tabloda 2,9510; bültende ve kartta %3,0 olarak gösterilir. Tam değer kartın ipucunda ve tablolarda görünür. Hesaplar her zaman yuvarlanmamış değerle yapılır.

## Doğrulama

### 1. adım: formüller (19 Aralık 2026)
1. **Elle hesaplanmış testler:** `test/cekirdek.test.js`, 24 test.
2. **İkinci uygulama:** `dogrulama/pandas_karsilastir.py`, F1–F8'i pandas ile ayrıca hesaplar (F9 kapsamda değil). Tohumlu 200 rastgele seri kullanıldı, serilerde eksik değer ve eksik satır var. 90.480 değer karşılaştırıldı, uyuşmayan 0. Bu uygulamayı da aynı geliştirici yazdığı için, tanımın kendisindeki ortak bir yanlışı yakalayamaz; o yüzden 2. adımda resmî veriyle, 4. adımda bağımsız denetimle sınandı.
3. **Kontrollerin hata yakaladığının kanıtı:** F4'e bilerek hata konuldu. pandas karşılaştırması 380 uyuşmazlık, elle yazılmış testler 1 hata verdi. Bu deneme yalnız F4 için yapıldı.

### 2. adım: resmî veriyle karşılaştırma (19 Aralık 2026)
Veri, TÜİK Veri Portalı'ndaki iki resmî tablodan alındı (ayrıntı: `dogrulama/resmi/KAYNAK.md`):
- **Kasım 2026 bülteni tablosu [2025=100]:** endeks 2005/01–2026/11 ve dört oran.
- **Aralık 2025 bülteni tablosu [2003=100]:** endeks 2005/01–2025/12 ve dört oran.

| Kontrol | Karşılaştırılan | Birebir | Not |
|---|---|---|---|
| Araç ↔ TÜİK, 2025=100 tablosu (F1–F4) | 1.004 oran | 1.003 | Tek fark: Nisan 2012 aylık oranı, aşağıda |
| Araç ↔ TÜİK, 2003=100 tablosu (F1–F4) | 960 oran | 960 | İstisna yok |
| F6: eski seri ÷ 2025 ortalaması × 100 ↔ TÜİK yeni serisi | 252 ay (6 ondalık) | 250 | Ocak ve Şubat 2005, aşağıda |
| F9: bağlanmış seriden 2026 oranları ↔ TÜİK | 22 oran | 22 | Bağlama katsayısını yalnız 11'i sınıyor: 2026'nın 12 aylık ortalama oranları paydada 2024 aylarını (Eski × k) kullanır. 11 yıllık oran yalnız yeni seriden hesaplandığı için bağlamayı sınamaz. Ayrıca iki TÜİK serisi zaten orantılı olduğundan bu sınama, orantısız serilerdeki geçiş sıçramasını göremez; o durum elle kurulmuş testle sınandı |
| Bülten manşetleri (Kasım 2026, Aralık 2025) | 8 oran | 8 | |

Bu kontrollerin hepsi `test/resmi.test.js` içinde kalıcı test olarak duruyor. Kod değişip bu sonuçlardan biri bozulursa test kırılır. Testler indirilmiş tablolara karşı çalışır; TÜİK sonradan revizyon yaparsa bunu kendiliğinden yakalamaz.

2003=100 satırında 960, aşağıdaki iki tablo karşılaştırmasında 1.008 oran olmasının nedeni: tablolar 2005 Ocak'tan başlıyor. Araç 2005 için oran hesaplayamaz (önceki yılın endeksi tabloda yok), TÜİK ise kendi tablosunda 2005 oranlarını da yayımlıyor.

**Açıklanan istisnalar**
1. **Nisan 2012, aylık (TÜİK 1,52, araç 1,51):** TÜİK, eski seriyi yeni baza taşırken endeksi 6 ondalığa yuvarlayarak yayımladı. O yuvarlamayla oran 1,51498 ile 1,51502 arasında herhangi bir değer olabilir; aralık tam 1,515 sınırının üstüne düşüyor. TÜİK'in oranı 6 ondalıklı yeni endeksten değil, daha hassas bir değerden hesaplanmış görünüyor; eski serinin kendisiyle (207,05 / 203,96) araç da 1,52 buluyor. Hangi değerden hesaplandığı kesin bilinmiyor. Yani fark formülden değil, yayımlanan verinin hassasiyetinden geliyor.
2. **Ocak ve Şubat 2005, F6:** Diğer 250 ay, eski tablodaki 2 ondalıklı değerlerin 2025 ortalamasına bölünmesiyle 6 ondalığa kadar aynı çıkıyor; demek ki TÜİK genelde yayımlanan değeri kullanmış. Yalnız bu iki ayda farklı (yuvarlanmamış ya da revize edilmiş) bir değer kullanılmış görünüyor. Geri çevrilince 114,4856 ve 114,5131 çıkıyor. İkisi de eski tablodaki 114,49 ve 114,51'e yuvarlanıyor, yani eski tabloyla çelişmiyor.

**TÜİK tablolarında gözlenen tutarsızlık**
TÜİK'in metodoloji dokümanı (PDF s. 47) şöyle diyor: "geçmiş yıllara ait TÜFE değişim oranları hiçbir ay ve yıl için 2003=100 bazlı seriden farklı değildir". İki tabloyu yan yana koyduğumuzda 1.008 oranın 1.007'si gerçekten aynı. Tek fark **Şubat 2006 yıllık değişiminde**: eski tabloda %8,15, yeni tabloda %8,14. Nedeni 2. istisna: yeni serinin Şubat 2005 değeriyle oran %8,1449, eski serinin değeriyle %8,1478 çıkıyor. Bu bir gözlemdir, TÜİK'e sorulmadı.

**İkincil kaynaklarla karşılaştırma:** Araştırma sırasında bazı ikincil kaynaklarda (haber metinleri) farklı rakamlar görüldü. Resmî bültene göre Aralık 2025'in 12 aylık ortalama oranı **%34,88** (bir kaynakta %34,76), Kasım 2026'nın önceki yılın Aralık ayına göre değişimi **%28,94** (bir kaynakta %28,84). Araç resmî bültenle aynı sonucu veriyor.

### 4. adım: bağımsız denetim (19 Aralık 2026)
Kod ve yöntem, yazanlardan bağımsız iki yapay zekâ aracına "hata bul" görevle denetletildi. İkisine de dosya değiştirme izni verilmedi. Her bulgu Claude tarafından somut girdiyle yeniden üretildi, düzeltildi ve `test/` altına kalıcı test olarak eklendi (`denetim:` ile başlayan testler).
- **Codex (kod denetimi):** 9 bulgu. Codex, 1.964 resmî oranı tam ondalık aritmetikle ayrıca hesapladı; araçla fark yok.
- **Gemini (yöntem denetimi):** bağlama ve ayrıştırma bulguları ile bu belgedeki abartılı ifadeler.

| Bulgu | Kaynak | Ne oluyordu | Şimdi |
|---|---|---|---|
| "250,000" gibi İngilizce binlik | Gemini | Uyarısız 250 okunuyordu | 250.000 okunur, uyarı çıkar |
| Aynı sütunda "3.596523" ve "4,25" | Codex | İlki 3.596.523 okunuyordu | Hücre hücre doğru okunur, uyarı çıkar |
| "1.2.3", "1,23.45", "1e309" | Codex | Sayı kabul ediliyordu | Reddedilir |
| Tırnaklı CSV ("A,B" başlığı) | Codex, Gemini | Sütunlar kayıyordu | Doğru bölünür |
| Günlük/haftalık veri | Gemini | Her ayın ilk günü alınıyordu | Reddedilir, aylıklaştırma istenir |
| 01/15/2024 gibi ABD tarihi; "APRIL 2024" | Gemini | Yanlış ay ya da tanınmıyordu | Sütundan sıra algılanır; tanınır |
| Sırasız girdide reel "son ay" | Codex | Yanlış ay baz alınıyordu | Girdi okunurken sıralanır |
| Sıfır baz/referans endeksi | Codex, Gemini | Sonuç sessizce 0'lanıyordu | Reddedilir |
| Negatif paydada % değişim | Gemini | Ters işaretli sonuç | Boş kalır |
| Bağlamada yeni serideki boşluk | Gemini | Eski seriyle yamanıyordu | Boş kalır |
| Bağlamada geçiş sıçraması (yıl ortalaması referansı, orantısız seriler) | Gemini | Fark edilmiyordu | Ölçülür; 0,005 puanı aşarsa arayüz uyarır |
| 14 haneli sayılarda yuvarlama | Gemini | 45.000.000.000.000,35 → ,40 | Doğru |
| Birbirine çok yakın değerlerde grafik | Codex | Sonsuz döngü | Düzeldi |
| Çok küçük sayılarda eksen etiketleri | Codex | Hepsi "0" | Yeterli ondalıkla yazılır |
| CSV/pano çıktısında "=" ile başlayan metin | Codex | Excel'de formül sayılabilirdi | Başına ' eklenir |

## Kullanıcı için pratik sonuç
- 2003=100 bazlı eski bir endeksi 2025=100'e çevirmek için **F6 (baz yılı 2025)** ya da **F9 (referans: 2025 yılı)** kullanılır. TÜİK'in iki serisi orantılı olduğu için ikisi de TÜİK'in yayımladığı sonucu verir.
- Kapsam ya da sepet farkı olan iki seriyi bağlarken **ilk ortak ay** ile bağlamak, geçiş ayında eski serinin aylık değişimini korur. Yıl ortalamasıyla bağlama, seriler orantılı değilse geçiş ayında yapay bir sıçrama üretebilir; araç bu durumda uyarır.
- Oranları en doğru hesaplamak için endeksin en hassas yayımlanmış hali kullanılmalı. TÜİK'in 2025=100 tablosundaki eski yıllar 6 ondalıklı; çok ender durumlarda 0,01 puanlık yuvarlama farkı çıkabilir.

## Sınırlar
Araç betimleyici dönüşümler yapar. Aşağıdakiler ya kapsam dışıdır ya da kullanıcının dikkatini ister.

**Veri ve biçim**
- Aylık ve çeyreklik seriler desteklenir. Yıllık veri doğrudan desteklenmez. Günlük ve haftalık veriyi önce aylık ortalama, ay sonu ya da aylık toplam olarak aylıklaştırın.
- Ondalık ayırıcı otomatik modda her sütunun bütününe bakılarak tahmin edilir. Bir sütundaki bütün değerler "20.000" ya da "250,000" gibi tam 3'lü gruplardansa ayırıcı binlik sayılır ve uyarı çıkar. Bütün değerleri tam 3 ondalıklı bir sütun (ör. "1.250", "2.375") bu yüzden yanlış okunur; uyarıyı görünce ondalık ayırıcıyı elle seçin. Okunan sayılar her zaman ön izlemede gösterilir.
- Gün içeren tarihler gün.ay.yıl kabul edilir. Sütunda ikinci parçası 12'yi aşan bir tarih varsa ay/gün/yıl okunur. Her iki parçası da 12 ve altında olan sütunlarda karar verilemez; uyarı çıkar.
- EVDS'den zaten "% değişim" olarak indirilmiş bir seriye yeniden değişim oranı uygulamayın. Önce endeks ya da düzey seriyi indirin.
- 12 aylık ortalamalara göre değişim (F4), endeks ortalamalarının oranıdır; son 12 ayın yıllık enflasyonlarının basit ortalaması değildir. Enflasyon hızla değişirken ikisi belirgin ayrışır.

**Hesap**
- Araç mevsimsellikten arındırma hesaplamaz. Mevsimsel serilerde aylık değişim yanıltıcı olabilir. Bayramların ve takvimin kayması yıllık değişimi de etkiler. TÜİK'in yayımladığı arındırılmış aylık yüzdeler gömülüdür.
- Sıfıra yaklaşan ya da negatif olabilen serilerde (cari denge, bütçe dengesi, net ihracat, reel faiz) yüzde değişim anlamsızdır; araç bu aylarda sonucu boş bırakır. Bu serilerde düzey farkı ya da GSYH'ye oran kullanın.
- Yayımlanan endeks yuvarlanmış olduğu için ondan hesaplanan oran resmî orandan zaman zaman 0,01 puan ayrışabilir. Mümkün olan en çok ondalıklı endeksi kullanın; araçtan 2 ondalıkla kopyalanan sonuçları yeniden hesaba sokmayın.
- Bağlama (F9) yalnız ölçek farkını giderir. Kapsam, tanım ya da sınıflama değişikliğinden doğan kırılmayı düzeltmez, yalnız görünmez kılar. Geçiş ayını aşan yıllık ve 12 aylık ortalama oranlar iki serinin karışımıdır.
- Yeniden bazlanan ya da bağlanan alt endekslerin ağırlıklı ortalaması genel endeksi vermez.

**Reel değer**
- Aylık TÜFE ayın ortalama fiyat düzeyidir. Ücret ve ciro gibi akım değişkenlerle uyumludur. Mevduat, kredi, rezerv gibi ay sonu stok değişkenler bununla bölünürse yüksek enflasyonda yaklaşık yarım aylık bir kayma olur.
- Her seri TÜFE ile reelleştirilmez: üretim ve ciro için Yİ-ÜFE, GSYH için GSYH deflatörü daha uygundur. Faiz gibi oran değişkenleri bu formülle değil Fisher denklemiyle reelleştirilir.
- "Yıl ortalaması fiyatlarıyla" seçeneği, yüksek enflasyonlu bir yılda yıl sonunu değil yaklaşık yıl ortasının fiyat düzeyini yansıtır.

**Doğrulamanın kapsamı**
- Genel TÜFE, B, C ve Yİ-ÜFE'de TÜİK'in yayımladığı aylık, Aralık'a göre, yıllık ve 12 aylık ortalama oranları, tablodaki tüm aylarda endeksten yeniden hesaplananla en çok 0,005 puan farklı (yuvarlama; ayrıntı `dogrulama/resmi/KAYNAK.md`). 13 ana harcama grubunun gömülü endekslerinden hesaplanan Kasım 2026 aylık, Aralık'a göre, yıllık ve 12 aylık ortalama oranları TÜİK kesit tablosuyla iki ondalıkta aynı (indirilen oran tablosu yalnız Kasım 2026 kesitini verdiği için geçmiş aylar resmî oranla sınanmadı; endeksler resmî tablodan birebir alınmıştır). Çeyreklik yıllık büyüme GSYH harcama bileşenleriyle sınandı.
- Bağlama, TÜİK'in orantılı iki serisiyle ve elle kurulmuş örneklerle sınandı; gerçek bir kırılmalı seri çiftiyle sınanmadı.
- Çok büyük sayılarda (15 haneyi aşan) kayan nokta hassasiyeti sınırına yaklaşılır; bu tür serileri milyar ya da trilyon TL ölçeğinde girin.

Yeniden çalıştırmak için:
```
npm test
node dogrulama/r_kontrol/js_uret.mjs . dogrulama/r_kontrol/js_sonuc.json   # ardından dogrulama/r_kontrol içinde: Rscript r_kontrol.R
node dogrulama/js_ciktisi.mjs && py -3 dogrulama/pandas_karsilastir.py
node dogrulama/resmi_karsilastir.mjs
node dogrulama/resmi_karsilastir_eski.mjs
```

## Enflasyon görünümü

F1 ve F2, genel TÜFE ve 13 ana harcama grubunun 2025=100 endekslerine ayrı ayrı uygulanır. Yalnızca 14 oranın da mevcut olduğu aylar gösterilir. Sıralama, genel oranı aşan grup sayısı ve yüzde puan farkları yuvarlamadan önce hesaplanır. Bu nedenle ekranda görülen iki oranın farkı ile gösterilen fark arasında 0,01 puan oynama olabilir. Çubukların orta çizgisi sıfır farktır. Her görünüm kendi en büyük mutlak farkına göre ölçeklenir.

Medyan, sıralı 13 grup oranının yedincisidir. Gruplar eşit sayılır. Grup oranından genel oran çıkarılarak bulunan fark, grubun enflasyona katkısını ölçmez. Grup oranları için bağımsız resmî karşılaştırma Kasım 2026 ile sınırlıdır.

## Analiz hesapları

- **F10 · Baz etkisi.** Yıllık TÜFE oranı Y(t) = 100 × (I(t)/I(t−12) − 1). Önce baz ayı ilerletilerek A = 100 × (I(t−1)/I(t−12) − 1) bulunur. Baz etkisi A − Y(t−1), cari ay etkisi Y(t) − A olur. İki terimin toplamı yıllık orandaki puan farkına eşittir. Bu, Seri Atölyesi’nin mekanik ayrıştırma tercihidir. Baz ayındaki olağan hareketi tahmin etmez. Farklı baz etkisi tanımları için [ECB açıklaması](https://www.ecb.europa.eu/pub/pdf/other/mb200812_focus06.en.pdf).
- **F11 · Senaryo.** I(t) = I(t−1) × (1 + m(t)/100). Son gerçekleşen endeksten başlanır. 12 varsayımsal endeksin her biri için F2 hesaplanır. Yıl sonu ilk aralık ayıdır. 12 aylık ufuk son gerçekleşmenin bir yıl sonrasıdır. Son 12 ayın gözlenen değişimleriyle geriye dönük yeniden üretim testi yapılır.
- **F12 · Reel faiz.** Yüzde cinsinden r = (i − π)/(1 + π/100). [Fisher eşitliği](https://www.montana.edu/gilpin/313/coursepacket.pdf#page=51) aynı 12 aylık dönem için kullanılır. Girdi olarak verilen enflasyon beklentisinde sonuç koşulludur. Faiz ve aylık oran alanları −100’den büyük ve 10.000’e kadar yüzde değerlerini kabul eder.
- **F13 · Yayılım.** Bir önceki aya göre artan grup sayısı / 13 × 100. Sıfır değişim sabit grubundadır. Bir grupta bile oran eksikse ay gösterilmez. Bu özel gösterge ürün düzeyinde yayılım veya resmî TÜİK yayılım göstergesi değildir.
- **F14 · Reel ücret.** Eşdeğer ücret E = W₀ × I₁/I₀. Reel ücret değişimi 100 × (W₁/E − 1). Net veya brüt tanımı iki dönemde aynı olmalıdır.
- **Kalite taraması.** Her gözlemde son 24 dönem içindeki geçerli ardışık düzey farklarından en az 8 tanesi varsa doğrusal enterpolasyonla Q1 ve Q3 hesaplanır. Q1 − 1,5 × (Q3−Q1) altındaki ve Q3 + 1,5 × (Q3−Q1) üstündeki farklar işaretlenir. Eksik dönemler atlanarak fark alınmaz. Tarama mevsimsel düzeltme yapmaz ve kaydı değiştirmez.

## Seri istatistikleri

Seçilen seri doğrudan veya F1/F2 ile dönüştürülerek kullanılır. Değişimler tam seri üzerinden hesaplanıp tarih aralığı uygulanır. Eksik gözlem sıfıra çevrilmez.

- **F15 · Pearson korelasyonu.** Ortalamadan sapmaların çarpım toplamı, iki kareler toplamının kareköklerinin çarpımına bölünür. Matris varsayılan olarak her çiftin dolu dönemlerini kullanır. Ortak dönem seçeneği seçili tüm serilerin kesişimini alır. Her hücrede n belirtilir. Araç n < 3 veya sıfır varyans durumunda katsayı göstermez.
- **Gecikmeler.** X(t) ile Y(t+k) seçilen aralık içinde eşlenir. k pozitifken X önce gelir. Aylıkta ±12, çeyreklikte ±4 adım taranır. Her gecikme için yalnızca bu çiftin yeniden eşleşen gözlemleri kullanılır. Eğilim, mevsimsellik ve seri bağımlılığı korelasyonu etkileyebilir. Anlamlılık veya nedensellik sonucu çıkarılmaz.
- **F16 · Hareketli standart sapma.** Seçilen aralık içinde son k ardışık değerin ortalamasından sapmalarının kareleri toplamı k−1’e bölünür ve karekökü alınır. Bantlar hareketli ortalama ± bir örneklem standart sapmasıdır. Eksik pencerelerde sonuç boş kalır.
- **F17 · Bileşik yıllık büyüme.** 100 × [(son / ilk)^(m/n) − 1]. m aylıkta 12, çeyreklikte 4, n iki uç arasındaki takvim adımı sayısıdır. İki özgün değer de pozitif olmalıdır. Bir yıldan kısa aralıklar da yıllıklandırılır.
- **F18 · Mevsim profili.** Aynı takvim ayına veya çeyreğine ait dolu gözlemler için adet, aritmetik ortalama, medyan, en düşük ve en yüksek değer hesaplanır. Bu işlem seriyi mevsim etkisinden arındırmaz.

## İki dönem ve makro görünüm

İki dönem karşılaştırmasında yalnız seçilen tarihler kullanılır. Düzey farkı son − ilk, oransal değişim 100 × (son − ilk) / ilk biçiminde hesaplanır. İkinci hesap ilk değer pozitif olduğunda gösterilir. F1 ve F2 oranları karşılaştırıldığında fark yüzde puandır. Eksik uçlar en yakın dönemle doldurulmaz.

Makro panelin TÜFE, B, C ve Yİ-ÜFE satırları F1 ve F2 hesaplarıdır. GSYH bölümünde TÜİK’in zincirlenmiş hacim tablosundaki yayımlanmış yıllık oranlar kullanılır. Kaynak dosya dogrulama/resmi/tuik_gsyh_harcama_zincirlenmis.csv. Fark, son iki çeyreğin yıllık büyüme oranları arasındaki yüzde puan farkıdır. Zincirlenmiş hacimlerde bileşenler toplanmaz.

## Karşılaştırma ve ekonometri · 20.12.2026

- Aylık ve çeyreklik frekanslar ayrıdır. Çeyreklik fiyat serileri tam üç ayın aritmetik ortalamasından üretilir. Yıllık oran bu ortalamanın önceki yılın aynı çeyreğine göre değişimidir. Yıllık GSYH büyümeleri doğrudan TÜİK tablosundan gelir. Grupların ve endekslerin dönüşümleri F1, F2 ve F6'yı kullanır.
- Tüm serilerin ilk ve son geçerli dönemlerinin kesişimi seçime açılır. Boş dönemler sıfır olmaz. Özetin farkı son seçili dönem eksi ilk seçili dönemdir. Oranlarda birim yüzde puandır. Eksik uç değer varsa fark yoktur. Başlangıç 100 seçeneği pozitif bir ortak baz gerektirir. Girdi tablosundaki serinin zaten yüzde olup olmadığını ve ham düzeylerin birim uyumunu kullanıcı belirtir.
- Fark alındığında her değişken için ΔXₜ = Xₜ − Xₜ₋₁ kullanılır. Aralığın dışındaki veriler bu işlem için kullanılmaz. Gecikme j, Xₜ₋ⱼ ile Yₜ'yi eşleştirir. Pearson matrisinde satır X, sütun Y olur. Çift ve ortak örneklem ayrıdır. Ortak seçimde her iki tarihte de tüm sütunlar dolu olmalıdır. [NIST korelasyon tanımı](https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/correlat.htm)
- [EKK](https://www.itl.nist.gov/div898/handbook/pmd/section4/pmd431.htm) sabit terim ve bir ila üç açıklayıcıyla kare artık toplamını en aza indirir. Tam gözlemler alınır. Ölçeklenmiş, merkezlenmiş tasarımda iki geçişli QR ayrıştırması kullanılır. Doğrusal bağımlılık, sabit bağımlı değişken veya pozitif artık serbestlik derecesi olmayan tasarım reddedilir. n gözlem ve sabit dahil k katsayı için s² = SSE/(n−k), R² = 1−SSE/SST ve düzeltilmiş R² = 1−(1−R²)(n−1)/(n−k). Tam uyumda standart hata, p ve aralık verilmez.
- [Kovaryans seçenekleri](https://www.statsmodels.org/stable/generated/statsmodels.regression.linear_model.OLSResults.get_robustcov_results.html) için A = (X′X)⁻¹X′. Klasik kovaryans s²AA′. HC1 her katsayı için uₜ artıklarını kullanarak n/(n−k) × Σ(Aᵢₜuₜ)² hesaplar. Newey–West ayrıca j = 1…L için 2(1−j/(L+1)) ağırlıklı çapraz çarpımları aynı düzeltmeden önce ekler. Pozitif gecikme kesintisiz gözlem gerektirir. Bütün yöntemlerde iki yönlü p, %95 güven aralığı ve kritik değer için n−k serbestlik dereceli Student t dağılımı kullanılır. Sağlam standart hatalarda bu bir yaklaşımdır. [Durbin–Watson](https://www.statsmodels.org/stable/generated/statsmodels.stats.stattools.durbin_watson.html) = Σ(Δuₜ)²/Σuₜ². Arada boşluk varsa gösterilmez. Küçük değer yorumu tanısal bir uyarıdır, kritik değer testi değildir.
- [ADF](https://www.statsmodels.org/stable/generated/statsmodels.tsa.stattools.adfuller.html) için Δyₜ sabit, isteğe bağlı doğrusal trend, yₜ₋₁ ve p gecikmeli fark üzerine tahmin edilir. Test istatistiği gecikmeli düzeyin t istatistiğidir. H₀ birim kök. %1, %5, %10 kritik değerleri [MacKinnon (2010), N=1](https://www.econ.queensu.ca/research/working-papers/1227) için β₀+β₁/n+β₂/n²+β₃/n³ ile hesaplanır. Katsayılar [statsmodels tablosundan](https://github.com/statsmodels/statsmodels/blob/main/statsmodels/tsa/adfvalues.py) alındı. AIC ve BIC adaylarının ortak örnekleminde sırasıyla n log(SSE/n)+2k ve n log(SSE/n)+k log(n) en aza indirilir. Seçilen p ile mevcut tüm gözlemlerden tahmin yenilenir. Uygulama varsayılanı 0–12 gecikmedir. Yeterli serbestlik ve en az 20 etkin gözlem kalacak şekilde sınır daraltılır. Bu sınır bir uygulama tercihidir.
- [KPSS](https://www.statsmodels.org/stable/generated/statsmodels.tsa.stattools.kpss.html) için H₀ sabit veya doğrusal trend etrafında durağanlıktır. Artıkların kısmi toplamlarının kareleri toplamı n² ve Bartlett uzun dönem varyansı çarpımına bölünür. Kısa bant kuralı floor(4×(n/100)^0.25). Kwiatkowski vd. (1992) Tablo 1 değerleri kullanılır. ADF'de sol, KPSS'de sağ kuyruk %5 eşiğinde değerlendirilir. Bir hipotezin reddedilememesi onu kanıtlamaz. ADF ve KPSS'de yaklaşık p üretilmez. Kırılma ve mevsimsel birim kök testi yapılmaz.
- Bağımsız yeniden hesap için `py -3 dogrulama/ekonometri_kontrol.py` komutu NumPy ve SciPy kullanır. Sabit tohumlu örneklerde 45 EKK, 90 ADF ve 60 KPSS denemesiyle 510 karşılaştırma yapıldı. Testler hesapların sayısal tutarlılığını ölçer. Modelin ekonomik geçerliliğine veya nedenselliğe karar vermez.
