# Bağımsız denetim — 19 Aralık 2026

- `brief_codex.md` → Codex (gpt-6.1-sol, yüksek efor, salt okunur): kod denetimi. Cevap: `codex_kod_denetimi_2026-12-19.md`
- `brief_gemini.md` → Gemini 4 Neon (yüksek, dosyalar isteme gömülü, kod çalıştırmadı): yöntem denetimi. Cevap: `gemini_yontem_denetimi_2026-12-19.md`

Cevaplar ham haliyle duruyor. Her bulgu Claude tarafından somut girdiyle yeniden üretildi; gerçek çıkanlar düzeltildi ve `test/` altında `denetim:` ile başlayan testlere bağlandı. Özet tablo: `YONTEM.md` → "4. adım: bağımsız denetim".

Kabul edilmeyen ya da kısmen kabul edilen noktalar:
- Gemini "tırnaklı CSV sessizce bozuluyor" dedi: veri hücrelerinde araç uyarı veriyordu (sessiz değildi); başlıkta ise Codex'in gösterdiği gibi sessiz kayma vardı. İkisi birlikte düzeltildi.
- Gemini "05/12/2024 Aralık okunuyor" dedi: Türkçe gün.ay.yıl varsayımı kasıtlı. Sütunda ay/gün/yıl kanıtı (ikinci parça > 12) varsa artık o sıra kullanılıyor, yoksa uyarı çıkıyor.
- Stok değişkenler için ay sonu fiyat endeksi önerisi uygulanmadı; Sınırlar'a yazıldı.
