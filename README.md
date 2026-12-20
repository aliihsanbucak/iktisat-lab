# İktisat Lab

**Hemen aç:** [aliihsanbucak.github.io/iktisat-lab](https://aliihsanbucak.github.io/iktisat-lab/) · [English](https://aliihsanbucak.github.io/iktisat-lab/en.html)
**İnternetsiz kullanmak için:** [Releases](https://github.com/aliihsanbucak/iktisat-lab/releases/latest) sayfasından `Iktisat-Lab.html` dosyasını indirip çift tıklayın. Kurulum yok.

Ekonomik zaman serileri için tarayıcıda çalışan dönüşüm ve grafik aracı. EVDS ya da TÜİK tablosunu yapıştırırsınız; araç yıllık, aylık ve 12 aylık ortalama değişimi hesaplar, reel değere çevirir, baz yılını değiştirir, eski ve yeni bazlı serileri bağlar ve yayına hazır grafik üretir. Veri bilgisayardan çıkmaz.

Aylık ve çeyreklik seriler desteklenir. Çeyreklikte yıllık değişim 4 dönem önceye göredir. Son 4 çeyreğin ortalaması önceki 4 çeyrekle karşılaştırılır. Baz yılı 4 çeyreğin ortalamasıdır. Reel değerde aylık fiyat endeksi üç tam ayın ortalamasıyla çeyreğe çevrilir.

**Kullanmak için:** `dist/index.html` dosyasını çift tıklayın. İnternet gerekmez. İngilizce sürüm `dist/en.html`; sağ üstteki **EN / TR** düğmesi iki sürüm arasında geçirir.

> Chrome İngilizce sayfayı otomatik çevirmeyi önerebilir. Bu çeviri aracın metinlerini bozar; İngilizce sürümü çevirmeden kullanın.

## Genel bakış

İktisat Lab açılışında yıllık TÜFE, Yİ-ÜFE, TÜFE C ve reel GSYH büyümesini karşılaştırın. Bir kartı seçerek geçmiş değerleri inceleyin. Kartlardaki puan farkı yıllık oranın önceki aya veya çeyreğe göre değişimidir. Kartlar TÜİK'in yazımını izler: fiyat oranları iki, GSYH büyümesi tek ondalıkla gösterilir (2026 Ç3: %3,0). Tam değer kartın ipucundadır. Gösterilecek dört göstergeyi **Alanım → Göstergelerim** bölümünden seçebilirsiniz. Küçük grafikler kendi ölçeklerini kullanır. Tarayıcıda kayıtlı bir çalışma varsa doğrudan Seri Atölyesi açılır. **0** tuşu veya logo ile Genel bakış’a dönün.

## Enflasyon görünümü

Enflasyon sekmesinde ayı ve aylık ya da yıllık değişimi seçin. 13 harcama grubunun genel TÜFE ile farkını ve grup medyanını görebilir, tabloyu kaynak satırıyla Excel’e kopyalayabilirsiniz. Bir gruba tıklayınca seçilen ayda biten en fazla 24 aylık karşılaştırma açılır. Önceki çalışma varsa değiştirmeden önce onay istenir. Kendi veriniz için Seri Atölyesi’ni açın. Telefonda veri araçları üstteki düğmeyle açılır.

Mini grafikler seçili ayda biten 12 aylık pencereyi, her seri için ayrı ölçekte gösterir. Kartların altındaki fark bir önceki aya göredir. Yıllık görünümde iki ardışık yıllık oran karşılaştırılır. Sayım kartında fark grup adedidir.

Yazı ve seçim alanları dışındayken **T** temayı, **F** tam ekranı değiştirir. **1** enflasyon görünümünü, **2** grafik atölyesini açar. Tema tercihi tarayıcıda saklanır. Sunum (16:9), rapor (4:3) ve kare (1:1) şablonları hem PNG hem SVG çıktısına uygulanır. Baskı için grafik zemini her temada beyazdır.

## Excel, makro görünüm ve raporlar

- **Dosya seç → .xlsx → Sayfayı oku** ile çalışma sayfasını ve ilk satırı seçin. İlk sütunda dönem, ardından sayısal seriler olmalıdır. Formüllerin dosyaya kaydedilmiş sonuçları okunur. Yeniden hesaplama yapılmaz. Gerçek yüzde hücreleri 100 ile çarpılır. Sayı olarak saklanan hücreler noktalı ondalıkla aktarılır. Virgüllü sayısal metinler Türkçe biçimde yorumlanır. Ön izlemeyi kontrol edin.
- Standart şifresiz .xlsx için tarayıcıda DecompressionStream desteği gerekir. Dosya ve tek XML bileşeni sınırı 24 MiB, okunan tablo en çok 512 sütun ve 500.000 hücredir. Karmaşık rapor sayfalarını, .xls ve .xlsm dosyalarını önce dönem tablosuna dönüştürün.
- **Analiz → Makro görünüm** son gömülü aylık fiyat verilerini ve çeyreklik reel büyümeyi ayrı sunar. Otomatik veri güncellemesi yoktur.
- **Analiz → İstatistik → İki dönem** ile iki tarihteki değerleri, farkları ve düzeylerde pozitif ilk değer üzerinden oransal değişimi görebilirsiniz. Ham yüzdelerde farkı puan olarak okuyun.
- **PDF / Sunum** açık ekranı A4 ya da 16:9 baskı düzenine dönüştürür. Tarayıcının yazdırma penceresinde PDF olarak kaydet seçeneğini kullanın. Uzun tablolar birden fazla sayfaya yayılabilir. Sunum çıktısı yatay PDF’dir.

## İstatistik

**Analiz → İstatistik** ekranında gömülü TÜFE, B, C ve Yİ-ÜFE aylık değişimleriyle başlayabilirsiniz. Kendi aylık veya çeyreklik tablonuz için veri panelinde **Oku → Tabloyu istatistikte incele** yolunu izleyin. Kendi veriniz başlangıçta olduğu gibi kullanılır. Başlangıç, bitiş ve değişim türünü kontrol edin.

- Korelasyon matrisinde 2–4 seri seçin. Gözlem seçimi her çift için ayrı veya tüm seçili seriler için ortak olabilir. Hücreyi seçmek, satırdaki X ve sütundaki Y için gecikmeleri açar.
- Standart sapma bölümünde pencereyi seçin. İkinci grafik seçeneği seriyi, hareketli ortalamayı ve sapma bantlarını birlikte gösterir.
- Büyüme iki uç değeri, mevsim profili her ay veya çeyreğin yıllar içindeki dağılımını kullanır.
- CSV, yöntem ve dönem bilgisini içerir. Okunan tablonun özgün kaynağını yayımlamadan önce ayrıca belirtin.

## Analiz ve çalışma araçları

Üst menüde **Analiz** veya 3 tuşu ile baz etkisi, enflasyon senaryoları, reel faiz, yayılım ve reel ücret hesaplarına ulaşılır. Her görünümün tablosu CSV olarak indirilebilir. Analizler gömülü TÜFE ve kullanıcının girdileriyle çalışır. Sol paneldeki veri içe aktarma işlemleri Seri Atölyesi içindir.

- Senaryolar 12 ayı kapsar. Sabit aylık oran, aya özel oranla değiştirilebilir. Boş bir senaryo çizilmez. Kısmi senaryonun eksik ayları doldurulmalıdır.
- Senaryo ve faiz girdileri son veri ayıyla birlikte tarayıcıda saklanır. Reel ücret alanları uygulama tarafından kaydedilmez. Baştan başla ile senaryo ve faiz kayıtları temizlenir.
- Veri okunduktan sonra yan paneldeki Veri kalite kontrolü eksikleri ve olağandışı dönem farklarını gösterir.
- Grafik düzenlerim, başlıkları ve görünüm ayarlarını adlandırarak saklar. Uygulama aynı sıklıktaki mevcut grafiğin son dönemine göre yapılır. Veri, hesaplama adımları ve kaynak şablona girmez. Saklanan başlıklar kişisel bilgi içerebilir. Ortak cihazda düzenleri ayrıca silin.

## Karşılaştırma ve ekonometri

- **Karşılaştır** (4 tuşu) gömülü resmî serileri ve okunan tabloyu aynı sıklıkta yan yana koyar. Ölçü olarak yıllık %, aylık (çeyreklikte çeyreklik) %, başlangıç 100 ya da okunan tablo için kendi birimi seçilir.
- **Ekonometri** (5 tuşu) sabit terimli EKK regresyonu (1–3 açıklayıcı, isteğe bağlı gecikme ve fark), klasik, HC1 ve Newey–West standart hataları, Durbin–Watson, ADF ve KPSS durağanlık testlerini verir. Sonuçlar R ile karşılaştırıldı (bkz. Doğruluk). Testler istatistiksel tutarlılığı ölçer; nedensellik ya da modelin ekonomik geçerliliği hakkında karar vermez.

## Çalışma alanım ve sözlük

- **Alanım** düğmesi çalışmaları adla kaydeder, açar, düzenler ve siler. En fazla 6 çalışma favori olarak Genel bakış'ta görünür. Göstergelerim bölümü açılış kartlarını belirler. Kayıtlar yalnız bu tarayıcıda tutulur; **Yedek** ile JSON dosyasına alınıp başka bir bilgisayarda birleştirilebilir.
- **Ekonomi sözlüğü** (kitap simgesi ya da 6 tuşu) araçta geçen 32 terimi tanım, formül ve okuma ipucuyla verir. Formüller bu belgedeki ve YONTEM.md'deki tanımlarla aynıdır.

## Ne yapar
- **Girdi:** Excel, EVDS ya da TÜİK tablosundan yapıştırma ya da CSV dosyası. Aylık dönemler `2024-01`, `1.2024`, `Oca 2024` gibi yazılabilir. Çeyrekler `2024Q1`, `2024-Q1`, `2024 Q1`, `Q1 2024`, `2024/1Ç`, `2024 1. Çeyrek`, `I. Çeyrek 2024`, `2024-I` ve `Ç1 2024` biçimlerinde tanınır. Sıklık dönem sütunundan anlaşılır. Bir tabloda farklı sıklıklar karışamaz. Türkçe ve İngilizce sayılar okunur, ondalık ayırıcı her sütun için ayrı tahmin edilir. Okunan sayılar ön izlemede gösterilir.
- **Dönüşümler:** aylık, yıllık, önceki yılın Aralık ayına göre, 12 aylık ortalamalara göre ve birikimli % değişim; reel değer (yerleşik TÜFE ya da başka bir fiyat endeksiyle); baz değiştirme; hareketli ortalama; iki seriyi bağlama. Bir sonuç, yeni bir işlemin girdisi yapılabilir.
- **Grafik:** en fazla 4 seri, tek eksen. Farklı birimde veya sıklıktaki seriler aynı grafiğe girmez. Türkçe sayı biçimi, kaynak satırı ve fareyle değer okuma vardır.
- **Çıktı:** PNG (1920×1080), SVG, Türkçe Excel için CSV (`;` ve virgüllü ondalık), panoya tablo.
- **Örnekler ve rehber:** "Nasıl yapılır? Örnekler" bölümünde altı hazır örnek var: manşet enflasyon, yılbaşından beri enflasyon, 1.000 TL'nin alım gücü, 2020=100 bazı, iki ölçüyü karşılaştırma ve TÜFE, B, C yıllık enflasyon karşılaştırması. Her örnek ayarları kendisi yapar ve hangi adımı attığını yazar. Altında veriyi getirme, işlem seçme, rapora taşıma ve sık sorunlar için adım adım bir rehber var. Grafiğin altındaki okuma notu son değeri ve rapor için taslak bir cümle verir.
- **Gömülü resmî seriler:** Kasım 2026 TÜİK bültenlerinden genel TÜFE, B ve C (2025=100), Yİ-ÜFE (2003=100), 13 ana harcama grubu (COICOP 2018, 2025=100) ve genel TÜFE, B, C için yayımlanan mevsimsellikten arındırılmış aylık yüzdeler. "Resmî seri" kutusundan tek seri veya paket yüklenir. Arındırılmış oranlar doğrudan gösterilir ve TÜİK her ay geçmiş değerleri revize eder.

## Doğruluk
Ayrıntı `YONTEM.md` dosyasında. Özet:
- Otomatik testler aylık ve çeyreklik hesapları, resmî CSV'lerin birebir gömülmesini, paket yüklemeyi ve altı örneği kapsar. B, C ve Yİ-ÜFE için Kasım 2026 oranları da TÜİK yayımıyla karşılaştırılır.
- pandas ile bağımsız karşılaştırma: 90.480 değer, uyuşmayan 0.
- TÜİK'in iki resmî tablosuyla karşılaştırma: 1.964 oranın 1.963'ü birebir aynı; tek fark açıklandı.
- Baz değiştirme ve bağlama, TÜİK'in 2025=100 geçişinde kullandığı yöntemle aynı sonucu veriyor.
- Çeyreklik yıllık büyüme TÜİK GSYH harcama bileşenleriyle (98 oran) birebir sınandı; önceki çeyreğe göre oranlar resmî veriyle sınanmadı. Arayüz akış testleri taklit DOM ile çalışır, tarayıcıda görsel doğrulama yerine geçmez.
- Ekonometri R 4.6.1 ile karşılaştırıldı (`lm`, `sandwich`, `lmtest`): 43 regresyon, 180 ADF ve 108 KPSS vakasında katsayı, standart hata, p, güven aralığı, R², Durbin–Watson ve test istatistikleri aynı; en büyük göreli fark 5·10⁻¹³. Betikler `dogrulama/r_kontrol/`.
- Ekonomik takvimdeki 2027 TCMB tarihleri, 2027 Para Politikası metninin Ek 2 tablosuyla tek tek karşılaştırıldı (22/22).
- 155 otomatik test. Hesapların tam doğrulama durumu: YONTEM.md → Doğrulama durumu özeti.

## Geliştirme
```
npm test          # testler (resmî karşılaştırma dahil)
node build.mjs    # src/ → dist/index.html ve dist/en.html (tek dosya); resmî serileri CSV'lerden üretir
```
Kaynak dosyalar `src/` klasöründe: `cekirdek.js` hesap, `ekonometri.js` regresyon ve testler, `grafik.js` SVG grafik, `arayuz.js` arayüz, `alan.js`/`depo.js` çalışma alanı, `sozluk.js` sözlük, `index.html` ve `stil.css` sayfa. `src/veri.js` otomatik üretilir, elle değiştirilmez.

İngilizce sürüm: JavaScript metinleri `dil.js` içindeki `t(türkçe, ingilizce)` ile, sayfadaki sabit metinler `src/en.json` ile çevrilir. Eksik çeviri derlemeyi durdurur. Seri adları ve kaynak satırları TÜİK'in kendi İngilizce tablo başlıklarından alınır.

Yazı tipleri: Libre Franklin ve Source Serif 4 (SIL Open Font License), dosyanın içine gömülü.

Bu araç yapay zekâ araçlarıyla (Claude Code ve Codex) geliştirildi. Sayfadaki sabit metinlerin İngilizce çevirisinin ilk taslağını Gemini yaptı. Hesapların doğruluğu otomatik testlerle, TÜİK verisiyle ve R ile karşılaştırılarak sınandı.

## Yerel veri güncelleme

Genel bakış ekranındaki **Veri takvimi ve kaynaklar**, uygulamaya gömülen son bültenleri gösterir. İnternet üzerinden yeni veri aramaz. Bülten bağlantıları yalnız tıklanınca açılır.

1. Proje klasöründe `npm run izle` ile izlemeyi başlatın. İzleme terminal açık kaldığı sürece çalışır. Ctrl+C ile durdurun. Tek seferlik kontrol için `npm run guncelle` kullanın. Node.js ve Python 3 gerekir.
2. Resmî dosyaları edinip doğrulama betiklerinden geçirdikten sonra `dogrulama/resmi/` içindeki CSV dosyalarını yenileyin. Kaynak URL ve yayım tarihini KAYNAK.md dosyasına aynı satırda kaydedin. Son olarak bultenler.json içindeki dönem, sayı, yayım ve erişim bilgilerini değiştirin. Fiyat serileri aynı ayda bitmelidir. GSYH bağımsız güncellenebilir.
3. İzleyici geçici bir kopyada derleme ve testleri çalıştırır. Başarılı olursa yerleşik veri, HTML dosyaları ve deneme arşivleri yenilenir. Açık sayfayı yenileyin. Kayıtlı kişisel tablolarınız otomatik değiştirilmez.
4. Doğrulama başarısızsa son çalışan uygulama korunur. Girdi dosyaları geri alınmaz. Hata iletisini inceleyip kaynağı düzeltin. Resmî geçmiş revizyonları eski dönemlere ait testlerin yeniden kontrol edilmesini gerektirebilir.

## Ekonomik takvim

Genel bakış altında Ekonomik takvim ve kaynaklar bölümünü açın. Kurum, ay ve zaman filtreleri birlikte çalışır. Yüklü bültenler seçeneği veri dönemi ve erişim tarihini gösterir. Gün sınırı Türkiye saatine göredir.

dogrulama/resmi/takvim.json dosyasındaki TÜİK tarihleri ilgili bülten numarasına bağlıdır. Yeni bülten geldiğinde yeni numara için yalnız doğrulanmış sonraki tarihi ekleyin. TCMB kayıtları tarih ve tür kodundan oluşur. 0 karar, 1 özet, 2 Enflasyon Raporu, 3 Finansal İstikrar Raporu anlamına gelir. Takvim değişiklikleri internetten otomatik alınmaz.

## Yasal not ve lisanslar

- **Bağımsızlık:** İktisat Lab bağımsız bir araçtır; TÜİK ve TCMB ile bağlantılı değildir, bu kurumların logosunu kullanmaz.
- **Veri:** Gömülü seriler TÜİK yayımlarından alınmıştır. TÜİK [Yasal Uyarı](https://www.tuik.gov.tr/Kurumsal/Yasal_Uyari) sayfasına göre veriler kaynak gösterilerek izin gerekmeden yeniden kullanılabilir. Araç her seride bülten adını, sayısını ve tarihini gösterir. Ham TÜİK belgeleri (PDF, Excel) bu depoda dağıtılmaz; indirme bağlantıları `dogrulama/resmi/KAYNAK.md` içindedir. Depoda yalnız betiklerle üretilen CSV'ler bulunur. Takvimdeki TCMB tarihleri 2027 Para Politikası metninden alınmıştır.
- **Sorumluluk:** Yatırım tavsiyesi değildir ve resmî istatistik yerine geçmez. Hesaplar doğrulanmıştır (bkz. Doğruluk ve YONTEM.md), ancak resmî rakam için kaynak bülteni esas alın. Yazılım olduğu gibi, hiçbir garanti verilmeden sunulur.
- **Kişisel veri:** Araç veri toplamaz, sunucuya bağlanmaz, hiçbir yere göndermez. Çalışmalar ve ayarlar yalnız kullanıcının kendi tarayıcısında (localStorage) tutulur; Baştan başla ve Alanım → Kayıtlı çalışmalarımı sil ile silinir.
- **Kod lisansı:** MIT, bkz. `LICENSE`.
- **Yazı tipleri:** Libre Franklin ve Source Serif 4, SIL Open Font License 1.1 ile dağıtılır; lisans metinleri `src/fonts/` içindedir.
