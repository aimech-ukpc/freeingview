# TFA Manifestosu

> Bir yazılımcı olmayan tasarımcının, yapay zekâyla birlikte bir haftada bir ürün kurarken vardığı ilkeler.
> 3–9 Aralık 2026 · "Kendi TradingView'umu yapmak istiyorum" cümlesinden, giriş sistemi, AI asistanı, yönetim paneli ve lansman listesi olan bir ürüne.

---

## Neden

Grafik ekranları fiyatı gösterir ama fiyatı neyin hareket ettirdiğini göstermez. Bekleyen büyük emirler, agresif alıcı ile satıcının itişmesi, açılan ve kapanan pozisyonlar, büyük resmin yönü: hepsi ya ayrı bir üründe, ya İngilizce, ya masaüstünde, ya da ücretli.

TFA'nın sözü basit: **mumun arkasında ne olduğunu, herkes için, Türkçe ve telefonda göstermek.** "Trading for All" adındaki *All* süs değil, ürünün tanımı.

---

## İlkeler

### 1. Sinyal vermeyiz, ölçeriz.
"Al" ya da "sat" demeyiz; hedef, stop ya da "fırsat" söylemeyiz. Ne olduğunu rakamla gösterir, ne anlama gelebileceğini açıklarız. Her geçmiş istatistiğinin yanında aynı cümle durur: *Geçmiş, geleceğin garantisi değildir.*
Bu bir yasal kaçış yolu değil, bir duruş. Kararı veren kullanıcıdır; biz onun daha iyi görmesini sağlarız.

### 2. Ham veriye kendimiz dokunuruz.
Veri borsadan doğrudan kullanıcının cihazına gelir; hesabı orada kendi motorumuzla yaparız. Grafik kütüphanesi kiralamayız, veri satıcısına bağlanmayız. Bağımsızlık hem maliyeti sıfıra yaklaştırır hem de bize kimsenin göstermediğini gösterme özgürlüğü verir.

### 3. TradingView'un kopyası olmayız.
"Dümdüz TradingView olmamalıyız" cümlesi her tasarım kararının ölçüsü oldu. Isı haritası, baskı mumu, hayalet mumlar, üst zamanın gölge mumları, durum halkaları bu soruyla doğdu: *Başka hiçbir grafikte olmayan ama bir trader'a gerçekten yarayan ne?*

### 4. Önce telefon.
Kullanıcımız da, ürünü kuran da çoğunlukla telefonda. Her ekran önce 390 piksel genişlikte doğru olmak zorunda. Masaüstü, telefon düzeninin büyütülmüşü değil, ayrı bir kompozisyon.

### 5. Aynı anda görünür ama az yer kaplar.
Kaydırarak gezilen "hikâye" denemesini reddettik: bağlam kopuyor. Sonuç sekmeli tek alt panel, tek satırlık durum şeridi, dokununca açılan kartlar oldu. Bilgiyi saklamak değil, sıkıştırmak.

### 6. Kalabalığı fark edince durur, sadeleştiririz.
"Arayüz çok şişti" cümlesi bir özelliğin değil, yönün eleştirisiydi. Özellik eklemek kolay; asıl iş her yeni özellikten sonra ekranın hâlâ okunabilir olup olmadığını sormak. Ama sadeleştirme de sorgusuz kabul edilmez: on maddelik bir sadeleştirme denemesi, ürünün kimliğini sildiği için arşive gitti.

### 7. Küçük adım, hemen canlı.
Ağır spesifikasyon yazmadık. Her istek birkaç saat içinde canlı adrese çıktı ve telefonda denendi. 7 günde 80'i aşkın yayın. Hata ucuz, çünkü geri dönmek de bir push uzaklıkta.

### 8. Önce klonla, sonra karar ver.
Büyük tasarım değişiklikleri ana ekranda değil, ayrı bir deneme sayfasında yapıldı (`halkalar.html`, `hikaye.html`, `yeni.html`, `deneme.html`). Beğenilen ana ekrana taşındı, eskisi `app-v1` olarak saklandı. Reddedilen de silinmedi, arşive kondu. Denemek özgür; ana ekran korunur.

### 9. Soruyla ilerleriz.
Belirsiz bir istekte önce iki üç kısa soru sorduk: kime, hangi zaman diliminde, hangi acıyı çözmek için, hangi dille. Cevaplar ürünün iskeletini kurdu: Türk bireysel trader, gün içi, kripto vadeli, giriş anı, stop ve hedef, ani hareketler.

### 10. Yapay zekâ ekranı ele geçirmez.
AI asistanı ekranı doğrudan değiştirmez. Sadece tanımlı eylemlerden bir liste önerir; uygulama her birini doğrular, uygular, gösterir ve **tek dokunuşla geri alınabilir** tutar. Model "şu an ne oluyor?" sorusuna yalnızca ekrandaki rakamlarla cevap verir, rakam uydurmaz.

### 11. Anahtar kullanıcıda değil, kasada.
Gizli anahtarlar repoya, tarayıcıya ya da sohbete girmez. Herkese açık olabilecek değer ile olamayacak olan baştan ayrıldı. Kota sunucuda sayılır; kullanıcı kendi planını değiştiremez.

### 12. Kullanıcının verisi kullanıcınındır.
Grafik girişsiz çalışır. Giriş yapan kendi verisini indirebilir, hesabını tek adımda silebilir. AI mesajlarının içeriği saklanmaz. KVKK sonradan eklenen bir yama değil, ilk hesap sayfasında vardı.

### 13. Ücretsiz olan gerçekten ücretsizdir.
Grafik, çizim ve fiyat alarmları sınırsız ve ücretsiz. Para yalnızca gerçekten maliyeti olan şeyden alınır: AI ve 7/24 çalışan sunucu. Reklam yok.

### 14. Dürüst ölçüm, dürüst istatistik.
Beş örnekten sonuç çıkarmayız; hayaletler beş, istatistik otuz andan gelir. Geçmişe bakarken geleceği sızdırmayız: üst zaman durumu, o an nasıl göründüyse öyle hesaplanır. Bir oranı tek başına vermeyiz; "tüm mumlarda" karşılaştırmasıyla veririz.

### 15. Erişilebilir ama karakterli.
Dokunma hedefi en az 44 piksel, görünür odak halkası, yeterli kontrast, hareket azaltma tercihine saygı. Bu kurallar marka kimliğini köreltmez: derin gece zemini, elektrik moru, camgöbeği; yeşil ve kırmızı yalnızca piyasa yönü için.

### 16. Araçlar değişir, ilke kalır.
Bu hafta bir tasarım modeli (Juice) çıktı; kopyalamadık, fikirlerini aldık. Ücretsiz bir AI modeliyle başladık, bir model zincirine geçtik. Sunucusuz başladık, gerektiğinde sunucuya geçiyoruz. Her yeni araç aynı soruyla tartılır: *İlkelere hizmet ediyor mu?*

---

## Nasıl çalıştık

| Rol | Kim | Ne yapar |
|---|---|---|
| Ürün sahibi | Utku | Neyin, kimin için, neden yapılacağına karar verir; telefonda dener; "beğenmedim" der |
| Yapımcı | Claude | Soruları sorar, seçenekleri gösterir, kodu yazar, test eder, yayınlar, kısa anlatır |
| Hakem | Telefon ekranı | Her şeyin son testi: 390 piksel, başparmak, gerçek kullanım |

**Döngü:** istek → kısa soru → deneme (gerekirse klonda) → canlıya çıkış → telefonda deneme → tek cümlelik geri bildirim → düzeltme.

**Hafıza:** Konuşma uzayınca bağlam kaybolur; bu yüzden karar ve durum her zaman dosyada yaşar. `HANDOFF.md` teknik durumu, `tfa-urun-ozeti.md` ürünü, `lansman.md` açıkları, bu manifesto da ilkeleri taşır. Yeni bir oturum sohbetten değil, bu dosyalardan başlar.

---

## Reddettiklerimiz ve nedeni

| Reddedilen | Neden |
|---|---|
| Al/sat sinyali | Hem SPK riski hem duruşumuza aykırı |
| Kaydırarak gezilen dikey "hikâye" ekranı | Grafikle çalışırken bağlamı koparıyordu; anlatıcı yetersizdi |
| Noktaya dokunarak çizim | Parmak noktayı örtüyordu; sürükleyerek, imleci parmağın üstünde tutan çizime geçtik |
| Her şeyi aynı anda gösteren panel yığını | Telefonda grafiğe yer kalmıyordu |
| Aşırı sadeleştirme | Ürünün kimliği olan katmanları siliyordu |
| Mağaza uygulaması (şimdilik) | Web, anında güncelleme ve sıfır maliyet sağlıyor; gerektiğinde aynı kod kabuğa sarılır |
| Reklam | Kullanıcının dikkatini satmayız |
| Kullanıcıdan AI anahtarı istemek | Herkes için değil; anahtar bizde, kota bizde |

---

## Bir hafta, kısaca

| Gün | Ne oldu |
|---|---|
| 3 Ara | İlk HTML grafik; GitHub Pages; kütüphanesiz kendi grafik motorumuz; ısı haritası |
| 4 Ara | Baskı mumu, röntgen, koni, pozisyon akışı; adı konuldu: **TFA**; PWA; durum halkaları, hayalet mumlar, üst zaman |
| 5 Ara | AI ile ekran düzenleme; tanıtım sayfası; Supabase ile giriş, kota, senkron; yeni marka ve ekran; hesap ve yönetim paneli |
| 6–7 Ara | Model zinciri, alarmlar, Pro fiyatı (299 ₺/ay), reklamsız iş modeli, lansman kontrol listesi |
| 8–9 Ara | Açık tespiti, sadeleştirme denemesi ve reddi, sunucu mimarisi, devir notu |

---

## Son söz

Bu ürün, kod yazamayan birinin kendi ihtiyacından doğdu ve kodu bilmeden, ne istediğini bilerek kuruldu. TFA'nın asıl iddiası da bu: **araç herkesin elindeyse, fark ne istediğini bilmekte ve ölçerken dürüst kalmaktadır.**

*Mumun arkasında ne olduğunu gör.*
