# Haber ve paylaşım takibi (tasarım)

Durum: **askıda** (13 Aralık 2026). Ürün sahibinin kararı: ücretsiz kaynaklardan gelen haberler çoğunlukla mumdaki hareketi açıklamıyor (genel gündem, yorum yazıları, aynı haberin tekrarı). Toplama durduruldu (`…20261213160000_haber_askida.sql`: zamanlayıcı `tfa-news` kaldırıldı, kaynaklar kapalı). Tablolar, toplanan veri, `news-run` fonksiyonu ve ortak kod yerinde. Sayfalar `arsiv/`'de; uygulamadaki bağlantı kaldırıldı.

Geri dönülürse önce şu çözülmeli: haber, mumdaki **olağan dışı hareketle** eşleşmeli (ör. yalnızca hacim/fiyat sıçrayan mumlarda, ±10 dk içinde, doğrudan o pariteyi konu alan haber). Daha isabetli kaynak adayları: borsa duyuruları (listeleme, delist, bakım), resmî proje hesapları, makro takvim (FED, TÜFE saatleri).

Eski durum:

**Açık kaynaklar:** CoinDesk, Cointelegraph, Decrypt, The Block, Bitcoin Magazine, CryptoSlate, Koin Bülteni, CoinTürk (RSS), Google Haberler (TR: kripto, bitcoin · EN: crypto), Binance duyuruları. Bluesky hazır, hesap listesi bekleniyor. X kapalı (ücretli). Çalışmayan kaynak sayfanın altındaki "Kaynaklar" bölümünde "okunamadı" görünür.

## Ne yapar

Seçilen hesap ve kaynakların paylaşımlarını izler, her paylaşımın **hangi pariteyle ilgili olduğunu** bulur ve **atıldığı anı** saklar. Grafikte paylaşım, o anın mumunun üstünde küçük bir işaret olur. İşarete dokununca başlık, kaynak, saat, o anki fiyat ve (ileride) sonraki 15 dk / 1 sa / 4 sa fiyat değişimi görünür.

Örnek: "Binance will list ENA" duyurusu 10:07'de geldi → ENAUSDT 15 dk grafiğinde 10:00 mumunun üstünde işaret.

## Kaynaklar

| Kaynak | Nasıl | Maliyet | Durum |
|---|---|---|---|
| **Haber siteleri (RSS)** | Herkese açık besleme | Ücretsiz | Hazır. Başlangıç: CoinDesk, Cointelegraph, Decrypt |
| **Bluesky hesapları** | Herkese açık API (`getAuthorFeed`), anahtar gerekmez | Ücretsiz | Hazır; hesap listesi senden |
| **Binance duyuruları** (listeleme, delist) | Binance sitesinin kullandığı uç | Ücretsiz | Hazır ama **resmî değil**, yapısı değişebilir; kapalı başlar |
| **X (Twitter) hesapları** | Yalnızca resmî X API (jetonla) | **Ücretli** (aşağıda) | Hazır; `X_BEARER` verilmezse atlanır |
| Telegram kanalları | Kullanıcı hesabıyla bağlanan istemci gerekir | Ücretsiz ama hesap riski | Sonraki aşama |

**X için önemli:** X'i kazıma (sayfayı okuyarak toplama) kullanım koşullarına aykırı ve sık engelleniyor; bunu yapmıyoruz. Resmî API'nin okuma erişimi ücretli ve fiyatı sık değişiyor. Karar vermeden önce güncel fiyat X geliştirici sayfasından bakılmalı. Maliyeti düşük tutmak için X kaynakları 15 dakikada bir okunur (ayar `pollEvery`).

## Yasal sınırlar

- **Telif:** Haber metni saklanmaz ve gösterilmez. Yalnızca **başlık (en fazla 280 karakter) + bağlantı + kaynak adı** saklanır, tıklayınca kaynağa gidilir. Sosyal paylaşımlarda paylaşımın kısa metni (280 karakter) ve bağlantısı.
- **SPK:** Ekranda "bu haber sonrası fiyat X% yükseldi" gibi geçmiş ölçüm gösterilirse yanında her zaman "Geçmiş, geleceğin garantisi değildir." yazar. Haber, al/sat sinyali gibi sunulmaz ("şu haber geldi, al" yok).
- **Kişisel veri:** Yalnızca herkese açık, kurumsal ya da tanınmış hesaplar izlenir. Kaynak listesini yönetim belirler, kullanıcı ekleyemez (ilk sürüm).
- **X kuralları:** X içeriği gösterilirken yazar adı ve X'e bağlantı gösterilmeli; silinen paylaşım bizde de silinmeli (X kaynakları açılırsa 24 saatte bir silinme denetimi eklenecek).

## Parite bulma

Sırayla:
1. `$BTC`, `#ETH` etiketleri,
2. adlar: bitcoin, ethereum, solana, ripple, altın, gümüş … (`NAMES`),
3. büyük harfle yazılmış 3+ harfli kısaltmalar (ENA, SUI …), **yalnızca** Binance Vadeli'de o adla bir USDT paritesi varsa. "THE, SEC, ETF, USD, CEO" gibi yaygın sözcükler atlanır.

Paylaşım başına en fazla 5 parite. Hiç parite bulunmazsa paylaşım yine saklanır (ileride "genel piyasa" haberi olarak BTC grafiğinde gösterilebilir).

## Hangi mumda

Mum eşleştirmesi saklanmaz, **ekranda hesaplanır**: `mum açılışı = aşağı yuvarla(paylaşım zamanı / zaman dilimi)`. Böylece aynı paylaşım 1 dk, 15 dk, 4 sa grafiklerinde doğru mumda durur. Paylaşım zamanı kaynağın verdiği zamandır (RSS `pubDate`, Bluesky `createdAt`, X `created_at`); toplayıcının gördüğü zaman ayrıca `fetched_at`.

Paylaşım canlı yakalanmışsa (10 dakikadan yeni) o anki fiyat `px` alanına yazılır. Sonraki 15 dk / 1 sa / 4 sa değişim (`ret`) ikinci aşamada, kaydedilen 1 dk mumlardan (`flow_1m`, bkz. `docs/veri-kaydi.md`) ya da borsa mumlarından hesaplanacak.

## Veri

| Tablo | İçerik | Kim okur |
|---|---|---|
| `news_sources` | kaynak kimliği, tür (rss, bsky, x, binance), adres/hesap, ad, dil, açık/kapalı | Sunucu; istemci yalnızca kimlik ve ad |
| `news_items` | kaynak, dış kimlik, bağlantı, yazar, başlık, paylaşım zamanı, pariteler, o anki fiyat, sonraki değişim | Herkes okur, yalnızca sunucu yazar |

- Aynı paylaşım iki kez yazılmaz: `(kaynak, dış kimlik)` tekil. Sunucu ayrıca son 5000 kimliği bellekte tutar.
- Grafik için: `news_for(parite, başlangıç, bitiş)` o aralıktaki paylaşımları eskiden yeniye verir (en fazla 500).
- Saklama: **365 gün** (gece temizliği `tfa-news-clean`).
- Hacim tahmini: 3 haber sitesi + 20 hesap ≈ günde 300–800 satır, ~0,3 MB. Supabase ücretsiz planında sorun yok.

## Sunucu

`NEWS=1` ile açılır (`server/main.ts`):
- 30 dakikada bir kaynak listesi ve Binance Vadeli parite listesi (ilk 400) yenilenir.
- 30 saniyede bir her kaynağın sırası gelmiş mi bakılır: RSS 5 dk, Bluesky 2 dk, Binance 3 dk, X 15 dk.
- `DRY_RUN=1` iken veritabanına yazmaz, yalnızca kayda geçer.
- `/health` çıktısında `news`: okunan istek, kaydedilen satır, son hata.
- Ortam: `X_BEARER` (isteğe bağlı).

## Ekranda (sonraki adım, ayrı onayla)

1. Grafikte **"Haberler" katmanı** (Katman menüsünde, varsayılan kapalı): mumun üstünde küçük daire; aynı mumda birden çok paylaşım varsa sayı.
2. Dokununca kart: kaynak · saat · başlık · "Kaynağa git" · (varsa) o anki fiyat ve sonraki değişim + SPK uyarısı.
3. Olaylar akışında haber satırı (son 24 saat).
4. AI: "bu sert düşüşte haber var mı?" sorusuna o aralıktaki başlıkları verebilir (yorum değil, liste).
5. Pro: izlenen hesaplardan biri paylaşınca bildirim.

## Senden beklenenler

1. İzlenecek **hesap listesi** (X ve/veya Bluesky) ve Türkçe kaynaklar varsa onların besleme adresleri.
2. X kullanılacak mı? Kullanılacaksa X geliştirici hesabı açılıp okuma erişimi alınmalı; jeton GitHub/sunucu gizli ayarlarına senin tarafından eklenir.
3. İş sunucusunun dağıtımı (Fly.io ya da Hetzner); toplama ancak o zaman başlar.
4. Ekran tasarımı için onay (önce deneme sayfasında).
