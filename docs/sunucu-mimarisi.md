# TFA sunucu mimarisi (Pro: 7/24 akış alarmları, tarayıcı, günlük brifing)

Durum: **tasarım + iskelet** (7 Ara 2026). Kod `server/` altında, veritabanı `supabase/migrations/20261207160000_pro_sunucu.sql`. Henüz hiçbir yerde çalışmıyor; barındırma hesabı ve bölge kararı bekleniyor (bkz. "Açık kararlar").

## Neden ayrı bir sunucu

Bugün her şey ya tarayıcıda ya da Supabase'in kısa ömürlü fonksiyonlarında çalışıyor:

| İş | Bugün | Sorun |
|---|---|---|
| Fiyat alarmı | `alerts-run` her dakika tüm fiyatları tek istekle çeker | Yeterli. Dakikalık bakış kısa iğneleri kaçırabilir |
| Likidasyon / sert hareket alarmı | Yalnızca sayfa açıkken tarayıcıda | Sayfa kapanınca durur |
| OI rejimi, fonlama | Yok | — |
| Tarayıcı (tüm paritelerde koşul) | Yok | Yüzlerce paritenin mumunu düzenli çekmek gerekir |
| Günlük brifing | Yok | — |

Likidasyon ve sert hareket akış verisidir: borsanın WebSocket'ine **sürekli bağlı** kalmak gerekir. Supabase Edge Function'ları en fazla birkaç dakika yaşar, sürekli bağlantı tutamaz. Bu yüzden küçük, sürekli çalışan bir **iş sunucusu** (worker) gerekiyor.

## Bileşenler

```
                 Binance / Bybit (WebSocket + REST)
                              │
                 ┌────────────▼────────────┐
                 │  İş sunucusu (server/)  │  Deno, tek süreç, Avrupa bölgesi
                 │  • akış: likidasyon,    │
                 │    işaret fiyatı/fonlama│
                 │    sert hareket, OI     │
                 │  • kural motoru         │
                 │  • tarayıcı (5 dk)      │
                 │  • brifing (saatlik)    │
                 └───┬───────────────┬─────┘
       service_role  │               │  Web Push (VAPID, app_kv'deki anahtar)
                     ▼               ▼
              Supabase Postgres   Kullanıcının telefonu
              (kurallar, kayıt,   (sw.js 'push' olayı)
               yetki: is_pro)
                     ▲
                     │ RLS (kendi satırları, Pro kontrolü)
               app.html (kural kurar, sonuçları gösterir)
```

- **Veritabanı tek doğruluk kaynağı.** Uygulama kuralları Supabase'e yazar (RLS + Pro kontrolü). Sunucu kuralları her 30 sn'de bir yeniden okur; tetiklenince `flow_log` / `scan_hits` yazar ve push gönderir.
- **Sunucu durumsuz.** Çökerse yeniden başlar, kuralları yeniden okur. Bekleme süresi (`cooldown`) veritabanındaki `fired_at` ile tutulur, sunucunun belleğiyle değil.
- **Tek süreç yeter.** Tüm piyasa akışları birkaç WebSocket'tir (aşağıda); kullanıcı sayısıyla değil parite sayısıyla büyür.
- **Fiyat alarmları yerinde kalır** (`alerts-run`, ücretsiz). Sunucu ayağa kalkınca fiyat alarmları da ona taşınabilir (saniyelik, iğne kaçmaz); bu ikinci adım.

## Veri kaynakları (sürekli bağlantılar)

| Akış | Binance Vadeli | Bybit |
|---|---|---|
| Likidasyon | `!forceOrder@arr` (tüm piyasa, parite başına saniyede en fazla 1 olay) | `allLiquidation.{SYM}` (parite başına abonelik) |
| Fiyat (sert hareket) | `!miniTicker@arr` (tüm piyasa, saniyede 1) | `tickers.{SYM}` |
| Fonlama + işaret fiyatı | `!markPrice@arr@1s` | `tickers.{SYM}` (fundingRate) |
| Açık pozisyon (OI) | REST `/futures/data/openInterestHist?period=5m` (5 dk'da bir, izlenen pariteler) | `tickers.{SYM}` (openInterest alanı) |
| Tarayıcı mumları | REST `/fapi/v1/klines` (izlenen ilk N parite, 5 dk'da bir) | REST `/v5/market/kline` |

Binance'te tüm piyasa akışları tek bağlantıdan gelir; Bybit'te yalnızca kuralı olan pariteler abone edilir. Binance WebSocket bağlantıları 24 saatte kapanır; sunucu yeniden bağlanır (bekçi: 30 sn veri yoksa yeniden bağlan; uygulamadaki ile aynı mantık).

## Kural türleri (flow_alerts.kind)

| kind | Parametreler | Tetik |
|---|---|---|
| `liq` | `min_usd` (ör. 250000), `side` (long/short/any) | Tek likidasyon emri ≥ eşik |
| `liq_sum` | `min_usd`, `win_sec` (ör. 60) | Pencere içindeki likidasyon toplamı ≥ eşik |
| `move` | `pct` (ör. 1.0), `win_sec` (60–900) | Pencerede fiyat değişimi ≥ %pct (yukarı/aşağı) |
| `funding` | `abs_pct` (ör. 0.05) | Mutlak fonlama oranı ≥ eşik (8 saatlik) |
| `oi` | `pct`, `win_min` (5–240) | OI değişimi ≥ %pct |
| `oi_regime` | — | Fiyat ve OI yönünün çeyreği değişti (uygulamadaki `oiQuad`: long girişi / short girişi / long çıkışı / short kapanışı) |

Hepsinde `cool_min` (bekleme) ve `rep` (tekrarlı) var; fiyat alarmlarındaki gibi.

## Tarayıcı (scans)

- Kullanıcı bir koşul kaydeder: uygulamadaki gösterge ifade dili (`rsi(14)`, `sma(volume,20)` …) ile `{when:[{a, op, b, k}]}` — `marks` ile aynı biçim. AI bunu zaten yazabiliyor ("RSI 30'u yukarı kesen coinleri bul").
- Sunucu 5 dakikada bir, borsadaki **hacme göre ilk 150 parite** için mumları çeker, koşulu son kapanmış mumda değerlendirir, yeni eşleşmeleri `scan_hits`'e yazar, istenirse push gönderir.
- İfade motoru: `server/expr.ts`, `app.html`'deki `parseExpr`/`evalNode` ile **aynı dil**. Şimdilik kopya; ikisi ayrışmasın diye `server/expr.test.ts` aynı ifadeleri uygulamanın ürettiği değerlerle karşılaştırır (yapılacak: uygulamayı da bu modülden beslemek).
- Maliyet: 150 parite × 1 istek (ağırlık 1–2) / 5 dk — Binance sınırının (dakikada 2400 ağırlık) çok altında. Aynı zaman dilimindeki tüm kullanıcıların koşulları aynı mumlar üzerinde değerlendirilir; kullanıcı sayısı veri isteğini artırmaz.

## Günlük brifing

- Kullanıcı saat ve en fazla 10 parite seçer (`brief_prefs`). Sunucu her saat başı o saate ayarlı Pro kullanıcıları bulur.
- Her parite için uygulamadaki ölçümlerin özeti (üst zaman yönü, alıcı gücü, 24s değişim, en yakın seviyeler, fonlama, OI değişimi) hesaplanır; AI (zincirin ilk modeli) bunu 3–5 cümleye çevirir; push + `briefs` kaydı. Uygulamada "Brifing" listesinde görünür.
- Aynı parite için aynı saatteki ölçüm tek kez hesaplanır, kullanıcıya göre yalnızca AI metni değişir (ya da paylaşılır).
- SPK dili: yalnızca ölçüm; "Geçmiş, geleceğin garantisi değildir." eklenir; al/sat yok.

## Yetki (Pro)

- `public.is_pro(uid)` — `profiles.plan = 'pro'` ve `pro_until` geçmemiş. Tüm Pro kontrolleri buradan.
- `flow_alerts`, `scans`, `brief_prefs` tablolarına **ekleme/etkinleştirme** RLS ile yalnızca Pro'ya açık. Okuma ve silme herkese açık (Pro bitince kullanıcı kurallarını görür ve silebilir; sunucu Pro olmayanın kurallarını çalıştırmaz).
- Sunucu her döngüde kuralları `is_pro` ile süzerek okur (`pro_rules()` fonksiyonu, yalnızca service_role).
- Ödeme sağlayıcısının bildirimi (webhook) `pro_until`'i uzatacak; ödeme gelince ayrı iş.

## Barındırma

| Seçenek | Aylık | Not |
|---|---|---|
| Hetzner CX22 (Almanya/Finlandiya), Docker | ~4–5 € | En ucuz; sunucu yönetimi bizde (güncelleme, yeniden başlatma: Docker `restart: always`) |
| Fly.io (Frankfurt), 256–512 MB | ~2–6 $ | Dağıtım GitHub Actions'tan tek komut; yönetimi kolay |
| Railway / Render (EU) | ~5–7 $ | Kolay; uyku moduna girmeyen plan gerekir |

**Bölge Avrupa olmalı**: Binance ABD IP'lerini engelliyor. Supabase projesinin bölgesi de kontrol edilmeli (alerts-run aynı riski taşıyor).

Öneri: **Fly.io Frankfurt** — Dockerfile hazır, GitHub Actions'tan dağıtılır (secret: `FLY_API_TOKEN`), sunucu yönetimi yok.

## Gizli anahtarlar (sunucuda, repoda değil)

`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (ya da yeni secret key), `OPENROUTER_KEY` (brifing için), `AI_MODEL` (isteğe bağlı). VAPID anahtarı veritabanında (`app_kv`), sunucu oradan okur.

## Ölçek

- 1 sunucu: tüm Binance piyasası (~300 parite) + Bybit'te kuralı olan pariteler; on binlerce kural bellekte parite başına gruplanır, her olayda yalnızca o paritenin kuralları denenir.
- Push gönderimi: tetik başına cihaz sayısı kadar istek; eşzamanlılık sınırı 20.
- Darboğaz olursa ilk adım: tarayıcıyı ayrı sürece ayırmak.

## Veri kaydı

Aynı sunucu `RECORD=1` ile alış/satış (1 dk), likidasyon ve büyük işlemleri veritabanına kaydeder. Ayrıntı: `docs/veri-kaydi.md`.

## Açık kararlar (ürün sahibi)

1. Barındırma: Fly.io (öneri) mı, Hetzner mı? Hesap açılıp `FLY_API_TOKEN` GitHub secret olarak eklenecek.
2. Supabase projesinin bölgesi (Dashboard → Project Settings → General). ABD ise `alerts-run`'ın Binance'e erişimi riskli; fiyat alarmları da sunucuya taşınmalı.
3. Brifing saati seçenekleri (öneri: 07:00–10:00 arası, Türkiye saati).

## Yapılacaklar sırası

1. ~~Mimari, tablolar, sunucu iskeleti, birim testleri~~ (bu adım)
2. Barındırma hesabı → ilk dağıtım, yalnızca akışlar + kayıt (push kapalı), 48 saat gözlem
3. Uygulamada Pro arayüzü: akış alarmı kurma, tarayıcı listesi, brifing ayarı (Pro değilse tanıtım)
4. Push açılır; fiyat alarmları sunucuya taşınır
5. Ödeme (iyzico) → `pro_until`
