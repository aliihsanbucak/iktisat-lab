# Görev: Seri Atölyesi'nin bağımsız kod denetimi

Sen bu projeyi yazmadın. Yazanların iddialarına (README, YONTEM.md, testler) güvenme; kodu kendin oku, kendin dene. Amaç hata BULMAK; "her şey iyi" demek için kanıt gerekir.

## Proje
Ekonomistler için tarayıcıda çalışan, tek dosyalık, çevrimdışı bir zaman serisi aracı. Kullanıcı EVDS/TÜİK tablosunu yapıştırır; araç aylık, yıllık, önceki Aralık'a göre, 12 aylık ortalamalara göre ve birikimli % değişimi, reel değeri, baz değiştirmeyi, hareketli ortalamayı ve iki serinin bağlanmasını hesaplar; SVG grafik, PNG/SVG/CSV çıktısı üretir.

Klasör: bulunduğun dizin (seri-atolyesi).
- `src/cekirdek.js`: hesap ve ayrıştırma (en önemli dosya)
- `src/grafik.js`: SVG üretimi
- `src/arayuz.js`: DOM arayüzü
- `src/index.html`, `src/stil.css`; `build.mjs` → `dist/index.html`
- `test/*.test.js` (`node --test test/`)
- `dogrulama/resmi/tuik_tufe_2025bazli.csv` ve `tuik_tufe_2003bazli.csv`: TÜİK'in resmî tablolarından çıkarılmış endeks ve oranlar (donem, endeks, aylik, aralik, yillik, ort12)

## TÜİK tanımları (referans)
- Aylık % = (I_t / I_{t-1} − 1) × 100
- Yıllık % = (I_t / I_{t-12} − 1) × 100
- Önceki yılın Aralık ayına göre % = (I_t / I_{Aralık, y-1} − 1) × 100
- 12 aylık ortalamalara göre % = (son 12 ayın ortalaması / önceki 12 ayın ortalaması − 1) × 100
- Baz değiştirme (2003=100 → 2025=100): her değer / 2025 ortalaması × 100
- Oranlar 2 ondalığa yuvarlanır (yarım sıfırdan uzağa).

## Bakılacaklar (öncelik sırasıyla)
1. **Hesap hataları:** formüllerin yanlış dönemi alması, kayıp ay (eksik dönem) durumunda yanlış eşleşme, sıralanmamış girdi, yinelenen dönem, null/0/negatif değerler, yuvarlama (ör. 1.005, 2.675, −0.125), kayan nokta. Resmî CSV'lerle kendi küçük betiğinle bağımsız karşılaştırma yapabilirsin.
2. **Ayrıştırma:** `sayiCoz`, `donemCoz`, `tabloOku`, `ondalikTahmin`. Türkçe/İngilizce sayı biçimleri ("1.234,56", "1,234.56", "20.000", "3.596523", "−5", "(5)", "%12", boşluklu binlik), EVDS ve Excel'den gelen dönem biçimleri ("2024-01", "2024-1", "01.2024", "Oca 2024", "Ocak 2024", "2024M01", "Jan-24", "2024Q1"…). Sessizce YANLIŞ okuma, hata vermekten çok daha kötüdür: bunları ara.
3. **Bağlama (zincirle) ve reel değer:** referans dönemi, katsayının yönü, ortak dönem yokken davranış.
4. **Grafik:** eksen aralığı (tüm değerler eşit, tek nokta, tümü negatif, çok büyük/küçük sayılar), eksik ayda çizginin kesilmesi, sütun grafikte negatif değerler.
5. **Güvenlik:** kullanıcı girdisinin (seri adları, başlık, kaynak, dosya içeriği) HTML/SVG'ye kaçışsız girdiği yer var mı (XSS)? CSV çıktısında formül enjeksiyonu (=, +, -, @ ile başlayan hücre) riski?
6. **Testler:** testler gerçekten bir şey sınıyor mu; önemli bir davranış test dışında mı?

## Kurallar
- Dosya YAZMA, değiştirme. Yalnız oku ve komut çalıştır (node, geçici betik için stdin veya `node -e`).
- Her bulgu için kanıt: dosya:satır, somut girdi, beklenen çıktı, gerçek çıktı (komutu çalıştırıp gördüğün).
- Tahmine dayalı bulguyu "doğrulanmadı" diye işaretle.

## Çıktı biçimi (Türkçe)
```
## Bulgular
### [Ciddiyet: kritik|önemli|küçük] Kısa başlık
- Yer: dosya:satır
- Girdi: ...
- Beklenen: ...  Gerçek: ...
- Nasıl doğrulandı: (komut)
- Öneri: ...
## Denetlenip sorunsuz bulunanlar
(kısa liste; neyi nasıl sınadığınla)
## Test kapsamı boşlukları
```
