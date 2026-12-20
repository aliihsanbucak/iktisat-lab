# Görev: Seri Atölyesi'nin yöntem denetimi (ikinci görüş)

Sen bir iktisatçı/istatistikçi hakemsin. Aşağıdaki aracı yazanlar değilsin; iddialarına güvenme. Amaç yöntem hatası ve abartılı iddia BULMAK.

Araç: Ekonomistler için tarayıcıda çalışan çevrimdışı bir zaman serisi aracı. TÜİK'in TÜFE tanımlarıyla oran hesaplar, reel değer, baz değiştirme, seri bağlama yapar.

Aşağıda iki dosya var: `YONTEM.md` (yöntem ve doğrulama belgesi) ve `src/cekirdek.js` (hesap kodu). Bunları oku ve şunları değerlendir:

1. **Formüller TÜİK tanımıyla birebir mi?** Aylık, yıllık, önceki yılın Aralık ayına göre, 12 aylık ortalamalara göre % değişim; birikimli değişim. Özellikle 12 aylık ortalama değişimin tanımı ve gereken ay sayısı.
2. **Baz değiştirme ve bağlama (zincirleme):** Oran yöntemiyle bağlama doğru mu, katsayının yönü doğru mu? Bağlamada "oranlar korunur" iddiası hangi oranlar için doğru, hangileri için değil (ör. bağlama noktasından önceki ve sonraki ay arasındaki aylık değişim)? Yıl ortalamasıyla bağlama ile tek ayla bağlama arasındaki fark doğru anlatılmış mı?
3. **Reel değer:** Nominal × P_baz / P_t formülü ve baz seçimi (son ay, yıl ortalaması, tek ay) doğru ve açık mı? Kullanıcıyı yanıltabilecek bir durum var mı (ör. aylık akım ile stok değişken farkı, yıllık veriyle aylık endeks)?
4. **Yuvarlama:** "yarım sıfırdan uzağa, 2 ondalık" TÜİK uygulamasıyla uyumlu mu? Yayınlanan yuvarlanmış endeksten oran hesaplamanın sınırları belgelenmiş mi?
5. **Doğrulama iddiaları:** YONTEM.md'deki doğrulama sonuçları ve açıklanan istisnalar (Nisan 2012, Ocak-Şubat 2005, Şubat 2006 tutarsızlığı) mantıklı ve dürüst anlatılmış mı? Abartı var mı ("doğrulandı" denip aslında sınanmayan bir şey)?
6. **Eksik uyarılar:** Bir ekonomistin bu aracı kullanırken düşebileceği, belgede uyarılmamış tuzaklar (mevsimsellik, çeyreklik/yıllık veri, kırılmalı seriler, EVDS'nin farklı tanımları vb.). Bunlar sonraki adımda yazılacak "Sınırlar" sayfasına girecek.

Kod çalıştırma; yalnız oku ve akıl yürüt. Her bulgu için: ilgili satır/bölüm, sorun, neden önemli, öneri. Emin olmadığın yerde "emin değilim" de.

Çıktı (Türkçe):
## Yöntem bulguları (ciddiyet: kritik / önemli / küçük)
## Belgede abartılı ya da eksik iddialar
## "Sınırlar" sayfası için önerilen maddeler
