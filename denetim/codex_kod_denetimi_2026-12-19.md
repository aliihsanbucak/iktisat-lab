Dosya yazmadım. **9 bulgu doğruladım: 7 önemli, 2 küçük.** Mevcut 41 testin tamamı geçti.

Aşağıdaki doğrulama ifadeleri `node --input-type=module` ile stdin’den çalıştırıldı. `c`, `src/cekirdek.js`; `g`, `src/grafik.js` modülüdür. Arayüz kontrollerinde gerçek kaynak kodu `node:vm` içinde küçük bir DOM taklidiyle çalıştırıldı.

## Bulgular

### [Ciddiyet: önemli] Birbirine yakın değerler grafik üretimini kilitliyor

- **Yer:** [src/grafik.js:34](<src/grafik.js:34>)
- **Girdi:** `yEkseni(100, 100.00000000000001)`.
- **Beklenen:** Sonlu sayıda eksen işareti üretilmesi.
- **Gerçek:** `v += adim`, kayan nokta hassasiyeti yüzünden `v` değerini değiştirmiyor; döngü bitmiyor. `yEkseni(1e16, 1e16+2)` de aynı sonucu verdi.
- **Nasıl doğrulandı:** Çağrı ayrı Node sürecinde `spawnSync(..., {timeout:1500})` ile çalıştırıldı; iki deneme de `ETIMEDOUT` ile sonlandırıldı.
- **Öneri:** İşaretleri sınırlı bir tamsayı döngüsüyle üretin; adımın temsil edilebilir büyüklükte olduğunu denetleyin.

### [Ciddiyet: önemli] Karışık ondalık biçimleri uyarısız yanlış okunuyor

- **Yer:** [src/cekirdek.js:300](<src/cekirdek.js:300>), sayı dönüştürme satırı 229.
- **Girdi:** `Tarih;A\n2024-01;3.596523\n2024-02;4,25`
- **Beklenen:** `3.596523` ve `4.25` veya biçim çelişkisi uyarısı.
- **Gerçek:** `3596523` ve `4.25`; `uyarilar: []`. İlk değer **bir milyon kat büyüyor**.
- **Nasıl doğrulandı:** `console.log(c.tabloOku('Tarih;A\n2024-01;3.596523\n2024-02;4,25'))`
- **Öneri:** Çelişen sütun biçimlerini belirleyip uyarın; ondalık olabilecek noktaları sessizce silmeyin.

### [Ciddiyet: önemli] Hatalı binlik gruplaması geçerli sayıya dönüştürülüyor

- **Yer:** [src/cekirdek.js:229](<src/cekirdek.js:229>)
- **Girdi:** `"1.2.3"`, `"1,2,3"`, `"1,23.45"`.
- **Beklenen:** Geçersiz biçim nedeniyle `null` veya açık hata.
- **Gerçek:** Sırasıyla `123`, `123`, `123.45`.
- **Nasıl doğrulandı:** `for (const s of ['1.2.3','1,2,3','1,23.45']) console.log(s,c.sayiCoz(s));`
- **Öneri:** Binlik ayırıcılarını kaldırmadan önce grupların üçer haneli olduğunu doğrulayın.

### [Ciddiyet: önemli] Tırnaklı CSV başlıkları sütunları kaydırıyor

- **Yer:** [src/cekirdek.js:313](<src/cekirdek.js:313>)
- **Girdi:** `Tarih,"A,B",C\n2024-01,10,20`
- **Beklenen:** İki seri: `A,B = 10`, `C = 20`.
- **Gerçek:** Üç seri: `"A = 10`, `B" = 20`, `C = null`; **uyarı yok**. Tırnak içindeki virgül sütun ayırıcı sayılıyor.
- **Nasıl doğrulandı:** `console.log(c.tabloOku('Tarih,"A,B",C\n2024-01,10,20'))`
- **Öneri:** Tırnakları ve kaçırılmış çift tırnakları anlayan CSV ayrıştırması kullanın; satırların sütun sayısını denetleyin.

### [Ciddiyet: önemli] Sırasız girdide reel hesabın “son ayı” yanlış seçiliyor

- **Yer:** [src/arayuz.js:170](<src/arayuz.js:170>); seçenek etiketi satır 123.
- **Girdi:** Ocak nominal değeri `100`; fiyat serisi bu sırada: Mart `120`, Ocak `100`, Şubat `110`. Baz seçimi: “Fiyat endeksinin son ayı”.
- **Beklenen:** Mart fiyatlarıyla reel değer `120`.
- **Gerçek:** Şubat baz alınıyor ve sonuç `110`; işlem “Grafiğe eklendi” mesajıyla tamamlanıyor.
- **Nasıl doğrulandı:** VM içinde bu serilerle `parametreleriKur(); hesapla()` çalıştırıldı; eklenen serinin değeri ve alt başlığı kontrol edildi.
- **Öneri:** Son dönemi dizinin son elemanından değil, en büyük dönemden bulun. Birikimli değişimin varsayılan başlangıcı da benzer şekilde giriş sırasına bağlı.

### [Ciddiyet: önemli] CSV ve pano çıktısında formül enjeksiyonu engellenmiyor

- **Yer:** [src/arayuz.js:431](<src/arayuz.js:431>), kaynak satırı 435.
- **Girdi:** Kaynak metni `=1+1`; seri adı `=1+1+N("(TL)")`, birim `TL`.
- **Beklenen:** Metin hücrelerinin hesap tablosunda formül olarak yorumlanmasını engelleyen çıktı.
- **Gerçek:** İki ifade de çıktıda baştaki `=` korunarak yazılıyor. Kaynak hücresi doğrudan `=1+1`.
- **Nasıl doğrulandı:** Kaynaktaki gerçek `tabloMetni` fonksiyonu bellekte çalıştırıldı: `tabloMetni(';',true)`. Aynı fonksiyon pano çıktısında da kullanılıyor.
- **Öneri:** Metin hücrelerinde formül başlangıçlarını güvenli metne dönüştürün ve CSV tırnaklamasını uygulayın. Excel’de fiilî formül çalışması ayrıca sınanmadı; korumasız çıktı doğrulandı.

### [Ciddiyet: önemli] Sıfır referans endeksi sonuçları sıfırlıyor

- **Yer:** [src/cekirdek.js:143](<src/cekirdek.js:143>), zincirleme kontrolü satır 173.
- **Girdi:** Reel hesapta nominal `100`, güncel fiyat endeksi `200`, baz fiyat endeksi `0`.
- **Beklenen:** Geçersiz fiyat endeksi nedeniyle açık hata.
- **Gerçek:** Reel değer `0`. Zincirlemede de yeni referans değeri `0` olursa katsayı `0` oluyor ve geçmiş seri sıfırlanıyor.
- **Nasıl doğrulandı:**
  ```js
  c.reelDeger(
    [{donem:'2024-02',deger:100}],
    [{donem:'2024-01',deger:0},{donem:'2024-02',deger:200}],
    {donem:'2024-01'}
  )
  ```
  Zincirleme denemesinde eski seri `100,110`, ortak aydaki yeni değer `0` kullanıldı; çıktı `0,0`.
- **Öneri:** Fiyat ve baz endeksleri için pozitiflik kontrolü uygulayın; geçersiz referansı açıkça reddedin.

### [Ciddiyet: küçük] Sayısal taşma kabul edilip CSV çıktısını bozuyor

- **Yer:** [src/cekirdek.js:231](<src/cekirdek.js:231>); dışa aktarmada satır 430.
- **Girdi:** `Tarih;A\n2024-01;1e309`
- **Beklenen:** Sonlu olmayan sayı reddedilmeli ve uyarılmalı.
- **Gerçek:** Değer `Infinity`, uyarılar boş. CSV üretimi `TypeError: Cannot read properties of null (reading 'toFixed')` hatası veriyor.
- **Nasıl doğrulandı:** `c.tabloOku(...)` sonucu gerçek `tabloMetni(';',true)` fonksiyonuna verildi.
- **Öneri:** `Number(s)` sonrasında `Number.isFinite` kontrolü yapın; dışa aktarma katmanını da geçersiz değerlere karşı koruyun.

### [Ciddiyet: küçük] Küçük sayılarda bütün eksen etiketleri sıfır oluyor

- **Yer:** [src/grafik.js:36](<src/grafik.js:36>)
- **Girdi:** Ocak `1e-8`, Şubat `2e-8`.
- **Beklenen:** Değerleri ayırt eden ondalık veya bilimsel gösterim.
- **Gerçek:** Eksen adımı `2e-9`, fakat gösterim basamağı `0`; altı y ekseni etiketi de `"0"`.
- **Nasıl doğrulandı:** `g.grafikCiz(...)` çıktısındaki `<text>` içerikleri incelendi.
- **Öneri:** Basamak sayısını bilimsel gösterimi de dikkate alarak hesaplayın; gerekirse eksene ölçek çarpanı ekleyin.

## Denetlenip sorunsuz bulunanlar

- **Mevcut testler:** `node --test test/` → **41/41 geçti**.
- **Resmî CSV karşılaştırması:** BigInt ile bağımsız tam ondalık hesapta 1.964 oran kontrol edildi. Çekirdek hesapla fark yok. Resmî oranlarla tek fark Nisan 2012 aylık: hesap `1,51`, CSV `1,52`.
- **Dönem eşleştirmesi:** Sırasız, eksik, null, sıfır ve negatif değer içeren serilerde **6.255 bağımsız kontrol** geçti.
- **Normal hesaplar:** Baz değiştirme, birikimli değişim, reel değer, pozitif referansla zincirleme, ortak dönem bulunmaması ve yinelenen dönem reddi bağımsız örneklerle geçti.
- **Yuvarlama:** `1.005 → 1.01`, `2.675 → 2.68`, `−0.125 → −0.13`.
- **Grafik:** Eksik ayda çizgi kesilmesi, eşit değerler, tek nokta ve negatif sütunların sıfır tabanı kontrolleri geçti.
- **Metin kaçışı:** Sınanan başlık, seri adı, kaynak, uyarı ve önizleme girdilerinde ham HTML/SVG öğesi enjeksiyonu görülmedi.

## Test kapsamı boşlukları

- Grafik testleri yakın değerlerde döngünün sonlanmasını ve çok küçük ölçeklerde etiketlerin ayırt edilebilirliğini sınamıyor.
- Ayrıştırma testlerinde karışık yerel biçimler, bozuk binlik grupları, tırnaklı CSV ve sütun sayısı uyuşmazlıkları eksik.
- Arayüzde sırasız verinin referans seçimine etkisi ve CSV/pano güvenliği test edilmiyor.
- Sıfır/negatif referans endeksleri ve taşan sayılar kapsam dışında.
- Tam tarayıcı akışı, PNG üretimi ve indirme davranışları bu denetimde çalıştırılmadı.