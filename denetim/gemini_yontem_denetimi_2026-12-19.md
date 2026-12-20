Aşağıdaki denetim, yalnızca verilen `YONTEM.md` ve `src/cekirdek.js` metinlerine dayanmaktadır. Kod veya test dosyaları (`test/resmi.test.js`, `dogrulama/*`, arayüz kodu) bu brief'te yer almadığından, onlara bağlı noktalarda belirsizlik açıkça belirtilmiştir.

Temel TÜİK oran formülleri (F1–F4) ve 24 aylık veri gereksinimi **doğrudur**; ancak özellikle zincirleme bağlama (F9), veri ayrıştırma, uç durum kontrolleri ve doğrulama iddialarında ciddi yöntem ve sunum açıkları vardır.

---

## Yöntem bulguları

### Kritik

#### 1. F9 (`zincirle`): Geçiş noktası ile referans döneminin ayrışması ve "oranlar korunur" iddiasının çökmesi
- **İlgili yer:** `src/cekirdek.js` (`zincirle`, F9 yorum bloğu); `YONTEM.md` (Formüller tablosu F9).
- **Sorun:** `zincirle` fonksiyonu `k = yeni(R) / eski(R)` katsayısını hesaplıyor; ardından `gecerli(y) ? y : e * k` kuralıyla yeni serinin bulunduğu **ilk** aydan ($T_1$) itibaren doğrudan yeni seriye geçiyor. Ancak `R` referans dönemi $T_1$'den farklı bir ay (ör. son ortak ay) ya da bir **yıl ortalaması** seçildiğinde, geçiş ayının aylık değişimi şöyle olur:
  $$\frac{Z_{T_1}}{Z_{T_1-1}} = \frac{Y_{T_1}}{E_{T_1-1} \cdot k} = \frac{E_{T_1}}{E_{T_1-1}} \times \frac{Y_{T_1} / Y(R)}{E_{T_1} / E(R)}$$
  İki seri ortak dönemde birebir orantılı değilse (sepet, ağırlık, metodoloji farkı varsa — ki seri bağlama pratikte tam da bunun için yapılır) ikinci çarpan $1$'den sapar ve **$T_1$ geçiş ayında tamamen yapay bir sıçrama (step problem)** oluşur. Ayrıca $T_1$'i aşan yıllık (F2), Aralık'a göre (F3) ve 12 aylık ortalama (F4) oranlar ne eski ne yeni serinin oranı değildir; iki serinin karma oranıdır. Dolayısıyla koddaki *"Böylece eski dönemin oranları da yeni dönemin oranları da korunur"* ifadesi **yalnızca geçiş sınırının tamamen solunda veya tamamen sağında kalan oranlar** için doğrudur; geçiş sınırını kesen oranlar için yanlıştır.
- **Neden önemli:** Ekonomist yıl ortalamasıyla ya da son ortak ayla iki farklı baz/sepetli seriyi bağladığında, geçiş ayında gerçekte olmayan sahte bir enflasyon/büyüme sıçraması üretir. Bu hata, TÜİK'in 2003=100 ve 2025=100 genel TÜFE'sinde gizli kalmıştır çünkü iki seri 2025 boyunca zaten birebir doğrusal ölçeklidir.
- **Öneri:**
  1. Tek ay bağlamada geçiş noktası (splice point) ile referans ayı varsayılan olarak eşleştirilmeli veya kullanıcıya ayrıca seçtirilmelidir ($t < R$ eski$\times k$, $t \ge R$ yeni).
  2. Yıl ortalamasıyla bağlamada geçiş ayındaki olası aylık kırılma (step) büyüklüğü hesaplanıp kullanıcıya açık bir uyarı olarak gösterilmeli; koddaki ve belgedeki "oranlar korunur" iddiası geçiş sınırını aşan oranları dışlayacak şekilde daraltılmalıdır.

#### 2. F9 (`zincirle`): Yeni serideki boşluklara veya yeni seri bitim sonrasına eski serinin sessizce yamalanması
- **İlgili yer:** `src/cekirdek.js` (`zincirle`, `deger = gecerli(y) ? y : gecerli(e) ? e * k : null`).
- **Sorun:** Koşul dönemin yeni seriden önce mi sonra mı olduğuna bakmıyor. Yeni serinin ortasında bir ay eksik (`null`) ise ve eski seride o ay doluysa, araya sessizce `eski * k` yamalanıyor; yeni seri eski seriden önce bitiyorsa bitim sonrasında da eski seri tekrar devreye giriyor.
- **Neden önemli:** İki seri birebir orantılı değilse tek bir eksik ayın giriş ve çıkışında iki yapay kırılma yaratır ve "yeni serinin olduğu dönemde yeni değer" kuralını bozar.
- **Öneri:** Kesim/geçiş dönemi açıkça belirlenmeli (`donem < gecisDonemi ? e * k : y`), geçiş döneminden sonraki eksik yeni değerler `null` bırakılmalı (veya bu davranış kullanıcı uyarısıyla ayrılmalıdır).

#### 3. Veri okuma (`tabloOku`, `ondalikTahmin`, `donemCoz`): Sessiz veri bozulmasına yol açan ayrıştırma hataları
- **İlgili yer:** `src/cekirdek.js` (`tabloOku`, `ondalikTahmin`, `donemCoz`).
- **Sorun:** Üç ayrı yerde uyarı üretmeden ya da yanıltıcı biçimde veriyi bozan davranış var:
  1. **Tek virgüllü İngilizce binlikler (`ondalikTahmin`):** Nokta için bütün değerler `^\d{1,3}(\.\d{3})+$` desenindeyse belirsizlik uyarısı verilirken, virgül için yalnızca *birden fazla* virgül (`1,234,567`) kontrol ediliyor. Değerleri `1,000`–`999,999` aralığında olan İngilizce binlikli bir sütun (ör. `250,000`, `115,432`) hiç uyarı vermeden (`belirsiz: false`) Türkçe ondalık sayılır ve **1.000 kat küçük (`250`)** okunur.
  2. **Tırnaklı CSV ayrıştırması (`tabloOku`):** `l.split(ayirici)` tırnak içindeki virgülleri görmezden gelmez. `"2024-01","123,45"` veya `"2024-01","1,234.56"` satırları virgülle bölününce sütunlar kayar ve sayılar sessizce parçalanır.
  3. **Tarih belirsizliği ve yüksek frekanslı verinin sessizce kırpılması (`donemCoz` + `tabloOku`):** `^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$` deseni her zaman `GG/AA/YYYY` varsayar; İngilizce Excel/FRED/IMF kaynaklı `05/12/2024` (12 Mayıs) sessizce **Aralık 2024** okunur. Ayrıca günlük/haftalık veri yapıştırılırsa tüm günler aynı `YYYY-MM`ye indirgenir ve `tabloOku` her ayın yalnız **ilk satırını** alıp geri kalanları "ikinci kez geçiyor" diye atar.
- **Neden önemli:** Bir ekonomist EVDS'den günlük döviz kuru ya da yabancı bir kaynaktan CSV yapıştırdığında, araç işlemi reddetmek yerine yanlış aya veya ayın ilk gününe ait değerlerle geçerli görünen seriler üretir.
- **Öneri:** Virgüllü tek-binlik desenini de `belirsiz: true` ile uyarın; RFC 4180 uyumlu tırnaklı CSV ayrıştırıcı kullanın; aynı ayın çok sayıda tekrarı tespit edildiğinde (günlük/haftalık veri sinyali) seriyi reddedip uyarın; `DD/MM/YYYY` varsayımını belgede ve arayüzde açıkça bildirin.

---

### Önemli

#### 4. `oran`, `bazDegistir`, `reelDeger` ve `zincirle` fonksiyonlarında sıfır/negatif değer kontrollerinin eksikliği
- **İlgili yer:** `src/cekirdek.js` (`oran`, `bazDegistir`, `reelDeger`, `zincirle`).
- **Sorun:**
  - `reelDeger`: `if (!gecerli(PB))` kontrolü var ama `PB === 0` (veya `PB < 0`, `p < 0`) kontrolü **yok**. `PB === 0` ise hata fırlatmak yerine bütün reel seriyi `0` olarak döndürür (`bazDegistir`'de `B === 0` kontrolü varken burada unutulmuş).
  - `zincirle`: `ke === 0` kontrolü var ama `ky === 0` kontrolü **yok**. `ky === 0` ise `k = 0` olur ve bütün eski seri `0`'a sıfırlanır.
  - `oran`: Yalnızca `payda === 0` engellenmiş. Negatif payda veya sıfırdan geçen değerlerde (cari denge, bütçe dengesi, net ihracat, reel faiz) `(pay / payda - 1) * 100` ters işaretli ve iktisaden anlamsız sonuç üretir (ör. `-100`'den `-50`'ye iyileşme `-%50` görünür).
- **Neden önemli:** Araç kendini genel bir zaman serisi aracı olarak sunuyor. Negatif veya sıfır değer içeren makro serilerde sessizce yanlış işaretli büyüme oranları veya sıfırlanmış seriler üretilir.
- **Öneri:** `reelDeger`'de `PB <= 0` ve `p <= 0`, `bazDegistir`'de `B <= 0`, `zincirle`'de `ke <= 0 || ky <= 0` için hata/uyarı mekanizması ekleyin; `oran` içinde `payda < 0` (veya işaret değişimi) durumlarında ya `null` döndürün ya da arayüzde/belgede açık uyarı verin.

#### 5. `yuvarla()` içindeki `toPrecision(15)` 14+ basamaklı (trilyon TL mertebesi) sayılarda değeri bozuyor
- **İlgili yer:** `src/cekirdek.js` (`yuvarla`).
- **Sorun:** `Number((Math.abs(x) * c).toPrecision(15))` işlemi `basamak = 2` iken `x` değerini `100` ile çarpıp 15 anlamlı basamağa kırpar. 14 tam sayı basamağına sahip bir sayıda (ör. `45_000_000_000_000.35`, yani 45 trilyon TL — Türkiye nominal GSYH / M3 para arzı mertebesi):
  `Math.abs(x) * 100 = 4500000000000035` (16 anlamlı basamak) → `.toPrecision(15)` sonucu `4500000000000040` → `/ 100` = **`45000000000000.40`**. Yani `.35` değeri `.40`'a bozulur.
- **Neden önemli:** Türkiye'nin güncel TL bazlı nominal makroekonomik büyüklükleri (GSYH, para arzı, toplam kredi/mevduat, bütçe) trilyon TL (13–14 tam sayı basamağı) düzeyindedir. Yuvarlama fonksiyonu tam da bu verilerde kuruş/ondalık basamaklarını hatalı yuvarlar.
- **Öneri:** `toPrecision(15)` yerine tam sayı kısmını ayırıp yalnızca kesir kısmını ölçekleyen bir yuvarlama (`Math.trunc` + kesir kısmı) veya üstel gösterim kaydırması (`Number(Math.round(Number(val + 'e' + basamak)) + 'e-' + basamak)` benzeri, sınır durumları test edilmiş bir yöntem) kullanın.

#### 6. F5 (`birikimliDegisim`): `baslangic` doğrulamasının eksikliği ve "1 ay kayma" kavramsal tuzağı
- **İlgili yer:** `src/cekirdek.js` (`birikimliDegisim`), `YONTEM.md` (Formüller tablosu F5).
- **Sorun:**
  1. `baslangic` parametresi `donemParcala` ile doğrulanmıyor; geçersiz biçim (`"2024-1"`) ya da seride bulunmayan bir dönem verildiğinde `bazDegistir`/`reelDeger`'in aksine hata fırlatmak yerine tüm seriyi sessizce `null` döndürüyor.
  2. `d < baslangic` dönemlerinin `null` bırakıldığı `YONTEM.md`'de yazmıyor.
  3. **İktisadi tuzak:** Bir ekonomist "2024 yılı birikimli enflasyonu" için `baslangic = "2024-01"` seçerse, Ocak 2024 `%0` olur ve yalnızca Şubat–Aralık (11 ay) birikimi hesaplanır; 12 aylık birikim için `2023-12` seçilmelidir.
- **Neden önemli:** "Ocak'tan Aralık'a" birikimli değişimde 1 ay eksik hesaplama, uygulamalı iktisatta çok yaygın bir hatadır; sessiz `null` dönüşü de `cekirdek.js` genelindeki hata fırlatma tutarlılığını bozar.
- **Öneri:** `baslangic` dönemini doğrulayın ve seride eksik/sıfırsa hata fırlatın; `YONTEM.md` ve arayüzde `I_0`'ın birikim döneminin **bir önceki** dönemi (dönem başı düzeyi) olduğunu somut örnekle belirtin.

#### 7. F7 (`reelDeger`): `P_B` baz seçiminin belgede tanımsız bırakılması ve stok/akım zamanlama farkı
- **İlgili yer:** `YONTEM.md` (Formüller tablosu F7), `src/cekirdek.js` (`reelDeger`).
- **Sorun:** Formül ($R_t = N_t \times P_B / P_t$) matematiksel olarak doğrudur, ancak `YONTEM.md` içinde `P_B`'nin nasıl seçildiği (tek ay, son ay, yıl ortalaması) hiç açıklanmamış (arayüzde "son ay" kısayolu olup olmadığını kod elimizde olmadığı için **emin değilim**, çekirdekte yalnızca `{ yil }` ve `{ donem }` var). Ayrıca aylık TÜFE'nin **ay ortalaması** fiyat düzeyi olması nedeniyle dönem sonu stok değişkenlerde (mevduat, kredi, rezerv) yarım aylık zamanlama sapması doğurduğu (aylık %4 enflasyonda ~%2 sistematik hata) hiç belirtilmemiş.
- **Neden önemli:** Yüksek enflasyon dönemlerinde yıl ortalaması fiyatlarıyla hesaplanan reel değerin Aralık değeri nominalinden ~%15–20 düşük görünür (okur "yıl sonu" sanabilir); stok verilerin ay ortalaması TÜFE ile deflate edilmesi de reel düzeyi sistematik olarak kaydırır.
- **Öneri:** `YONTEM.md`'de `P_B` seçeneklerini ve yorum farklarını ("2025 ortalama fiyatlarıyla" vs "Kasım 2026 fiyatlarıyla") açıkça tanımlayın; stok değişkenler için dönem sonu endeksi ($\sqrt{P_t \cdot P_{t+1}}$) gereksinimini Sınırlar bölümüne ekleyin.

---

### Küçük

#### 8. `donemCoz`: Türkçe `toLocaleLowerCase("tr")` kaynaklı büyük harfli `"APRIL"` hatası
- **İlgili yer:** `src/cekirdek.js` (`donemCoz`, `AYLAR`).
- **Sorun:** `"APRIL 2024".toLocaleLowerCase("tr")` ifadesi büyük `I` harfini noktasız `ı`'ya çevirerek `"aprıl 2024"` üretir. `AYLAR` sözlüğünde `"april"` vardır ama `"aprıl"` yoktur; dolayısıyla büyük harfli İngilizce Nisan tarihleri tanınmaz (`null`).
- **Neden önemli:** İngilizce büyük harfli veri setlerinde Nisan satırları sessizce atlanır.
- **Öneri:** `AYLAR` sözlüğüne `"aprıl": 4` ekleyin (veya eşleştirmede ASCII/noktasız normalizasyon uygulayın).

#### 9. `donemParcala` / `haritala`: Geçersiz ay numarası (`2024-13`, `2024-00`) doğrulamasının olmaması
- **İlgili yer:** `src/cekirdek.js` (`donemParcala`, `haritala`).
- **Sorun:** `^(\d{4})-(\d{2})$` düzenli ifadesi ayın `01..12` arasında olduğunu kontrol etmez. `cekirdek.js` doğrudan çağrıldığında `"2024-13"` hata vermeden `ayEkle` tarafından `"2025-01"`e kaydırılır.
- **Neden önemli:** Arayüz `tabloOku` üzerinden geçiyorsa risk düşüktür, ancak çekirdek API olarak kullanıldığında sessiz tarih kaymasına yol açar.
- **Öneri:** `donemParcala` içinde `ay < 1 || ay > 12` ise hata fırlatın.

#### 10. F8 (`hareketliOrtalama`): Geriye dönük hareketli ortalamanın faz gecikmesi belirtilmemiş
- **İlgili yer:** `YONTEM.md` (Formüller tablosu F8).
- **Sorun:** Formül doğru ve geriye dönük olduğu yazılmış; ancak geriye dönük $k$-aylık hareketli ortalamanın dönüm noktalarını $(k-1)/2$ ay gecikmeli gösterdiği ve merkezî (centered) hareketli ortalama olmadığı vurgulanmamış.
- **Öneri:** F8 açıklamasına veya Sınırlar sayfasına faz gecikmesi notu ekleyin.

---

## Belgede abartılı ya da eksik iddialar

1. **F9 (zincirleme bağlama) resmî doğrulama iddiası ciddi biçimde abartılı ve yanıltıcı** (`YONTEM.md`, Formüller F9 ve 2. adım tablosu):
   - Belgede *"Eski seri ve yeni seri bağlandı: 2026'nın 11 ayında yıllık ve 12 aylık ortalama oranlar TÜİK'le birebir (22 oran / 22)"* deniyor.
   - `referans: { yil: 2025 }` ile `zincirle` çalışabilmesi için `yeni` seride **2025'in 12 ayının tamamı** bulunmak zorundadır (`bazDegeri` bunu şart koşar). `zincirle` yeni serinin bulunduğu her ayda doğrudan `yeni` seriyi döndürdüğünden, 2026'nın 11 ayının **yıllık değişimleri** ($2026/m \div 2025/m$) bağlama katsayısı `k`'yı ve `eski * k`'yı **hiç kullanmaz**. Yani 22 oranın 11'i bağlamayı sıfır test etmektedir (`k` yanlış olsa bile bu 11 test geçer).
   - `test/resmi.test.js` elimizde olmadığı için `yeni` serinin 2025/01 öncesinden kırpılıp kırpılmadığından **emin değilim**: kırpılmadıysa (Kasım 2026 tablosu 2005/01'den başlıyor), 22 oranın **hiçbiri** `eski * k`'ya dokunmamıştır! Kırpıldıysa bile yalnızca 12 aylık ortalamaların 2024 paydası sınanmıştır ve o da 2003=100 ile 2025=100 zaten doğrusal ölçekli olduğu için F6'nın tekrarıdır. Tek ayla bağlama (`{ donem }`) ve farklı sepetli/kırılmalı iki serinin bağlanması hiç sınanmamıştır.
   - **Öneri:** Testin `yeni` seriyi tam olarak nereden kestiğini açıkça yazın; 2026 yıllık oranlarının bağlamayı sınamadığını kabul edip tablodan çıkarın veya testi gerçekten bağlama sınırını aşan oranlarla (ör. `yeni` 2026/01'den başlasa da ortak ay `2025-12` ile tek-ay bağlama yaparak) kurgulayın.

2. **"R = 2025 yılı seçildiğinde F6 ile aynı işlem olur, yani TÜİK'in yöntemidir" genellemesi eksik** (`YONTEM.md`, F9 ve "Kullanıcı için pratik sonuç"):
   - F9'da $k = \text{Yeni}(R) / \text{Eski}(R)$, F6'da ise $100 / \text{Eski}(R)$ vardır. İkisi **yalnızca yeni serinin referans yılı ortalaması tam 100 ise** (yani referans yılı yeni serinin kendi baz yılıysa) aynıdır. Yeni seri başka bir baz yıla sahipse (ör. 2020=100) F9 ile F6 farklı sonuç verir.

3. **Yıl ortalamasıyla bağlama ile tek ayla bağlama arasındaki fark hiç anlatılmamış** (`YONTEM.md`, F9):
   - Belgede sadece *"R: ortak bir ay ya da ortak bir yılın ortalaması"* deniyor. Yıl ortalamasıyla bağlamanın yıllık düzey tutarlılığı sağlarken geçiş ayında kırılma yaratabileceği, tek ayla bağlamanın ise (geçiş ayı = referans ayı ise) aylık değişimi koruyup yıllık ortalamada küçük fark bırakabileceği açıklanmalı.

4. **960 oran ile 1.008 oran arasındaki 48 oranlık fark açıklanmamış** (`YONTEM.md`, 2. adım tablosu ve "TÜİK tablolarında gözlenen tutarsızlık"):
   - Araç ↔ TÜİK (2003=100) satırında **960 oran** (251+240+240+229), alt paragrafta iki TÜİK tablosunun karşılaştırmasında **1.008 oran** ($252 \times 4$) yazıyor. Sayılar kendi içinde tutarlı (tablolar 2005/01'den başladığı için 2003–2004 endeksi yok, dolayısıyla araç 2005–2006/11 arasındaki 48 oranı hesaplayamadı; TÜİK ise kendi tablosunda yayımladığı için iki tablo arasında 1.008 oran karşılaştırılabildi), ancak bu fark açıklanmadığından okurda çelişki izlenimi doğuruyor.

5. **İstisna 1 ve İstisna 2 açıklamalarındaki kanıtlanmamış / kendi içinde çelişkili çıkarımlar** (`YONTEM.md`, "Açıklanan istisnalar"):
   - **Nisan 2012 (İstisna 1):** `207,05 / 203,96 - 1 = 0,015150029...` (%1,515003 → %1,52) hesabı ve 6 ondalıklı yeni serideki `1,51498–1,51502` belirsizlik aralığı matematiksel olarak **doğru ve çok iyi yakalanmış**. Ancak *"TÜİK oranı yuvarlanmamış eski seriden hesaplamış"* ifadesi kanıtlanmamış; zira yayımlanmış **2 ondalıklı** eski seri de zaten %1,52 veriyor.
   - **Ocak–Şubat 2005 (İstisna 2) ve Şubat 2006 tutarsızlığı:** `123,84 / 114,51 - 1 = %8,1478` (%8,15) ve `123,84 / 114,5131 - 1 = %8,1448` (%8,14) açıklaması sayısal olarak tutarlı ve dürüstçe *"TÜİK'e sorulmadı"* denmiş. Ancak *"eski tablodaki değerlerin yuvarlanmamış halinden üretilmiş görünüyor"* hipotezi önemli bir soru işareti bırakıyor: TÜİK gerçekten 252 ayın tamamında yuvarlanmamış eski değerleri kullansaydı, kalan **250 ayın tamamının** 2 ondalıklı eski değerle **6 ondalığa kadar** birebir tutması istatistiksel olarak olanaksızdı (2 ondalıklı değerin `±0,005` yuvarlaması 2025 ortalamasına bölününce ~4.–5. ondalıkta sapma üretirdi). Demek ki TÜİK 250 ayda 2 ondalıklı eski değeri kullanmış, yalnızca Ocak–Şubat 2005'te özel bir kaynak/revizyon farkı olmuş; belge bu çelişkiyi fark etmemiş.

6. **1. adım doğrulama iddialarının sınırları** (`YONTEM.md`, 1. adım):
   - "Bağımsız ikinci uygulama" (`pandas_karsilastir.py`) aynı geliştirici tarafından yazıldıysa kavramsal/ortak tanım hatalarını (common-mode error; ör. F9 kırılması veya negatif payda) yakalayamaz; hangi formüllerin pandas'la sınandığı da belirtilmemiş.
   - Mutasyon testi ("hata yakaladığının kanıtı") yalnızca F4'te yapılmış; tüm formüller için genellenemez.

7. **Yayınlanan yuvarlanmış endeksten oran hesaplamanın sınırları eksik** (`YONTEM.md`, "Kullanıcı için pratik sonuç"):
   - Yalnızca 6 ondalıklı 2025=100 tablosundaki ender 0,01 puanlık farka değinilmiş. Oysa 2 ondalıklı yayımlanan ve seviyesi düşük (ör. 100 baz yılı civarı veya alt endeksler) serilerde `±0,005` endeks yuvarlaması oranlarda çok daha sık `±0,01` puan (endeks 100'ün altındaysa daha fazla) sapma yaratır. Ayrıca kullanıcının araçtan 2 ondalık biçimli çıktıyı kopyalayıp tekrar işleme sokmasının ek yuvarlama hatası üreteceği de belirtilmemiş.

8. **Doğrulanamayan ve muğlak iki yan ifade:**
   - *"İkincil kaynaklardaki tutarsızlık çözüldü"* paragrafında hangi kaynakların hatalı olduğu yazılmadığı için bu not okuyucu açısından bağlamsız kalıyor.
   - *"Yeni bir fark çıkarsa test kırılır"* cümlesi, testlerin statik indirilmiş tablolara karşı çalıştığını (TÜİK gelecekte revizyon yaptığında otomatik kırılmayacağını, yalnız kod regresyonunu yakaladığını) netleştirmeli.

---

## "Sınırlar" sayfası için önerilen maddeler

1. **Mevsimsellik ve takvim etkileri:** Araç mevsimsellikten arındırma (TRAMO-SEATS / X-13) yapmaz. Gıda, giyim, turizm, sanayi üretimi gibi mevsimsel serilerde aylık değişim (F1) yanıltıcıdır; takvim ve dinî bayram günlerinin kayması yıllık değişimi (F2) de etkiler. Mevsimsel eğilim analizi için TÜİK/TCMB'nin yayımladığı mevsimsellikten arındırılmış seriler kullanılmalıdır.
2. **Frekans sınırı (yalnızca aylık veri):** Çeyreklik ve yıllık seriler desteklenmez. Günlük veya haftalık veri yapıştırıldığında araç veriyi aylıklaştırmaz (ortalama/toplam almaz); her ayın ilk kaydını alıp diğerlerini atabilir — bu nedenle günlük/haftalık veriler önce dışarıda uygun yöntemle (ortalama, toplam veya dönem sonu) aylıklaştırılmalıdır.
3. **Seri bağlama (F9) ve yapısal kırılmalar:** Oran yöntemiyle bağlama yalnızca ölçek/baz farkını giderir; kapsam, tanım, sepet veya sınıflama değişikliğinden (COICOP/NACE revizyonları, işgücü anketi kırılmaları vb.) doğan yapısal kırılmaları düzeltmez, aksine görünmez kılar. İki seri ortak dönemde farklı hızda büyüyorsa yıl ortalamasıyla veya geçiş ayından farklı bir ayla bağlama geçiş ayında **yapay sıçrama** yaratır; geçiş sınırını aşan yıllık/12 aylık ortalama değişimler de iki serinin karma oranıdır.
4. **Alt endekslerde toplamsallık eksikliği (non-additivity):** Yeniden bazlanan (F6) veya zincirlenen (F9) alt endekslerin ağırlıklı ortalaması genel endeksi vermez.
5. **Reel değer (F7) — Stok/akım farkı ve deflatör seçimi:**
   - Aylık TÜFE ay ortalamasıdır; ücret/ciro gibi akım değişkenlerle uyumludur, ancak mevduat, kredi, rezerv gibi **dönem sonu stok** değişkenleri ay ortalaması TÜFE ile deflate etmek yüksek enflasyonda ~yarım aylık sistematik sapma yaratır.
   - Her nominal seri TÜFE ile deflate edilmez (üretim/ciro için Yİ-ÜFE, GSYH için GSYH deflatörü vb.).
   - Nominal faiz gibi **oran** değişkenleri `reelDeger` formülüyle değil Fisher denklemiyle reelleştirilir.
   - Yıllık toplam nominal bir değeri yıllık ortalama TÜFE ile deflate etmek, her ayı kendi TÜFE'siyle deflate edip 12 ayı toplamakla aynı sonucu vermez (yüksek enflasyonda toplulaştırma sapması).
   - "Yıl ortalaması" baz seçimi yüksek enflasyonlu yılda yıl sonu değil yaklaşık yıl ortası fiyat düzeyini yansıtır.
6. **Negatif ve sıfır değerli seriler:** Cari denge, bütçe dengesi, net ihracat, reel faiz gibi sıfıra yaklaşabilen veya negatif olabilen serilerde yüzde değişim (F1–F5), baz değiştirme ve zincirleme oranları anlamsız veya ters işaretli sonuç verir; bu serilerde düzey/puan farkı veya GSYH oranı tercih edilmelidir.
7. **Birikimli değişimde (F5) başlangıç dönemi seçimi:** Bir dönem aralığının (ör. 2024'ün tamamı) birikimli değişimi için başlangıç olarak o aralığın ilk ayı (`2024-01`) değil, bir önceki dönem sonu (`2023-12`) seçilmelidir; aksi hâlde 1 ay eksik birikim hesaplanır.
8. **EVDS ve dış veri kaynaklarındaki tanım/biçim tuzakları:**
   - EVDS'den halihazırda "% değişim" olarak çekilmiş serilere tekrar F1–F4 uygulanmamalıdır.
   - 12 aylık ortalama değişimde (F4) TÜİK tanımı *endeks ortalamalarının oranıdır*; son 12 ayın yıllık enflasyon oranlarının basit ortalaması değildir ve enflasyonun hızla değiştiği dönemlerde ikisi ciddi biçimde ayrışır.
   - EVDS/Excel dosyalarındaki üst açıklama ve alt dipnot satırları, tırnaklı CSV virgülleri, ABD `AA/GG/YYYY` tarih biçimleri ve `250,000` gibi İngilizce binlik ayırıcılar yapıştırma sırasında kontrol edilmelidir.
9. **Yuvarlama, veri hassasiyeti ve büyük sayılar:**
   - 2 ondalıklı yayımlanan düşük seviyeli endekslerden (ör. 100 baz yılı civarı) türetilen oranlar resmî bültenden `±0,01` puan veya daha fazla sapabilir; mümkün olan en yüksek ondalıklı ham endeks kullanılmalıdır.
   - Gösterimde 2 ondalığa yuvarlanmış ara çıktılar kopyalanıp yeniden hesaplamaya sokulmamalıdır.
   - Çok büyük nominal büyüklüklerde (14+ tam sayı hanesi, trilyon TL mertebesi) tarayıcı/kayan nokta yuvarlama hassasiyeti sınırına dikkat edilmelidir (veya seriler milyar TL ölçeğinde girilmelidir).
10. **Hareketli ortalama (F8) faz gecikmesi ve betimleyici kapsam:** F8 geriye dönük olduğundan dönüm noktalarını $(k-1)/2$ ay gecikmeli yansıtır. Ayrıca araç yalnızca betimleyici dönüşümler yapar; revizyon takibi, yapısal kırılma testi veya istatistiksel çıkarım sunmaz; resmî veri doğrulaması yalnızca genel TÜFE üzerinde yapılmıştır.
