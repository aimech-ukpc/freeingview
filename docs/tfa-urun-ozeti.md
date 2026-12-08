# TFA — Trading for All · Ürün özeti

> Pazar araştırması oturumuna girdi olarak hazırlandı. Tarih: 5 Aralık 2026.
> Canlı adres: https://aimech-ukpc.github.io/freeingview/ · Uygulama: `app.html` · Repo: `aimech-ukpc/freeingview`

## 1. Tek cümlede

TFA, kripto vadeli işlemlerde gün içi işlem yapan Türk bireysel yatırımcılar için yapılmış bir web grafik uygulaması. Borsanın ham verisini doğrudan tarayıcıya çekiyor, hesaplamaları kendi grafik motoruyla yapıyor ve "mumun arkasında ne olduğunu" gösteriyor: emir duvarları, agresif alıcı/satıcı baskısı, açık pozisyon akışı, üst zaman uyumu, benzer geçmiş anlar. Kullanıcı ekranı bir AI asistanına yazarak da düzenleyebiliyor.

**Konumlandırma:** Sinyal vermez, ölçer ve açıklar. "Al/sat" demez. SPK riskini düşük tutmak için ürün dili bilinçli olarak böyle seçildi.

## 2. Hedef kullanıcı (kuruluş varsayımları)

| Varsayım | Değer |
|---|---|
| Kullanıcı | Türk bireysel yatırımcı |
| Piyasa | Kripto vadeli (Binance Futures ve Bybit Perp öncelikli, spot da var) |
| İşlem tarzı | Gün içi, 15 dk – 1 saat |
| Cihaz | Ağırlıklı olarak telefon |
| Çözülmek istenen sorunlar | Giriş anını yakalamak; stop ve hedef seviyesi belirlemek; ani hareketleri anlamak |
| Görsel beklenti | Yoğun ve profesyonel ama TradingView kopyası değil |

> Bu varsayımlar kurucunun kendi ihtiyacından çıktı ve henüz kullanıcıyla doğrulanmadı. Pazar araştırmasında doğrulanması gerekenlerin başında geliyor.

## 3. Ürün bugün ne yapıyor

### Veri ve altyapı
- **Kaynaklar:** Binance Spot, Binance Futures, Bybit Spot ve Bybit Perp'in herkese açık REST ve WebSocket verisi. Veri doğrudan kullanıcının tarayıcısına geliyor, TFA sunucusundan geçmiyor. Bu yüzden veri maliyeti sıfır.
- **Grafik motoru:** Kütüphane kullanılmadan, canvas üzerine sıfırdan yazıldı. TradingView kütüphanesine bağımlılık ya da lisans yok.
- **Kapsam:** Kripto pariteleri ve borsaların vadeli emtia kontratları (altın vb.). Pariteler listeden seçiliyor; favoriler, borsa sekmeleri ve emtia sekmesi var.
- **Cihaz:** Telefona "ana ekrana ekle" ile uygulama gibi kurulabiliyor (PWA).

### Grafiğin üstündeki katmanlar
| Özellik | Ne gösterir |
|---|---|
| **Isı haritası** | Emir defterinin zaman içindeki yoğunluğu. Bekleyen büyük emirler mumların arkasında parlak bantlar olarak görünür. |
| **Derinlik / duvarlar** | O anki büyük alış ve satış duvarları; yaklaşınca kaybolan "sahte" duvarlar olay akışına düşer. |
| **Baskı hacmi** | Hacim çubuğunun yeşil kısmı o mumdaki agresif alışların (taker buy), kırmızı kısmı agresif satışların payı. |
| **Hareket röntgeni** | Büyük işlemler baloncuk, likidasyonlar elmas olarak çizilir. Sert hareketlerde otomatik olay kartı oluşur (sessiz). |
| **Gelecek konisi** | ATR'ye göre normalize edilmiş geçmiş getirilerden 5/10/20 mumluk olasılık konisi ve bir seviyeye ulaşma oranı. |
| **Hayalet mumlar** | Şu ana en çok benzeyen 5 geçmiş an bulunur (fiyat şekli, baskı, oynaklık, aynı üst zaman durumu). Bu anlardan sonra fiyatın izlediği yollar son mumun sağına soluk çizilir. Özet istatistik en benzer 30 andan hesaplanır. |
| **Üst zaman (HTF)** | Bir üst zaman diliminin mumları arkada gölge olarak durur (15dk → 4s gibi). Üst zamanın EMA'ları ve önceki üst mumun tepe/dip/açılış seviyeleri de çizilir. |

### Alt paneller (telefonda sekmeli, masaüstünde alt alta)
- **Baskı:** Delta (agresif alıcı − satıcı) ve CVD; fiyatla uyumsuzluk işaretlenir.
- **Pozisyon** (Binance Futures): Açık pozisyon (OI) çizgisi fiyat ile OI'ye göre dört renkte. Fiyat↑ OI↑ yeni long, fiyat↑ OI↓ short kapanışı, fiyat↓ OI↑ yeni short, fiyat↓ OI↓ long kapanışı. Fonlama oranı ve büyük trader long/short oranı da burada.
- **Gösterge:** Kullanıcının (AI ile) eklediği osilatörler, örneğin RSI ya da MACD.
- **Nabız:** Saniyelik işlem hızı ve alış/satış dengesi.

### Özet katmanı: "Şu an"
- Durum halkaları ve 4 ölçü kartı:
  - **Rejim:** üst ve alt zaman uyumu, 9 durum (uyumlu yükseliş, yükselişte geri çekilme, düşüşte tepki yükselişi vb.).
  - **Alıcı gücü:** 100 üzerinden yüzdelik sıra.
  - **Pozisyon:** OI değişimi ve yönü.
  - **Hız:** işlem temposunun normale oranı.
- Her ölçünün yanında geçmiş istatistiği var. Örnek: "Bu durumdaki mumların %58'inde 10 mum sonra fiyat yükseldi (tüm mumlarda %53)". İstatistiklerin yanında her zaman "Geçmiş, geleceğin garantisi değildir." notu bulunuyor.

### Diğer
- Çizim araçları: yatay seviye, trend, bölge. Sürükleyerek çizim, mıknatıs ve düzenleme var.
- İki parite görünümü: alt alta ya da oran grafiği.

### AI asistanı
- Ekranın altındaki kutuya Türkçe yazılıyor. Örnekler: "RSI ekle", "ETH 1 saatlik aç", "hacmi ortalamanın 2 katı olan mumları işaretle", "şu an ne oluyor?".
- Model ekranı doğrudan değiştirmiyor. Tanımlı eylemlerden (parite, zaman dilimi, katman, seviye, gösterge…) bir liste döndürüyor; uygulama bunları kontrol edip uyguluyor. Her değişiklik tek dokunuşla geri alınabiliyor.
- Göstergeler küçük bir ifade diliyle tanımlanıyor (ema, sma, rsi, atr, bollinger, macd, delta, cvd…). Koşula bağlı işaretleme de yapılabiliyor.
- "Şu an ne oluyor?" sorusuna sadece ekrandaki ölçümlerle cevap veriyor. Tavsiye vermiyor.
- Model: OpenRouter üzerinden ucuz ya da ücretsiz modeller. Anahtar sunucuda duruyor, kullanıcıya gitmiyor.

### Hesap ve üyelik (Supabase)
- Giriş: Google ya da e-postaya gelen link (şifresiz). Grafik girişsiz de çalışıyor.
- Girişli kullanıcının ayarları, göstergeleri, çizimleri ve favorileri bulutta senkron.
- **Hesabım sayfası:** plan, AI kullanımı, "Pro çıkınca haber ver", verilerimi indir, hesabımı sil (KVKK).
- **Yönetim paneli:** kullanıcı sayıları, aktiflik, AI kullanımı ve token, 30 günlük grafik, Pro'ya ilgi gösterenler; kullanıcıyı Pro yapma (+30 gün), ücretsize alma, AI hakkını sıfırlama, not ekleme.

### Tanıtım sayfası
Ana sayfa: özellikler, örnek AI konuşması, nasıl çalışır, planlar, yasal notlar. Gizlilik ve KVKK aydınlatma metni taslak halinde; hukukçu kontrolü bekliyor.

## 4. Farklılaştırıcılar (iddia, araştırmada test edilmeli)

1. **Tek ekranda emir defteri + agresif akış + OI rejimi + üst zaman uyumu.** Bunlar başka araçlarda genellikle ayrı ürünlerde ya da ayrı panellerde.
2. **"Hayalet mumlar":** Benzer geçmiş anların devamını grafiğin içinde gösteriyor. Bilinen bir rakipte bu yok, ama doğrulanmalı.
3. **Ölçüm + istatistik dili:** Sinyal satan "kripto sinyal" ürünlerinden ayrışıyor ve SPK açısından daha güvenli.
4. **Türkçe ve telefon öncelikli:** Profesyonel order-flow araçları genellikle İngilizce ve masaüstü odaklı.
5. **AI ile ekran düzenleme:** Kod yazmadan gösterge tanımlama (TradingView'da bunun karşılığı Pine Script).
6. **Maliyet yapısı:** Veri ücretsiz ve tarayıcıda işleniyor, sunucu maliyeti çok düşük. Ücretsiz katman sürdürülebilir.

## 5. İş modeli (mevcut karar)

| Plan | İçerik | Durum |
|---|---|---|
| Ücretsiz | Tüm grafik özellikleri sınırsız, bulut senkron, AI asistanı **5 sorgu** (toplam) | Canlı |
| Pro | Aylık abonelik; AI asistanı günlük geniş kullanım (şu an 200/gün), öncelikli yeni özellikler | Ödeme yok. Talep "Pro çıkınca haber ver" ile ölçülüyor, Pro şimdilik panelden elle açılıyor |

- **Ödeme altyapısı adayları** (karar verilmedi): iyzico / PayTR (TL, şirket gerekir) ya da Paddle / Lemon Squeezy (satıcı onlar olur, vergi ve faturayı üstlenir).
- **Değişken maliyet:** Sadece AI token'ı. Ücretsiz modellerle yaklaşık sıfır.
- **Sabit maliyet:** Supabase (başlangıçta ücretsiz katman), alan adı.

## 6. Teknik durum ve kısıtlar

- Statik site (GitHub Pages) + Supabase (giriş, Postgres, AI aracı fonksiyonu).
- **Bilinen sınır 1:** Tarayıcı kapanınca canlı izleme duruyor. Arka planda uyarı ve bildirim için küçük bir sunucu gerekecek.
- **Bilinen sınır 2:** Bazı ağlar ve içerik engelleyiciler Binance adreslerini kesebiliyor. Yedek adresler eklendi.
- Isı haritası sayfa açıkken birikiyor; geçmiş emir defteri verisi yok.
- Geleneksel piyasalar (BIST, forex) için ücretsiz gerçek zamanlı kaynak yok, şu an kapsam dışı.
- Mobil uygulama mağazası yerine web/PWA tercih edildi. Gerekirse Capacitor ile aynı kod mağazaya taşınabilir.

## 7. Yasal ve uyum notları

- SPK: Ürün yatırım tavsiyesi ya da sinyal vermiyor; ölçüm ve açıklama dili kullanıyor. Her istatistikte "Geçmiş, geleceğin garantisi değildir." notu var. Pazarlamada "al/sat sinyali" dili kullanılmıyor.
- KVKK: E-posta ve kullanım verisi tutuluyor. AI mesajları yurt dışındaki bir aracıya (OpenRouter, ABD) gidiyor; bu yurt dışına aktarım demek. Aydınlatma metni taslak ve hukuk kontrolü gerekiyor.
- "TFA" adı için TÜRKPATENT marka araştırması yapılmadı.
- Supabase e-posta gönderimi saatlik sınırlı. Gerçek kullanıcı trafiğinde ayrı bir e-posta servisi gerekecek.

## 8. Pazar araştırmasında cevaplanması gereken sorular

**Pazar büyüklüğü ve kullanıcı**
1. Türkiye'de kripto vadeli işlem yapan bireysel yatırımcı sayısı ve bunun içinde gün içi işlem yapanların payı.
2. Bu kullanıcılar hangi araçları kullanıyor (TradingView, borsa içi grafikler, Telegram sinyal grupları…), ne kadar ödüyor?
3. Telefon ile masaüstü kullanım oranı. "Telefon öncelikli" varsayımı doğru mu?
4. Order-flow, ısı haritası, OI gibi kavramları ne kadar biliyorlar? Ürün eğitim içeriği de gerektirir mi?

**Rakipler** (incelenecek; özellik ve fiyat karşılaştırması)
- Genel grafik: TradingView, borsaların kendi grafikleri.
- Order-flow / ısı haritası: Bookmap, Exocharts, TradingLite, Tensorcharts, aggr.trade.
- Türev verisi ve OI: Coinglass, Coinalyze, Velo, Hyblock.
- Türkiye: Matriks, Foreks, İdeal ve yerel borsaların (BtcTurk, Paribu vb.) grafik araçları.
- AI'lı grafik ya da asistan ürünleri.
- Her biri için: hedef kullanıcı, fiyat, Türkçe desteği, mobil deneyim, AI var mı, "hayalet mumlar" benzeri özellik var mı.

**Fiyatlama**
5. Türk kullanıcı aylık abonelik için ne öder (TL)? Rakiplerin Türkiye fiyatları.
6. Abonelik mi, AI kredi paketi mi daha kabul görür?

**Kanallar**
7. Hedef kitleye nerede ulaşılır: X/Twitter kripto Türkiye, YouTube, Telegram, Discord, TikTok canlı yayınları?
8. Yayıncı/influencer iş birliği modeli (ücretsiz Pro karşılığı tanıtım vb.).

**Risk**
9. Kripto ile ilgili SPK ve MASAK düzenlemelerinin 2025–2026 dönemindeki son hali; grafik/analiz araçlarına etkisi.
10. Binance ve Bybit'in Türkiye'deki erişim ve lisans durumu: kullanıcılar bu borsaları kullanmaya devam edebilecek mi?

## 9. Sıradaki ürün adımları (bekleyen)

- Ödeme altyapısı ve Pro aboneliği (pazar araştırması sonucuna göre).
- Gizlilik metninin hukuki kontrolü ve "TFA" marka araştırması.
- Arka planda uyarı ve bildirim için küçük bir sunucu.
- Yeni veri kaynağı adayları: BtcTurk ile "Türkiye primi", Hyperliquid büyük pozisyonları, Deribit oynaklık endeksi.
- Juice ile tanıtım ve giriş sayfası tasarım denemesi (istek metni hazır).
