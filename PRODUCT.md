# İktisat Lab

<!-- impeccable:product-schema 1 -->

> 19 Aralık 2026. PLAN.md, README.md, YONTEM.md ve kullanıcının açık kararlarından yazıldı. "(çıkarım)" işaretli satırlar henüz bir kullanıcıyla doğrulanmadı; adım 5 deneme formları gelince güncellenecek.

## Platform

web

## Users

- **Birincil:** Türkiye'de çalışan ekonomistler ve analistler (banka, aracı kurum, kamu, düşünce kuruluşu). Bir rapor ya da sunum hazırlarken EVDS veya TÜİK'ten aldığı aylık seriyi dönüştürüp grafiğe koyması gerekiyor.
- **İkincil:** iktisat öğrencileri ve hocaları (ödev, ders, tez), ekonomi gazetecileri (haberdeki sayıyı hızlıca doğrulamak ve grafik koymak).
- **Durum (çıkarım):** iş arasında, teslim tarihine karşı, Excel açıkken. Araç bir yan pencerede açılır, birkaç dakikada sonuç verip kapanmalı.

## Product Purpose

Ekonomistin her ay Excel'de elle yaptığı dönüşümleri hatasız ve hızlı yapmak: yıllık, aylık, yılbaşından beri, 12 aylık ortalama, birikimli değişim, reel değer, baz değiştirme, hareketli ortalama, iki bazlı seriyi bağlama. Ardından yayına hazır grafik ve rapora geçirilebilecek sayıları vermek.

**Başarı şu demek:** kullanıcı sayıya güveniyor (TÜİK'in açıkladığıyla aynı), grafiği ve cümleyi doğrudan raporuna koyuyor ve bir sonraki ay yine bu aracı açıyor.

## Positioning

- Hesaplar TÜİK tanımlarına bağlı ve TÜİK'in yayımladığı oranlarla sınandı: 1.964 oranın 1.963'ü birebir aynı, tek fark açıklandı. Kod ve yöntem ayrıca bağımsız iki yapay zekâ denetiminden geçti.
- Çevrimdışı tek bir dosya: kurulum, hesap ya da internet gerekmez, veri bilgisayardan çıkmaz. Kurum içinde veri paylaşamayan ekonomist de kullanabilir.
- Türkçe sayı biçimi ve Türkçe Excel (`;`, virgüllü ondalık) baştan doğru.
- Grafiğin künyesi formülü, kaynağı ve dönemi yazar; okur sayının nereden geldiğini görür.

## Operating Context

- **Girdi:** EVDS, TÜİK ya da kendi Excel tablosundan kopyala-yapıştır veya CSV. İlk sütun tarih, yanında bir ya da birkaç seri.
- **Çıktı nereye gider:** Word ya da PowerPoint raporuna PNG; Excel'e CSV ya da panodan tablo; rapor metnine sayı ve cümle.
- **Yerleşik veri:** TÜİK TÜFE (2025=100), 2005/01–2026/11, Kasım 2026 bülteni. Bir tutarı reelleştirmek için ayrıca veri gerekmez.
- **Masaüstü ağırlıklı (çıkarım).** Dar ekran düzeni var ama henüz telefonda sınanmadı.

## Capabilities and Constraints

- **Aylık ve çeyreklik seri.** Sıklık dönem sütunundan anlaşılır. Günlük ve haftalık veri önce aylıklaştırılmalıdır. Yıllık veri doğrudan desteklenmez. Mevsimsellikten arındırma yoktur. Çeyreklik hesaplar resmî yayınlarla henüz sınanmadı.
- **Grafik:** en fazla 4 seri ve tek eksen. Farklı birimde veya sıklıkta seriler aynı grafiğe girmez. Palet sırası sabit.
- **Teknik:** saf JS (ES modülleri), `node build.mjs` ile `dist/index.html` tek dosyası üretilir. Dış font, kütüphane ve sunucu yoktur; ücretli API asla yoktur.
- **Doğruluk protokolü bağlayıcı:**
  - kaynaksız sayı yok
  - her formül bir tanıma bağlı
  - elle hesaplanmış testler
  - resmî yayınla çapraz kontrol
  - bağımsız ikinci göz
  - sınırlar ve YZ desteği açıkça yazılır
- **Hesap çekirdeği değişirse:** testler (şu an 79) ve resmî karşılaştırma yeniden geçmeli.
- **Terimler:**
  - "Yıllık %" önceki yılın aynı ayına göredir.
  - "Yılbaşından beri" önceki yılın Aralık ayına göredir.
  - "12 ay ort. %" on iki aylık ortalamalara göredir.
  - "Bağlama" eski bazlı seriyi yeni baz ölçeğine taşımaktır.
  - "Künye" grafiğin kimlik kutusudur.
- **Açık kararlar:** yıllık seri desteği, mevsimsellikten arındırma, yayın adresi (GitHub Pages, kullanıcı onayıyla).

## Brand Commitments

- **Üst marka** İktisat Lab. Veri dönüşümü ve grafik bölümünün adı Seri Atölyesi. Kimlik "çizim masası": koyu lacivert alet paneli, milimetrik kâğıt üstünde beyaz çizim sayfası ve teknik çizim anteti gibi bir künye. Kullanıcı bu kimliği onayladı, açık ve kremsi panele dönüşü geri adım saydı.
- **Ses:** sen diliyle, kısa ve somut. Ekonomistin terimini düzleştirmez, açıklamayı tek cümlede verir, tahmin ettiğini söyler ("gün.ay.yıl kabul edildi").

## Evidence on Hand

- Resmî karşılaştırma: `dogrulama/`, `YONTEM.md`.
- Bağımsız denetim raporları: `denetim/` (Codex ve Gemini, 19 Aralık 2026; 15 bulgu düzeltildi).
- Deneme paketi: `deneme/`, `Seri-Atolyesi-Deneme.zip`.
- **Kullanıcı yorumu, referans ya da kullanım sayısı yok.** Uydurulmayacak; deneme formları gelince eklenecek.

## Product Principles

1. **Sayı önce gelir.** Görünüş, doğruluğun ve izlenebilirliğin önüne geçmez. Her sayı kaynağı ve formülüyle görünür.
2. **Ekonomistin bir sonraki adımını kısalt.** Okunan veriyi söyle, sonucu hemen göster (son değer, önceki ay, bir yıl önce) ve rapora geçecek biçimde ver (PNG, CSV, taslak cümle).
3. **Belirsizliği sakla değil, söyle.** Ondalık ayırıcı, tarih biçimi ve bağlama sıçraması gibi tahminleri ve riskleri kullanıcıya açıkça yaz.
4. **Çevrimdışı ve özel.** Veri bilgisayardan çıkmaz; kurulum yok.
5. **Örnekle öğret.** Her yetenek, yerleşik TÜFE ile çalışan bir örnekle ve hangi adımın atıldığını söyleyen notla gösterilir; kullanıcı aynı adımları kendi verisiyle tekrarlar.
6. **Az ama tam.** Yeni özellik, ancak ekonomistin gerçekten tekrarladığı bir işi kısaltıyorsa eklenir.

## Accessibility & Inclusion

- Klavye ile tam kullanım ve görünür odak halkası.
- `prefers-reduced-motion`'a uyulur.
- Seri kimliği yalnız renge bırakılmaz: lejant ve uç etiketleri var, tablo görünümü var.
