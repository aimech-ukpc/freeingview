# Alış / satış ve likidasyon kaydı (tasarım)

Durum: **teknik hazırlık** (10 Aralık 2026). Tablolar `supabase/migrations/20261210120000_veri_kaydi.sql`, kaydedici `server/recorder.ts`. Kayıt, iş sunucusu dağıtılınca `RECORD=1` ile başlar (bkz. `docs/sunucu-mimarisi.md`). Bugün hiçbir yerde kayıt yapılmıyor.

## Neden

Bugün alış/satış baskısı ve likidasyonlar yalnızca **sayfa açıkken** tarayıcıda biriyor; sayfa kapanınca kayboluyor. Kayıt tutulunca:
- Grafikte geçmişe dönük "o gün ne kadar likidasyon oldu, alıcı mı satıcı mı baskındı" gösterilebilir (bugün yalnızca açık kalınan süre kadar).
- Hayalet / benzer an hesabı ve AI, likidasyon ve akış geçmişini de kullanabilir.
- Pro tarayıcısı "son 1 saatte en çok short likidasyonu olan pariteler" gibi sorulara cevap verir.
- Ürünün kendi veri varlığı oluşur (borsalar likidasyon geçmişini herkese açık API'de geriye dönük vermiyor).

## Ne kaydedilir

| Veri | Kaynak | Çözünürlük | Alanlar |
|---|---|---|---|
| **Alış / satış akışı** | Binance Vadeli `<sym>@kline_1m` (kapanmış mum, `x=true`) | 1 dakika, parite başına 1 satır | açılış/yüksek/düşük/kapanış, hacim (adet ve $), **agresif alış $** (`taker buy quote`), **agresif satış $** (= toplam − alış), işlem sayısı |
| **Likidasyonlar** | Binance `!forceOrder@arr` (tüm piyasa, zaten dinleniyor) · Bybit `allLiquidation.{SYM}` | Her olay | zaman, parite, yön (long/short zorla kapandı), fiyat, adet, $ |
| **Büyük işlemler** | Binance `<sym>@aggTrade` (yalnızca izlenen ilk 20 parite) | Her olay, eşik üstü | zaman, yön (agresif alış/satış), fiyat, adet, $ |
| Saatlik özet | Veritabanında 1 dk satırlarından | 1 saat | alış/satış $, mum, likidasyon toplamları (long/short), büyük işlem sayısı |

Agresif alış/satış Binance'in mum verisinden **kesin** gelir (işlem işlem toplamaya gerek yok). Bybit'in mum verisinde bu ayrım yok; Bybit için alış/satış kaydı ikinci aşama (işlem akışını sunucuda toplamak gerekir).

**Bilinen sınır:** Binance tüm piyasa likidasyon akışı parite başına saniyede en fazla 1 emir gönderir; çok yoğun anlarda gerçek toplamın altında kalır. Kayıtlarda ve arayüzde bu yazılmalı.

## Hangi pariteler

- Alış/satış (1 dk): Binance Vadeli'de 24 saatlik hacme göre **ilk 50 USDT paritesi**, günde bir güncellenir. Yeni giren parite o andan itibaren kaydedilir, çıkan paritenin geçmişi silinmez.
- Likidasyon: **tüm Binance Vadeli pariteleri** (akış zaten tüm piyasa) + Bybit'te listedeki pariteler.
- Büyük işlem: ilk 20 parite; eşik parite başına dinamik (son 24 saatteki işlem büyüklüğünün en büyük %0,1'i, en az 100 bin $) ya da sabit tablo. İlk sürüm: BTC/ETH 250 bin $, diğerleri 100 bin $.

## Hacim ve saklama

**Güncel (21 Ara 2026, ölçülen):** ücretsiz plan (500 MB) içinde kalmak için saklama kısaltıldı (`…20261221120000_likidasyon.sql`):

| Tablo | Ölçülen büyüme | Saklama | Denge |
|---|---|---|---|
| `liq_log` (Binance tümü + Bybit ilk 200, ≥100 $) | Binance ~22 bin satır/gün, satır ~120 B; Bybit henüz ölçülmedi | **30 gün** | ~100–200 MB |
| `flow_1m` | ~18 MB/gün | **3 gün** | ~55 MB |
| `big_trades` | ~6 MB/gün | **7 gün** | ~40 MB |
| `flow_1h` | ~1 MB/gün | **60 gün** | ~60 MB |
| `flow_1s` | — | askıda, boş | 0 |

Eski tahmin (ilk tasarım):

| Tablo | Günlük satır (tahmin) | Günlük boyut | Saklama |
|---|---|---|---|
| `flow_1m` (50 parite) | 72.000 | ~10 MB (indeksle) | **30 gün**, sonra yalnızca saatlik özet |
| `flow_1h` | 1.200 | ~0,2 MB | süresiz |
| `liq_log` | 5–100 bin (piyasaya göre) | 1–12 MB | **365 gün** |
| `big_trades` | 5–30 bin | 1–4 MB | **180 gün** |

Bu tahminler sakin ve çok hareketli günler için kabaca aralıklar; ilk hafta ölçülüp güncellenmeli. Toplam kabaca **300 MB'ta dengelenir** (30 günlük 1 dk + 1 yıllık likidasyon + 6 ay büyük işlem). Supabase ücretsiz planı (500 MB) diğer tablolarla birlikte sınırda kalır → **kayıt başlamadan Supabase Pro (8 GB)**. Daha uzun ham saklama gerekirse günlük dosyalar (CSV.gz / Parquet) Supabase Storage'a ya da Cloudflare R2'ye arşivlenir (ikinci aşama).

## Yazma yolu

```
Binance/Bybit WS ──► iş sunucusu (recorder.ts)
                       • kapanmış 1 dk mum → tampon
                       • likidasyon → tampon
                       • eşik üstü işlem → tampon
                       • 5 sn'de bir (ya da 500 satırda) toplu yazma, service_role
                     ──► Postgres: flow_1m · liq_log · big_trades
pg_cron (saatte bir) ──► flow_rollup(): son saatleri flow_1h'ye özetler
pg_cron (gece)       ──► saklama süresi dolanları siler
```

- Toplu yazma `upsert` (aynı mum iki kez gelirse tek satır): `flow_1m` birincil anahtarı (ex, sym, t). Likidasyon ve büyük işlemde tekrarı önlemek için olay zamanı + parite + fiyat + adet üzerinde tekil indeks.
- Sunucu yeniden başlarsa en fazla tampondaki ≤5 sn kaybolur; kaçırılan 1 dk mumlar `rest/fapi/v1/klines` ile **boşluk doldurma** (açılışta son 60 dk) ile tamamlanır. Likidasyon geçmişi borsada yok; kesinti süresince kaçırılanlar geri gelmez.
- Yazma hatası olursa tampon tutulur, 30 sn sonra yeniden denenir; tampon 20.000 satırı aşarsa en eskiler düşer ve `/health`'te görünür.

## Okuma yolu (sonraki adım)

- `get_flow(ex, sym, from, to, res)`: 1 dk (en fazla 3 gün) ya da 1 saat çözünürlükte alış/satış $ ve likidasyon toplamları. Girişsiz okunabilir (veri zaten borsada herkese açık), istek başına satır sınırıyla.
- Uygulamada: baskı panelinde ve "Olaylar"da sayfa açılmadan önceki likidasyon ve akış; AI ekran özetine "son 24 saat: long likidasyonu X $, short Y $, agresif alış payı %Z".

## Açık kararlar

1. Kayıt için **Supabase Pro** (25 $/ay) — iş sunucusu (Fly.io) ile birlikte.
2. Parite sayısı (öneri: alış/satış ilk 50, likidasyon tümü) ve saklama süreleri (yukarıdaki tablo).
3. Bybit alış/satış kaydı (ikinci aşama) gerekli mi?
4. Ham verinin uzun süreli dosya arşivi (R2/Storage) gerekli mi?
