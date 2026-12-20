// Ekonomi sözlüğü: aracın kullandığı kavramlar. Formüller YONTEM.md'deki F1–F18 ve ekonometri bölümüyle aynıdır.
// Resmî gösterge adları elle yazılmaz, gömülü TÜİK serilerinden okunur.
import { t } from "./dil.js";
import { el, kac, tarih } from "./ortak.js";
import { RESMI_SERILER, BULTEN } from "./veri.js";

const resmiAd = id => RESMI_SERILER.find(s => s.id === id)?.ad || id;

// [kimlik, grup, terim, tanım, formül, nasıl okunur, araçta nerede]
export function sozluk() {
  const G = { fiyat: t("Fiyat göstergeleri", "Price indicators"), oran: t("Değişim ölçüleri", "Measures of change"),
    reel: t("Reel hesaplar", "Real terms"), seri: t("Seri işlemleri", "Series operations"),
    ist: t("İstatistik", "Statistics"), eko: t("Ekonometri", "Econometrics") };
  return [
    ["tufe", G.fiyat, t("TÜFE", "CPI (Consumer Price Index)"),
      t("Hanehalklarının tüketim için satın aldığı mal ve hizmetlerin fiyatlarındaki ortalama değişimi ölçen endeks. Araçta gömülü seri: ", "Index of the average change in prices of goods and services bought by households for consumption. Embedded series: ") + resmiAd("tufe") + ".",
      "", t("Endeks düzeyi tek başına yorumlanmaz; değişim oranına bakılır.", "Read the rate of change, not the index level."),
      t("Resmî seri → TÜFE (genel)", "Official series → CPI")],
    ["yiufe", G.fiyat, t("Yİ-ÜFE", "D-PPI (Domestic Producer Price Index)"),
      t("Yurt içinde üretilip yurt içinde satılan malların üretici fiyatlarındaki değişimi ölçer. Gömülü seri: ", "Measures changes in producer prices of goods produced and sold domestically. Embedded series: ") + resmiAd("yiufe") + ".",
      "", t("TÜFE ile bazları farklıdır (2003=100 ve 2025=100). İkisini düzeyle değil değişim oranıyla karşılaştır.", "Its base differs from CPI (2003=100 vs 2025=100). Compare rates, not levels."),
      t("Resmî seri → Yİ-ÜFE", "Official series → D-PPI")],
    ["cekirdek", G.fiyat, t("Çekirdek enflasyon (B ve C)", "Core inflation (B and C)"),
      t("Oynak kalemleri dışarıda bırakan özel kapsamlı TÜFE göstergeleri. TÜİK tablosundaki tam adları: ", "Special CPI aggregates that exclude volatile items. Full TurkStat names: ") + resmiAd("tufe_b") + "; " + resmiAd("tufe_c") + ".",
      "", t("Manşet ile çekirdek arasındaki fark, fiyat artışının oynak kalemlerden mi yoksa genel eğilimden mi geldiğine işaret eder.", "The gap between headline and core shows whether inflation comes from volatile items or the underlying trend."),
      t("Resmî seri → Çekirdek paket; Karşılaştırma", "Official series → Core package; Comparison")],
    ["arindirilmis", G.fiyat, t("Mevsimsellikten arındırılmış seri", "Seasonally adjusted series"),
      t("Takvim ve mevsim etkileri çıkarılmış seri. Araç arındırma hesaplamaz; TÜİK'in yayımladığı arındırılmış aylık oranları olduğu gibi kullanır. TÜİK bu serileri her ay geriye dönük revize eder.", "Series with calendar and seasonal effects removed. The tool does not adjust; it uses the seasonally adjusted monthly rates published by TurkStat, which are revised every month."),
      "", t("Arındırılmış aylık oranı yeniden aylık değişime çevirme; zaten bir orandır.", "Do not transform the adjusted monthly rate again; it is already a rate."),
      t("Resmî seri → Arındırılmış aylık oranlar", "Official series → Seasonally adjusted rates")],
    ["coicop", G.fiyat, t("Harcama grupları (COICOP 2018)", "Expenditure groups (COICOP 2018)"),
      t("TÜFE'nin bireysel tüketimin amaca göre sınıflaması olan COICOP 2018'e göre ayrıldığı 13 ana grup.", "The 13 main CPI groups under COICOP 2018, the classification of individual consumption by purpose."),
      "", t("Bir grubun genel TÜFE'den farkı, gruba ait katkı değildir; katkı için ağırlık gerekir.", "A group's gap from headline CPI is not its contribution; contributions need weights."),
      t("Enflasyon görünümü", "Inflation view")],
    ["aylik", G.oran, t("Aylık (dönemlik) değişim", "Month-on-month change"),
      t("Bir önceki aya (çeyreklikte bir önceki çeyreğe) göre yüzde değişim.", "Percentage change from the previous month (or quarter)."),
      "(Iₜ / Iₜ₋₁ − 1) × 100", t("Mevsim etkisi taşır; aynı ayın geçmiş yıllarıyla karşılaştır.", "It carries seasonal effects; compare with the same month in earlier years."),
      t("Ne hesaplayalım? → Aylık %", "What to calculate? → Monthly %")],
    ["yillik", G.oran, t("Yıllık değişim", "Year-on-year change"),
      t("Bir önceki yılın aynı ayına (çeyreğine) göre yüzde değişim. Manşet enflasyon budur.", "Percentage change from the same month (quarter) a year earlier. This is headline inflation."),
      "(Iₜ / Iₜ₋₁₂ − 1) × 100 · " + t("çeyreklik: Iₜ₋₄", "quarterly: Iₜ₋₄"), t("Son 12 ayın birikimidir; bu ayki hareketi baz etkisiyle birlikte gösterir.", "It accumulates the last 12 months, so this month's move is mixed with the base effect."),
      t("Ne hesaplayalım? → Yıllık %", "What to calculate? → Annual %")],
    ["aralik", G.oran, t("Önceki yılın Aralık ayına göre değişim", "Change since previous December"),
      t("Yılbaşından bu yana birikmiş değişim.", "Cumulative change since the start of the year."),
      t("(Iₜ / I₍ᵧ₋₁₎ Aralık − 1) × 100", "(Iₜ / I₍ᵧ₋₁₎ Dec − 1) × 100"), t("Aralık ayında yıllık değişimle aynıdır.", "In December it equals the annual rate."),
      t("Ne hesaplayalım? → Aralık'a göre %", "What to calculate? → vs December %")],
    ["ort12", G.oran, t("12 aylık ortalamalara göre değişim", "12-month average change"),
      t("Son 12 ayın endeks ortalamasının, önceki 12 ayın ortalamasına göre değişimi. 24 ayın tamamı gerekir.", "Change in the average index of the last 12 months against the previous 12. Needs all 24 months."),
      "(ort(Iₜ₋₁₁…Iₜ) / ort(Iₜ₋₂₃…Iₜ₋₁₂) − 1) × 100", t("Yıllık orandan daha yavaş döner; eğilimi izlemek için kullanılır.", "It turns more slowly than the annual rate and shows the trend."),
      t("Ne hesaplayalım? → 12 aylık ort. %", "What to calculate? → 12-month avg %")],
    ["birikimli", G.oran, t("Birikimli değişim", "Cumulative change"),
      t("Seçilen başlangıç dönemine göre toplam yüzde değişim.", "Total percentage change since a chosen start period."),
      "(Iₜ / I₀ − 1) × 100", t("Bir yılın tamamı için başlangıç önceki yılın Aralık ayı olmalıdır.", "For a full year, start from the previous December."),
      t("Ne hesaplayalım? → Birikimli %", "What to calculate? → Cumulative %")],
    ["puan", G.oran, t("Yüzde puan", "Percentage point"),
      t("İki yüzde oran arasındaki aritmetik fark. %30'dan %33'e çıkış 3 yüzde puan, yüzde olarak %10 artıştır.", "The arithmetic difference between two rates. A move from 30% to 33% is 3 percentage points, or a 10% increase."),
      t("fark = oran₂ − oran₁", "difference = rate₂ − rate₁"), t("Oranların farkını yazarken “puan” kullan.", "Use “points” for differences between rates."),
      t("Kartlar, iki dönem karşılaştırması", "Cards, two-period comparison")],
    ["baz", G.oran, t("Baz etkisi", "Base effect"),
      t("Yıllık orandaki değişimin, bir yıl önceki ayın hesaptan çıkmasından kaynaklanan kısmı. Araç mekanik bir ayrıştırma kullanır.", "The part of the change in the annual rate caused by the month a year ago dropping out. The tool uses a mechanical decomposition."),
      "A = 100 × (Iₜ₋₁ / Iₜ₋₁₂ − 1) · " + t("baz = A − Yₜ₋₁ · cari = Yₜ − A", "base = A − Yₜ₋₁ · current = Yₜ − A"),
      t("Baz ve cari etkinin toplamı yıllık orandaki puan farkına eşittir. Baz ayındaki olağan hareketi tahmin etmez.", "Base plus current equals the change in the annual rate. It does not estimate the normal movement in the base month."),
      t("Analiz → Baz etkisi", "Analysis → Base effect")],
    ["reel", G.reel, t("Reel değer (deflate etme)", "Real value (deflating)"),
      t("Nominal tutarın fiyat endeksiyle seçilen dönemin fiyatlarına çevrilmesi.", "Converting a nominal amount to the prices of a chosen period with a price index."),
      "Rₜ = Nₜ × P_B / Pₜ", t("Baz dönem seçimi düzeyi değiştirir; “2025 ortalama fiyatlarıyla” ile “Kasım 2026 fiyatlarıyla” farklı sayılar verir.", "The base period changes the level: “2025 average prices” and “November 2026 prices” give different numbers."),
      t("Ne hesaplayalım? → Reel değer", "What to calculate? → Real value")],
    ["reelfaiz", G.reel, t("Reel faiz (Fisher)", "Real interest rate (Fisher)"),
      t("Nominal getirinin aynı dönemdeki enflasyondan arındırılmış hâli.", "Nominal return adjusted for inflation over the same period."),
      "r = (i − π) / (1 + π/100)", t("Beklenen enflasyonla hesaplanan sonuç bir varsayıma dayanır; i − π yaklaşımı yüksek enflasyonda yanıltır.", "With expected inflation the result is conditional; the i − π shortcut misleads when inflation is high."),
      t("Analiz → Reel faiz", "Analysis → Real interest")],
    ["reelucret", G.reel, t("Reel ücret değişimi", "Real wage change"),
      t("İki dönemdeki ücretin, fiyat artışı hesaba katıldıktan sonraki değişimi.", "Change in a wage between two periods after accounting for price growth."),
      "E = W₀ × I₁ / I₀ · " + t("reel = 100 × (W₁ / E − 1)", "real = 100 × (W₁ / E − 1)"), t("İki ücret aynı tanımda (net ya da brüt) olmalıdır.", "Both wages must use the same definition (net or gross)."),
      t("Analiz → Reel ücret", "Analysis → Real wage")],
    ["yayilim", G.reel, t("Fiyat artışı yayılımı", "Price increase diffusion"),
      t("13 ana harcama grubundan bir önceki aya göre fiyatı artanların payı. Gruplar eşit sayılır; resmî bir TÜİK göstergesi değildir.", "Share of the 13 main groups with a monthly price rise. Groups count equally; not an official TurkStat indicator."),
      t("artan grup sayısı / 13 × 100", "rising groups / 13 × 100"), t("Yüksek pay, fiyat artışının birkaç kaleme sıkışmadığını gösterir.", "A high share means increases are not confined to a few items."),
      t("Analiz → Yayılım", "Analysis → Diffusion")],
    ["bazdegis", G.seri, t("Baz değiştirme", "Rebasing"),
      t("Endeksin seçilen bir dönemin ya da yılın ortalamasının 100 olacağı biçimde ölçeklenmesi. TÜİK'in 2025=100 geçişi bu yöntemle yapılır.", "Scaling an index so that a chosen period or year average equals 100. TurkStat's switch to 2025=100 uses this method."),
      "I′ₜ = Iₜ / B × 100", t("Değişim oranlarını değiştirmez, yalnız düzeyi taşır.", "It leaves rates of change unchanged and only shifts the level."),
      t("Ne hesaplayalım? → Baz değiştir", "What to calculate? → Rebase")],
    ["baglama", G.seri, t("Zincirleme bağlama", "Chain-linking (splicing)"),
      t("Eski ve yeni bazlı iki seriyi ortak bir dönemdeki oranla tek seri hâline getirme.", "Joining an old and a new base series with their ratio in a common period."),
      "k = Yeni(R) / Eski(R) · " + t("geçişten önce Eski × k", "before the switch: Old × k"), t("Geçiş ayındaki sıçramayı kontrol et; araç büyük sıçramada uyarır.", "Check the jump at the switch; the tool warns about large jumps."),
      t("Ne hesaplayalım? → İki seriyi bağla", "What to calculate? → Splice two series")],
    ["hareketli", G.seri, t("Hareketli ortalama", "Moving average"),
      t("Son k dönemin aritmetik ortalaması; geriye dönüktür.", "Arithmetic mean of the last k periods, backward-looking."),
      "ort(Xₜ₋ₖ₊₁ … Xₜ)", t("Dönüm noktalarını yaklaşık (k−1)/2 dönem gecikmeli gösterir.", "It shows turning points about (k−1)/2 periods late."),
      t("Ne hesaplayalım? → Hareketli ortalama", "What to calculate? → Moving average")],
    ["zincirhacim", G.seri, t("Zincirlenmiş hacim (GSYH)", "Chain-linked volume (GDP)"),
      t("Önceki yıl fiyatlarıyla hesaplanıp zincirlenen reel GSYH ve harcama bileşenleri. Araç TÜİK'in yayımladığı yıllık büyüme oranlarını kullanır.", "Real GDP and expenditure components at previous-year prices, chain-linked. The tool uses TurkStat's published annual growth rates."),
      "", t("Zincirlenmiş hacimde bileşenler toplanarak GSYH'ye ulaşılmaz.", "Chain-linked components do not add up to GDP."),
      t("Genel bakış, Makro görünüm, Karşılaştırma", "Overview, Macro view, Comparison")],
    ["korelasyon", G.ist, t("Pearson korelasyonu", "Pearson correlation"),
      t("İki serinin doğrusal birlikte hareketinin −1 ile 1 arasındaki ölçüsü. Her çift yalnız ortak dolu dönemleri kullanır.", "A measure from −1 to 1 of linear co-movement between two series, using only periods where both are filled."),
      "r = Σ(x−x̄)(y−ȳ) / √(Σ(x−x̄)² · Σ(y−ȳ)²)", t("Nedensellik göstermez. Düzeylerde ortak eğilim r'yi şişirir; değişim oranlarıyla da bak.", "It is not causation. Shared trends inflate r in levels; check rates of change too."),
      t("Analiz → İstatistik → Korelasyon", "Analysis → Statistics → Correlation")],
    ["gecikme", G.ist, t("Gecikmeli korelasyon", "Lagged correlation"),
      t("X'in bugünkü değeri ile Y'nin k dönem sonraki değeri arasındaki korelasyon.", "Correlation between X now and Y k periods later."),
      "r(Xₜ, Yₜ₊ₖ)", t("Pozitif k'de X önce gelir. En yüksek r tek başına öncü gösterge kanıtı değildir.", "With positive k, X leads. The highest r alone is no proof of a leading indicator."),
      t("Korelasyon matrisinde bir hücre seç", "Pick a cell in the correlation matrix")],
    ["ss", G.ist, t("Standart sapma (oynaklık)", "Standard deviation (volatility)"),
      t("Değerlerin ortalama etrafındaki dağılımı. Araç son k dönem üzerinden örneklem standart sapmasını hesaplar.", "Dispersion around the mean. The tool computes the sample standard deviation over the last k periods."),
      "s = √(Σ(x − x̄)² / (k − 1))", t("Ortalama ± bir standart sapma bandı güven aralığı değildir.", "The mean ± one standard deviation band is not a confidence interval."),
      t("Analiz → İstatistik → Standart sapma", "Analysis → Statistics → Standard deviation")],
    ["cagr", G.ist, t("Bileşik yıllık büyüme", "Compound annual growth rate"),
      t("İki uç değer arasındaki toplam değişimin yıllık ortalama karşılığı.", "The annualised equivalent of the total change between two endpoints."),
      "100 × [(son / ilk)^(m / n) − 1] · " + t("m: aylıkta 12, çeyreklikte 4", "m: 12 monthly, 4 quarterly"), t("Ara değerleri kullanmaz; uç dönemlerin seçimine duyarlıdır.", "It ignores intermediate values and depends on the chosen endpoints."),
      t("Analiz → İstatistik → Büyüme", "Analysis → Statistics → Growth")],
    ["mevsim", G.ist, t("Mevsim profili", "Seasonal profile"),
      t("Aynı takvim ayına ya da çeyreğine ait değerlerin yıllar içindeki ortalaması, medyanı ve aralığı.", "Mean, median and range of values for the same calendar month or quarter across years."),
      "", t("Seriyi arındırmaz; eğilim ve eksik yıllar karşılaştırmayı etkiler.", "It does not adjust the series; trend and missing years affect the comparison."),
      t("Analiz → İstatistik → Mevsim profili", "Analysis → Statistics → Seasonal profile")],
    ["medyan", G.ist, t("Medyan", "Median"),
      t("Sıralanmış değerlerin ortasındaki değer. 13 grupta yedinci sıradaki orandır.", "The middle value of sorted data; with 13 groups, the seventh rate."),
      "", t("Uç değerlerden ortalamaya göre daha az etkilenir.", "Less affected by extreme values than the mean."),
      t("Enflasyon görünümü → Grup medyanı", "Inflation view → Group median")],
    ["ekk", G.eko, t("EKK regresyonu (OLS)", "OLS regression"),
      t("Bağımlı değişkeni sabit terim ve bir ila üç açıklayıcıyla, kare artıkların toplamını en aza indirerek açıklayan doğrusal model.", "A linear model explaining the dependent variable with a constant and one to three regressors by minimising the sum of squared residuals."),
      "β̂ = (X′X)⁻¹X′y", t("Katsayı, öteki değişkenler sabitken ortalama ilişkiyi verir; nedensellik değildir.", "A coefficient is the average association holding others fixed, not causation."),
      t("Karşılaştırma → Ekonometri → EKK", "Comparison → Econometrics → OLS")],
    ["r2", G.eko, t("R² ve düzeltilmiş R²", "R² and adjusted R²"),
      t("Modelin bağımlı değişkendeki değişimi açıklama payı. Düzeltilmiş R² açıklayıcı sayısını cezalandırır.", "Share of the variation in the dependent variable explained by the model. Adjusted R² penalises extra regressors."),
      "R² = 1 − SSE/SST · R̄² = 1 − (1 − R²)(n − 1)/(n − k)", t("Trendli düzeylerde yüksek R² sahte ilişkiye işaret edebilir.", "A high R² in trending levels can signal a spurious relationship."),
      t("Ekonometri sonuç tablosu", "Econometrics results table")],
    ["sh", G.eko, t("Standart hata seçenekleri (klasik, HC1, Newey–West)", "Standard errors (classical, HC1, Newey–West)"),
      t("Katsayı belirsizliğinin hesap yolu. HC1 değişen varyansa, Newey–West ayrıca otokorelasyona karşı sağlamdır.", "How coefficient uncertainty is estimated. HC1 is robust to heteroskedasticity; Newey–West also to autocorrelation."),
      t("HC1: n/(n−k) × Σ(Aᵢₜuₜ)² · NW ağırlığı 1 − j/(L+1)", "HC1: n/(n−k) × Σ(Aᵢₜuₜ)² · NW weight 1 − j/(L+1)"), t("Zaman serisinde artıklar ilişkiliyse klasik hata belirsizliği küçük gösterir.", "With correlated residuals, classical errors understate uncertainty."),
      t("Ekonometri → Standart hata", "Econometrics → Standard error")],
    ["dw", G.eko, t("Durbin–Watson", "Durbin–Watson"),
      t("Ardışık artıklar arasındaki birinci derece ilişkinin göstergesi; 0 ile 4 arasındadır, 2 civarı ilişki yok demektir.", "Indicator of first-order correlation in residuals, between 0 and 4; around 2 means none."),
      "DW = Σ(Δuₜ)² / Σuₜ²", t("Araç bunu tanısal uyarı olarak verir, kritik değer testi yapmaz.", "The tool reports it as a diagnostic warning, not a critical-value test."),
      t("Ekonometri sonuç tablosu", "Econometrics results table")],
    ["adf", G.eko, t("ADF birim kök testi", "ADF unit root test"),
      t("Serinin birim kök taşıyıp taşımadığını sınar. H₀: birim kök var (durağan değil).", "Tests whether a series has a unit root. H₀: unit root (non-stationary)."),
      "Δyₜ = α (+ βt) + γ yₜ₋₁ + Σ δᵢ Δyₜ₋ᵢ + εₜ", t("İstatistik kritik değerden küçükse H₀ reddedilir. Reddedilememesi birim kökü kanıtlamaz; KPSS ile birlikte oku.", "Reject H₀ if the statistic is below the critical value. Failing to reject does not prove a unit root; read it with KPSS."),
      t("Ekonometri → Durağanlık", "Econometrics → Stationarity")],
    ["kpss", G.eko, t("KPSS durağanlık testi", "KPSS stationarity test"),
      t("ADF'nin tersine H₀ durağanlıktır (sabit ya da doğrusal trend etrafında).", "Unlike ADF, H₀ is stationarity (around a constant or linear trend)."),
      "η = Σ Sₜ² / (n² · σ̂²_LR)", t("İstatistik kritik değerden büyükse durağanlık reddedilir. Yapısal kırılma testleri yapılmaz.", "Reject stationarity if the statistic exceeds the critical value. No structural break test is run."),
      t("Ekonometri → Durağanlık", "Econometrics → Stationarity")],
  ].map(([id, grup, terim, tanim, formul, oku, yer]) => ({ id, grup, terim, tanim, formul, oku, yer }));
}

export function sozlukKur() {
  const $ = id => el("sozluk" + id), liste = sozluk();
  const bulten = t("Gömülü veriler TÜİK'in ", "Embedded data come from TurkStat's ") + tarih(BULTEN.tufe.donem, true) + t(" bültenlerinden (TÜFE sayı ", " releases (CPI no. ") + BULTEN.tufe.no + t("). Formüllerin tamamı ve doğrulama sonuçları YONTEM.md dosyasındadır.", "). Full formulas and verification results are in YONTEM.md.");
  function ciz() {
    const q = $("Ara").value.trim().toLocaleLowerCase(t("tr-TR", "en-GB"));
    const bulunan = liste.filter(k => !q || [k.terim, k.tanim, k.formul, k.oku].join(" ").toLocaleLowerCase(t("tr-TR", "en-GB")).includes(q));
    const gruplar = [...new Set(bulunan.map(k => k.grup))];
    $("Liste").innerHTML = gruplar.map(gr => `<h3>${kac(gr)}</h3>` + bulunan.filter(k => k.grup === gr).map(k => `<article id="terim-${k.id}">
      <h4>${kac(k.terim)}</h4><p>${kac(k.tanim)}</p>${k.formul ? `<code>${kac(k.formul)}</code>` : ""}
      <p><b>${t("Nasıl okunur:", "How to read:")}</b> ${kac(k.oku)}</p><small>${t("Araçta:", "In the tool:")} ${kac(k.yer)}</small></article>`).join("")).join("")
      || `<p>${t("Eşleşen terim yok. Daha kısa bir sözcük dene.", "No matching term. Try a shorter word.")}</p>`;
    $("Sayi").textContent = bulunan.length + " / " + liste.length + t(" terim", " terms");
  }
  $("Not").textContent = bulten;
  $("Ara").oninput = ciz;
  el("btnSoz").onclick = () => { $("Ara").value = ""; ciz(); $("").showModal(); $("Ara").focus(); };
  $("Kapat").onclick = () => $("").close();
  ciz();
}
