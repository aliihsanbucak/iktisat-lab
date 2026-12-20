# Resmî kaynaklar (doğrulama verisi)

Hepsi 19.12.2026'da TÜİK Veri Portalı'ndan alındı. Portal komut satırından gelen indirme isteklerini 403 ile engellediği için dosyalar tarayıcıdan indirildi. Dosya içerikleri değiştirilmedi.

| Dosya | Ne | Kaynak |
|---|---|---|
| `TUIK_TUFE_endeks_degisim_Kasim2026.xls` | "Tüketici fiyat endeksi (TÜFE) ve değişim oranları" [2025=100]: endeks 2005/01–2026/11 + dört değişim oranı bloğu | "Tüketici Fiyat Endeksi, Kasım 2026" bülteni, sayı 58299, yayım 03.12.2026 10:00 — https://veriportali.tuik.gov.tr/tr/press/58299 (Tablolar; dosya kimliği `31bf40fd-a86f-48f3-bc4a-223ae519a147`) |
| `TUIK_TUFE_endeks_degisim_Aralik2025_2003bazli.xls` | "Tüketici fiyat endeksi ve değişim oranları, 2005-2025" [2003=100] | "Tüketici Fiyat Endeksi, Aralık 2025" bülteni, sayı 58294, yayım 05.01.2026 10:00 — https://veriportali.tuik.gov.tr/tr/press/58294 (dosya kimliği `1234db4a-50ed-4b6a-8e5e-209d6909db47`) |
| `TUIK_TUFE_metodoloji_2026_2025bazli.pdf` | TÜFE Metodoloji Dokümanı, 62 sayfa (2025=100). Baz değiştirme formülü PDF s. 44; "değişim oranları farklı değildir" ifadesi s. 47 | "Tüketici Fiyat Endeksi, Ocak 2026" bülteni, sayı 58293 — https://veriportali.tuik.gov.tr/tr/press/58293 (dosya kimliği `91d51fda-4edf-43a9-aa21-e41a0e049da5`) |
| `TUIK_TUFE_metodoloji_2025_2003bazli.pdf` | TÜFE Metodoloji Dokümanı, 36 sayfa (2003=100 dönemi; zincirleme Laspeyres, Aralık güncellemesi) | Aralık 2025 bülteni, sayı 58294 (dosya kimliği `483d1677-8e79-4f39-a453-9a82d3071817`) |
| `TUFE_Duyuru30102025.pdf` | TÜİK kamuoyu duyurusu (30.10.2025): 2025=100 geçişi, zincir yapının korunması | https://www.tuik.gov.tr/media/announcements/TUFE_Duyuru30102025.pdf |
| `tuik_tufe_2025bazli.csv`, `tuik_tufe_2003bazli.csv` | İki xls tablosunun uzun biçimi; değerler ham hassasiyetle | `../resmi_ayikla.py` ile üretildi |
| `metodoloji_*.txt` | PDF'lerden çıkarılan metin (arama kolaylığı için) | pypdf |

## Ek seriler (19.12.2026, 19:25 civarı indirildi; aynı yöntem: tarayıcıdan, içerik değiştirilmedi)

| Dosya | Ne | Kaynak |
|---|---|---|
| `TUIK_TUFE_ozel_kapsamli_Kasim2026.xlsx` | "Özel Kapsamlı TÜFE Göstergeleri" [2025=100]: A–F göstergeleri + mal/hizmet alt grupları; endeks ve dört değişim oranı bloğu, 2005/01–2026/11 | Kasım 2026 TÜFE bülteni, sayı 58299 — https://veriportali.tuik.gov.tr/tr/press/58299 (dosya kimliği `9817f595-5be7-472c-b188-dab7e6df8802`). Portal uzantıyı .xls verdi, içerik xlsx olduğu için uzantı düzeltildi |
| `TUIK_TUFE_mevsimsellikten_arindirilmis_Kasim2026.xlsx` | "Mevsim etkisinden arındırılmış TÜFE göstergeleri" [2025=100]: Genel TÜFE, B, C ve alt gruplar; endeks + aylık değişim, 2005/01–2026/11 (2026 ayları "(r)" revize işaretli) | Aynı bülten (dosya kimliği `4b00f8e9-dd6c-4531-b03c-64da37be4f81`); uzantı düzeltmesi aynı |
| `TUIK_TUFE_ana_harcama_gruplari_Kasim2026.xls` | "Ana harcama gruplarına göre ağırlıklar, TÜFE ve değişim oranları" [2025=100]: yalnız Kasım 2026 kesiti (13 grup: ağırlık, dört oran, endeks). Zaman serisi değil | Aynı bülten (dosya kimliği `ef8df0e4-248b-4e33-95e2-e58505f59171`) |
| `TUIK_YIUFE_endeks_degisim_Kasim2026.xls` | "Yurt içi üretici fiyat endeksi ve değişim oranı" [2003=100]: endeks 2010/01–2026/11 + dört değişim oranı bloğu | "Yurt İçi Üretici Fiyat Endeksi, Kasım 2026" bülteni, sayı 58036, yayım 03.12.2026 10:00 — https://veriportali.tuik.gov.tr/tr/press/58036 (dosya kimliği `5e1ef810-b1df-43bc-8c98-f22f899e947d`) |
| `tuik_ozel_kapsamli_2025bazli.csv`, `tuik_tufe_mevsim_arindirilmis.csv`, `tuik_yiufe_2003bazli.csv` | Uzun biçim; değerler ham hassasiyetle | `../resmi_ayikla_ek.py` ile üretildi |

### Doğrulama sonuçları (resmi_ayikla_ek.py çıktısı üzerinde)

- **B ve C (özel kapsamlı):** endeksten yeniden hesaplanan aylık, Aralık'a göre, yıllık ve 12 aylık ortalama oranları TÜİK'in yayımladığı oranlarla en çok 0,005 puan farklı (iki ondalık yuvarlama). Kasım 2026: B aylık %1,04, yıllık %28,17; C aylık %0,94, yıllık %27,92. B yıllık %28,17 bülten sayfasındaki manşetle aynı.
- **Yİ-ÜFE:** dört oran bloğu endeksle en çok 0,005 puan farklı. Kasım 2026 aylık %1,31, Aralık'a göre %27,05, yıllık %28,00, 12 aylık ortalama %27,89 — bülten özet cümlesiyle birebir. Baz 2003=100 (tablo başlığı ve bülten). Tabloda seri 2010/01'den başlıyor.
- **Mevsimsellikten arındırılmış:** 2023 sonrası endeksten hesaplanan aylık oran yayımlananla aynı (fark 0). 2005–2022'de endeks 2025=100 bazında iki ondalıkla verildiği için (ör. 2005/01 = 3,60) endeksten hesaplanan aylık oran yayımlanandan 0,19 puana kadar sapıyor. TÜİK dipnotu: "Ocak 2005–Ocak 2023 dönemine ilişkin endeks serileri ve değişim oranlarında … küsurat düzeyinde farklılıklar oluşabilmektedir." Sonuç: bu seride aylık oran için TÜİK'in yayımladığı oran kullanılmalı, eski dönem endeksten yeniden türetilmemeli.
- **Arındırılmış seri revize edilir:** 2026 aylarının tamamı "(r)" işaretli. Her yeni ay geçmiş değerleri değiştirebilir; gömülü sürümün hangi bültene ait olduğu künyede yazmalı.
- **Ana harcama grupları tablosu** yalnız tek ayın kesiti; 13 grubun zaman serisi bu dosyada yok (dinamik tablo/veri tarayıcısından ayrıca alınmalı).

## Çeyreklik sınama ve harcama grupları (19.12.2026, 23:25 civarı indirildi; aynı yöntem)

| Dosya | Ne | Kaynak |
|---|---|---|
| `TUIK_GSYH_harcama_zincirlenmis_hacim_2026Q3.xls` | "Gayrisafi yurtiçi hasıla, harcama yöntemiyle zincirlenmiş hacim, endeks ve değişim oranları (2009=100)": 2024 Ç1–2026 Ç3, yedi harcama bileşeni (stok değişimi "-"), hacim (bin TL), endeks, bir önceki yılın aynı çeyreğine göre değişim. 2026 çeyrekleri "(r)" revize işaretli | "Dönemsel Gayrisafi Yurt İçi Hasıla, III. Çeyrek: Temmuz-Eylül 2026" bülteni, yayım 01.12.2026 10:00 — https://veriportali.tuik.gov.tr/tr/press/58214 |
| `TUIK_TUFE_harcama_gruplari_endeks_Kasim2026.xlsx` | "Harcama gruplarına göre endeks sonuçları" [2025=100], COICOP 2018; "Düzey 2" sayfası genel TÜFE + 13 ana grup, 2005/01–2026/11 (Düzey 3–5 sayfaları kullanılmadı). Portal .xls verdi, içerik xlsx | Kasım 2026 TÜFE bülteni, sayı 58299 — https://veriportali.tuik.gov.tr/tr/press/58299 |
| `tuik_gsyh_harcama_zincirlenmis.csv` | GSYH tablosunun uzun biçimi | `../resmi_ayikla_gsyh.py` |
| `tuik_tufe_harcama_gruplari_2025bazli.csv`, `tuik_tufe_harcama_gruplari_adlar.csv`, `tuik_tufe_ana_gruplar_kesit_Kasim2026.csv` | Grup endeksleri, resmî grup adları ve Kasım 2026 kesiti (önceki indirmedeki `TUIK_TUFE_ana_harcama_gruplari_Kasim2026.xls`) | `../resmi_ayikla_ek.py` |

### Sonuçlar

- **Çeyreklik:** yedi bileşenin hacim ve endeks serileri araca "2024 I" yazımı ve Türkçe ondalıkla metin tablo olarak verildi. Aracın yıllık değişimi, TÜİK'in yayımladığı 2025 Ç1–2026 Ç3 oranlarıyla (7 bileşen × 7 çeyrek × 2 sütun = 98 karşılaştırma) birebir aynı; en büyük fark 4·10⁻¹⁴ puan. Bülten manşeti GSYH 2026 Ç3 yıllık %3,0 ile aynı. Kalıcı test: `test/resmi_ceyrek.test.js`. Önceki çeyreğe ve dört çeyrek ortalamasına göre oranlar için bu tabloda yayımlanmış oran yok; bunlar resmî veriyle sınanmadı.
- **13 ana harcama grubu:** zaman serisi tablosundaki TÜFE sütunu gömülü genel TÜFE ile tüm aylarda aynı. Gruplardan hesaplanan Kasım 2026 aylık, Aralık'a göre, yıllık ve 12 aylık ortalama oranları ve endeks, kesit tablosuyla iki ondalıkta 14/14 satırda aynı. İndirilen oran tablosu yalnız Kasım 2026'yı verdiği için geçmiş ayların oranları resmî oranla karşılaştırılmadı. Kalıcı test: `test/resmi.test.js`.

## Ekonomik takvim · 20.12.2026

takvim.json için 58299, 58036 ve 58214 numaralı TÜİK bültenlerinin bir sonraki yayım tarihi alanları kullanıldı. TCMB 2027 Para Politikası metninde Ek 2 tablosunun 2027 satırları tarih ve sütunlarına göre ayrıştırıldı. Karar saati için 8. madde esas alındı. Başka etkinliklere saat atanmadı.

https://www.tcmb.gov.tr/wps/wcm/connect/ea5d7e65-1943-4d8e-9178-3a1b3e1010db/2027_Para_Politikas%C4%B1_Metni.pdf?MOD=AJPERES#page=9
