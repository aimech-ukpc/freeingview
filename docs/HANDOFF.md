# Gogili (eski adı TFA) — Teknik devir notu (handoff)

> Bu projeyi başka bir oturumun ya da geliştiricinin kaldığı yerden sürdürmesi için. **Son güncelleme: 17 Aralık 2026.** Yeni oturum önce §0'ı okusun.
> Önce oku: ürün için `docs/tfa-urun-ozeti.md`, lansman durumu için `docs/lansman.md`, Pro sunucusu için `docs/sunucu-mimarisi.md`, alış/satış ve likidasyon kaydı için `docs/veri-kaydi.md`, haber/paylaşım takibi için `docs/haber-modulu.md` (askıda), Fourier akış süzgeci için `docs/akis-suzgeci.md`, araştırma laboratuvarı (iç araç, işlem bandı) için `docs/arastirma-lab.md`.

## 0. Son durum (21 Aralık 2026) — buradan başla

**21 Ara — frekans askıda, yer likidasyon kaydına** (ürün sahibi kararı): saniyelik akış (`flow_1s`) verisi silindi, sunucuda `FLOW1S=0`; kod, tablo ve hesap tekniği duruyor (yeniden açmak: `FLOW1S=1`). Bu yüzden gece lab hesabı (`lab_daily`) de durdu; işlem bandı (TAPE) sürüyor. Likidasyon: Binance tümü + Bybit hacimce ilk 200 parite (`LIQ_BYBIT`), 100 $ altı yazılmaz, 30 gün saklanır. Ayrı deneme ekranı `likidasyon.html` (zaman çizelgesi + fiyat seviyesi haritası, `liq_view`); yan menüde Frekans'ın yerini aldı (`frekans.html` adresle açılır, menüde yok). Saklama kısaldı: `flow_1m` 3 gün, `big_trades` 7 gün, `flow_1h` 60 gün (`…20261221120000_likidasyon.sql`). Ücretsiz planda (500 MB) beklenen denge ~350 MB.


**Isınma göstergesi (0–100):** sert yükselen coinde hacim, ivme ve para akışının ne kadar aşırılaştığı. **28 Ara: hesap sunucuya taşındı** — Supabase fonksiyonu `isinma`; giriş jetonunu ve Pro/yönetici durumunu doğrular, mumları alır, yalnızca sonucu döndürür. Formül ve fonksiyonun kaynağı bu açık depoda **yoktur ve konmaz** (özel depoda); `supabase.yml` dağıtımı o fonksiyona dokunmaz. İstemcide `isiSeri`/`isiCek` (`ISC` önbelleği). İfadede seri olarak kullanılır (`change(isinma(),1)`). Tablolar 1 saatlikten; diğer dilimlerde ölçülmedi. Geçmişte yüksek değer tepeye daha az süre kalmasıyla birlikteydi; yeni olaylarda henüz doğrulanmadı.

**28 Ara — Isınma ve Isınma mumları Pro'da** (ürün sahibi kararı; aşağıdaki "yalnızca yöneticide" notlarının yerine geçer): `ISIP` = yönetici ya da geçerli Pro (hediye dahil), `setIsi`, son hâli `tfaIsi`. Pro olmayan girişli/girişsiz kullanıcı düğmeyi "Pro" etiketiyle görür, dokununca giriş/hesap penceresi açılır. Asıl kontrol sunucudadır.

**28 Ara — Isınma mumları:** Katman menüsünde `#imBtn`, gösterge kimliği `isimum` (`style: 'mum'`). 4 saat ve üstündeki dilimlerde her mum, 1 saatlik Isınma'nın o süredeki açılış/yüksek/düşük/kapanışı (`imStart` 1 saatlik mumları ayrıca çeker, dakikada bir tazeler); 1 saat ve altında açık dilimin değeri, fitilsiz. ▼ 75'i gördüğü mum. Gözle takip içindir.

**Marka:** ürün artık **Gogili**; alan adı **https://gogili.app** (29 Aralık 2026'dan beri Cloudflare, Worker `gogili`, `main`'den). Kodda `tfa` önekli anahtarlar (`tfaInds`, `__tfa`, `tfa-v52`…) bilerek değiştirilmedi.

**Son iki haftada eklenenler (hepsi canlıda):**
- Uygulama: yeni AI sohbet ekranı; konu dışı soruya sabit cümle, kriz/intihar ifadesine modele gitmeden tek satır 112 yönlendirmesi (`CRISIS`, `OFFTOPIC`); konuyla ilgili bağlam `localStorage.aiHist`'te kalır, Temizle sıfırlar. Parite listesinde sıralama/süzgeç. 13 çizim aracı, kategoriler, stil paneli. iOS ana ekran düzeltmeleri (durum çubuğu siyah, `index.html` → `app.html` yönlendirmesi).
- `frekans.html`: Fourier/frekans ekranı (Welch PSD + AR(1) kırmızı gürültü sıfır hipotezi, tepe tablosu, spektrogram, β eğimi, gecikme, koherans). Açılışta sunucudaki son 20 dk saniyelik akışı okur (`flow1s_recent`).
- **İş sunucusu Fly.io'da çalışıyor** (§3 Sunucu). Kart eklendi (deneme hesabı makineyi 5 dk'da bir durduruyordu).
- **Araştırma laboratuvarı (iç araç)** — ürün sahibi kararı: önce iç araştırma aracı, yalnızca kayıtlı veride kanıtlanan ölçüler Pro'ya. Plan `docs/arastirma-lab.md`:
  - Adım 1 **bitti**: ham işlem bandı (BTC, ETH; `server/tape.ts`, Fly diski `/data`), izleme sayfası `izleme.html` (sunucunun `/ozet` ucunu 10 sn'de bir okur), gece hesabı + `lab.html` (tablo `lab_daily`).
  - Akış süzgeci 7 günlük doğrulaması **15 Ara akşamı başladı**; karar her paritede 7 tam gün dolunca (~23 Ara) `lab.html`'de görünür. 15 Ara kısmi gün (%54), 13–14 Ara boş satır.
  - Sıradaki: ≥1 tam gün bant kalite raporu → Adım 2 (spektral lab v2: Lomb–Scargle, dalgacık, surrogate testleri, CSV) → Adım 3 (Hawkes dallanma oranı). Adım 2'ye kalite doğrulanmadan geçme.
- **Askıda / reddedilen:** haber modülü askıda (`docs/haber-modulu.md`, sayfalar `arsiv/`). "Klon" tasarım denemesi reddedildi ve kaldırıldı — ürün sahibi: *"Sakın ana akışa ve ürüne dokunma."*

**Dikkat:**
- Her sunucu dağıtımı ~40 sn kayıt boşluğu yaratır (kaçırılan sayılır) → gereksiz `server/**` değişikliği itme.
- Başka oturumlar da `main`'e sık itiyor: itmeden önce `git fetch` + `git merge origin/main`.
- Bilinen kararsız test: "BtcTurk › aktarıcı çalışmazsa…" (eski, ilgisiz).
- Bu bulut ortamında izinli: `gogili-worker.fly.dev` (sunucu), GitHub API, Supabase MCP (`execute_sql` ile canlı kontrol). `gogili.app` ve borsalar izinli değil.
- **`GET /sicak?ek=AUSDT,…`** (25 Ara, `server/sicak.ts`): son 24 saatte aralığı %20'yi aşan Binance Vadeli paritelerin saatlik mum, açık pozisyon, uzun/kısa, alıcı/satıcı ve fonlama verisi. Yalnız okunur, yalnız istek gelince çalışır, parite başına saatte bir çeker (saatte en çok 90 parite), 429/418'de 10 dk durur. Durumu `/health` → `sicak`. **`GET /dakika?s=AUSDT,…`**: istenen en çok 12 paritenin son 60 dakikalık mumu; 45 sn bellek, dakikada en çok 40 istek.

## 1. Hızlı bakış

| | |
|---|---|
| Ürün | **Gogili** (eski adı TFA — Trading for All). Kripto (vadeli + spot) için borsanın ham verisinden kendi hesaplayan grafik uygulaması + Türkçe AI asistanı. "Sinyal vermez, ölçer." |
| Canlı | https://gogili.app (tanıtım) · `/app.html` (uygulama) · `/frekans.html` · `/izleme.html` · `/lab.html` (iç araçlar) |
| Repo | `aimech-ukpc/freeingview` (**herkese açık**). Cloudflare `main`'den yayınlar (push'tan 1–2 dk sonra); GitHub Pages artık kullanılmıyor. Çalışma dalı: `claude/product-definition-handoff-xraqz7` |
| Ön yüz | Statik HTML, derleme yok. `app.html` tek dosya (~3.600 satır, satır içi CSS/JS) + `expr.js` (gösterge dili) + `config.js` |
| Arka uç | Supabase: Auth (Google + e-posta bağlantısı), Postgres (RLS), Edge Function `ai` ve `alerts-run`, pg_cron. Şema ve fonksiyonlar GitHub Actions ile dağıtılır |
| AI | OpenRouter. Varsayılan zincir `anthropic/claude-haiku-5.5 → deepseek/deepseek-v4.1-flash-1017 → google/gemini-3.8-flash → openrouter/free`. Anahtar yalnızca Supabase Secrets'ta |
| İş sunucusu | `server/` (Deno) **Fly.io'da çalışıyor** (`gogili-worker`, Frankfurt, 512 MB, 5 GB disk). `DRY_RUN=1`: bildirim yok, kayıt + işlem bandı + gece lab hesabı açık |
| Şirket | **Neorka Medikal Yazılım Ltd. Şti.**, iletişim info@neorka.com.tr (yasal metinlerde veri sorumlusu ve hizmet sağlayıcı). Adres henüz metinlerde yok |
| Durum | **Beta** (10 Ara 2026): 1–2 Türk kripto topluluğu kişisine davetle kapalı deneme. Uygulamada "beta" etiketi, yasal metinler "beta sürümü" notuyla |
| Ürün sahibi | Utku. Yazılımcı değil (tasarımcı/mühendis). Türkçe, kısa ve net cevap, küçük adımlar, telefonda denenebilir çıktı ister |

## 2. Ürün kararları (değiştirmeden önce sor)

| Karar | Tarih |
|---|---|
| Grafik, çizim ve **fiyat alarmları ücretsiz ve sınırsız** (yalnızca kötüye kullanım sınırı: 200 etkin alarm). Para yalnızca AI ve sunucu gerektiren özelliklerden | 7 Ara |
| **Pro: 299 ₺/ay, 2.990 ₺/yıl** → günde 200 AI sorusu + Isınma + 7/24 akış alarmları + tarayıcı + sabah brifingi. Şu an "yakında"; satış yok | 7 Ara |
| **Reklam yok.** İleride belki tek, lisanslı, açıkça etiketlenmiş bir borsa ortaklığı | 7 Ara |
| Ödeme sağlayıcı önerisi: **iyzico** (ya da daha iyi teklif gelirse PayTR). Paddle kripto/trading için ret riski taşıyor; Lemon Squeezy kapanıyor | 7 Ara |
| Ücretsiz AI: hesap başına **toplam 5 soru**; takip turları (düzeltme, sonuç yorumu) haktan düşmez | 6–7 Ara |
| Yeni kullanıcı **Sade** görünümle açılır; eski kullanıcılar Uzman kalır | 7 Ara |
| Masaüstünde Asistan sağ panelde değil, soru çubuğunun üstünde **kendi penceresinde** | 7 Ara |
| Sadeleştirme denemesi (10 madde: likidite soluk, fiyat satırı yalnızca imleçte, tek alt panel vb.) **reddedildi**, `arsiv/deneme-sade-gorunum.html` | 8 Ara |
| SPK dili: al/sat, hedef/stop, "fırsat" yok. Geçmiş istatistiğinin yanında her zaman "Geçmiş, geleceğin garantisi değildir." | baştan |

## 3. Dosya haritası

### Sayfalar
| Dosya | Ne |
|---|---|
| `app.html` | **Ana uygulama** (ayrıntı §4) |
| `index.html` | Tanıtım: özellikler, örnek AI konuşması, planlar (Pro 299/2.990, yakında). Girişliyse "Giriş" yerine "Hesabım" |
| `hesap.html` | Hesap: plan, AI kullanımı, Pro ilgisi, **verilerimi indir** (alarmlar ve Pro verileri dahil), hesap silme. `noindex` |
| `yonetim.html` | Yönetici paneli (`is_admin`): KPI'lar, 30 gün grafiği, **ürün ölçümleri** (aktivasyon, tutunma, giriş), **uygulama hataları**, kullanıcı listesi ve Pro/AI işlemleri. `noindex` |
| `gizlilik.html`, `kosullar.html` | KVKK aydınlatma ve kullanım koşulları **taslakları**: `[köşeli]` alanlar boş, hukuk kontrolü bekliyor. Girişte koşullar onayı metni var |
| `404.html`, `robots.txt`, `sitemap.xml`, `img/og.jpg` | Arama/paylaşım. `robots.txt` ancak kök alan adında etkili (github.io alt yolunda değil) |
| `ai.html`, `yeni.html` | `app.html`'e yönlendirme |
| `frekans.html` | Frekans/Fourier ekranı (askıda; 21 Ara'dan beri menüde yok, adresle açılır). Test kancası `?test=1` → `__fr` |
| `izleme.html` | Sunucu izleme: işlem bandı saat şeritleri (48 saat), kayıtlar, sunucu durumu. `/ozet` okur. `__iz` |
| `likidasyon.html` | Likidasyon geçmişi (deneme, yan menüde): parite/tüm piyasa, 24 sa–30 gün, borsa seçimi; zaman çizelgesi, fiyat seviyesi haritası, en büyükler, son 24 saatin en çok likidasyon olan 30 paritesi. `liq_view` okur (anon); fiyat tarayıcıdan Binance/Bybit mumu. `__liq` |
| `lab.html` | Laboratuvar: akış süzgeci doğrulaması (karar + günlük IC), veri kalitesi, günlük spektral özet. `lab_daily` okur (anon) |
| `arsiv/` | Eski sayfalar ve reddedilen denemeler (`arsiv/README.md`). Servis çalışanı kaydetmezler |

### Paylaşılan / yapılandırma
| Dosya | Ne |
|---|---|
| `expr.js` | Gösterge ifade dili `TFAExpr.create(ctx)` → `parseExpr`, `evalSeries`, `evalNode`, `marks`. **Uygulama ve sunucu aynı dosyayı kullanır** (tarama = grafikteki hesap) |
| `config.js` | Supabase URL + publishable key (herkese açık değerler) |
| `sw.js` | Service worker. HTML/JS önce ağdan (`cache:'no-cache'`; GitHub Pages'in 10 dk önbelleği beklenmez), diğerleri önce önbellekten; borsa API'lerine dokunmaz. `push` + `notificationclick`. **`CACHE` sürümünü her yayında artır** (şu an `tfa-v52`). Kayıt `updateViaCache:'none'` |
| `manifest.json`, `icons/` | PWA, `start_url = app.html` |

### Supabase
| Dosya | Ne |
|---|---|
| `supabase/schema.sql`, `schema_v2.sql` | v1/v2 taban (elle uygulandı; migration klasöründe değil): profiles, user_state, ai_log, ai_take/ai_refund, is_admin, admin_*, pro_interest, delete_me |
| `supabase/migrations/` | **Yeni şema buraya**, `YYYYMMDDHHMMSS_ad.sql`. CI uygular, uygulananlar tekrar çalışmaz. Hepsi idempotent yazıldı |
| `…20261205120000_v3_olcek.sql` | ai_log indeksleri, admin sorguları tek geçiş, `ai_rate` (kullanıcı başına dakikalık sınır) |
| `…20261205130000_alarmlar.sql` | `alerts`, `push_subs`, `alert_log`, `app_kv` (VAPID, kilit), `alerts_apply`, `alerts_lock`, pg_cron `tfa-alerts` (her dakika → `alerts-run`) |
| `…20261206120000_ai_duzeltme.sql` | `ai_log.fix` (takip turu) |
| `…20261207120000_hata_takibi.sql` | `client_errors`, `log_client_error` (anon; dakikada 300 genel sınır), `admin_errors`, 30 gün temizlik |
| `…20261207140000_alarm_sinirsiz.sql` | `alerts_limit`: plan ayrımı yok, 200 etkin alarm/kullanıcı |
| `…20261207160000_pro_sunucu.sql` | `is_pro(uid)`, `flow_alerts`/`flow_log`, `scans`/`scan_hits`, `brief_prefs`/`briefs`; ekleme yalnızca Pro (RLS); `pro_rules()`, `flow_fire` (bekleme veritabanında), `flow_sent` |
| `…20261207180000_guvenlik.sql` | `is_pro` girişsiz erişime kapatıldı |
| `…20261209120000_sinirlar_geribildirim.sql` | Kötüye kullanım sınırları: `track_event` cihaz başına günde 300, genel dakikada 1000 / günde 200 bin; `log_client_error` aynı hata saatte 50, genel dakikada 100 / günde 20 bin. `feedback` + `send_feedback` (anon; cihaz başına günde 10, genel saatte 200), `admin_feedback`, `admin_feedback_mark` |
| `…20261210120000_veri_kaydi.sql` | **Veri kaydı:** `flow_1m` (1 dk alış/satış $, 30 gün), `flow_1h` (saatlik özet + likidasyon ve büyük işlem toplamları, süresiz), `liq_log` (365 gün), `big_trades` (180 gün); `rec_write(jsonb)` toplu yazma (yalnızca service_role, tekrarlara dayanıklı), `flow_rollup(hours)`; pg_cron `tfa-flow-rollup` (saat başı +2), `tfa-rec-clean` (gece). Tablolar boş; kayıt iş sunucusu `RECORD=1` ile başlar |
| `…20261213120000_haber.sql` | **Haber takibi:** `news_sources` (istemci yalnızca id/ad okur), `news_items` (başlık + bağlantı, pariteler, o anki fiyat; herkes okur, yalnızca sunucu yazar), `news_for(sym, from, to)`; pg_cron `tfa-news-clean` (365 gün). 3 RSS kaynağı açık, Binance duyuruları kapalı. Toplama iş sunucusu `NEWS=1` ile başlar |
| `…20261213140000_haber_toplayici.sql` | **Haber toplayıcı devrede:** kaynak sağlığı sütunları (`last_at/ok/err/n`), 8 RSS + 3 Google Haberler kaynağı, Binance duyuruları açık, `news_lock`, `news_latest(sym, lang, limit)`, pg_cron `tfa-news` (3 dk) → fonksiyon `news-run` (ortak kod `_shared/news.ts`). Sayfa: `haberler.html` |
| `…20261213160000_haber_askida.sql` | **Haber modülü askıda** (ürün sahibi, 13 Ara): `tfa-news` zamanlayıcısı kaldırıldı, kaynaklar kapalı; veri ve kod duruyor, sayfalar `arsiv/`'de, uygulamadaki bağlantı kaldırıldı. Bkz. `docs/haber-modulu.md` |
| `…20261214120000_akis_saniye.sql` | **Saniyelik akış kaydı** (akış süzgeci doğrulaması): `flow_1s` (parite + dakika başına 60'lık diziler: alış $, satış $, işlem sayısı, fiyat; yalnızca service_role), `flow1s_write(jsonb)`, 14 gün saklama (`tfa-flow1s-clean`). Boş; iş sunucusu `FLOW1S=1` ile yazar |
| `…20261215120000_frekans_okuma.sql` | **Frekans okuma kapısı**: `flow1s_recent(p_sym, p_min)` — tek paritenin en fazla son 20 dk saniyelik akışı (alış $, satış $, işlem sayısı; fiyat yok), girişsiz de çağrılabilir. `flow_1s` tablosu kapalı kalır. `frekans.html` açılışta bunu okur |
| `…20261216120000_lab.sql` | **Laboratuvar:** `lab_daily` (day, sym, kind ∈ quality/flow_ic/spectral/lag, data jsonb, version); herkes okur, yalnızca sunucu yazar |
| `…20261221120000_likidasyon.sql` | **Frekans askıda, likidasyon kaydı (21 Ara):** `flow_1s` boşaltıldı; `liq_log` yeniden kuruldu (id/qty yok, 100 $ altı yok, 30 gün, dizin `(sym,t)` + BRIN `t`); `rec_write` buna göre; saklama `flow_1m` 3 g, `big_trades` 7 g, `flow_1h` 60 g (CLUSTER ile dosyalar sıkıştırıldı); okuma `liq_view(p_sym, p_hours≤720, p_ex, p_bucket_min, p_bins)` → jsonb (series, levels, big, top), girişsiz |
| `…20261220120000_guvenlik_3.sql` | **Güvenlik taraması (20 Ara):** hediye Pro için e-posta sadeleştirme (`email_norm`: +etiket, Gmail noktaları) ve tek kullanımlık alan adı engeli (`email_disposable`); `alerts-run` yalnızca `x-cron-key` ile (anahtar `app_kv.cron_key`, `tfa-alerts` zamanlayıcısı gönderir); yazma kuralı olmayan 14 tabloda anon/authenticated yazma yetkisi geri alındı |
| `…20261207200000_olcum.sql` | `events` (anonim ölçüm), `track_event` (ad listesi, `open` günde bir, dakikada 3000 genel sınır), `admin_metrics`, 180 gün temizlik |
| `supabase/functions/ai/index.ts` | AI aracı: kullanıcı doğrulama → hız sınırları (kullanıcı 6/dk, genel 60/dk; hak düşmeden önce) → kota → model zinciri (her hatada sıradaki; JSON modu reddedilirse düz) → 45 sn zaman aşımı, hata olursa hak iadesi. `fix:true` takip turu: son normal soru 120 sn içinde ve ondan sonra ≤1 takip varsa ücretsiz |
| `supabase/functions/alerts-run/index.ts` | Dakikalık fiyat alarmı: borsalardan tek istekle tüm fiyatlar, `last_px` kesişimi, bekleme, Web Push, push yoksa e-posta (Resend, isteğe bağlı). `GET ?vapid=1`, `POST {test:true}` |
| `supabase/functions/_shared/webpush.ts` | Bağımlılıksız Web Push (RFC 8291 + VAPID ES256). VAPID anahtarı ilk çağrıda üretilip `app_kv`'ye yazılır |
| `supabase/config.toml` | `verify_jwt = false` (ai, alerts-run; jetonu fonksiyonlar kendisi doğrular) |

### Sunucu, araçlar, CI
| Dosya | Ne |
|---|---|
| `server/` | İş sunucusu (Deno 2.9.6, 25 birim testi): `events.ts` (Binance tüm piyasa likidasyon/fiyat/fonlama, Bybit, OI), `rules.ts` (`Engine`: liq, liq_sum, move, funding, oi, oi_regime), `scan.ts` (hacme göre ilk 150 parite, son kapanmış mum), `brief.ts`, `recorder.ts` (1 dk mum alış/satış, büyük işlem ≥100/250 bin $, likidasyon; 5 sn toplu yazma, 20 bin satır tampon, açılışta son 60 dk boşluk doldurma), `news.ts` (haber: RSS, Bluesky, X (jetonla), Binance duyuruları; parite bulma, tekrar süzgeci), `main.ts` (`/health`, `DRY_RUN=1`, `RECORD=1`, `REC_TOP=50`, `REC_BIG=20`, `NEWS=1`, `X_BEARER`), `Dockerfile` (bağlam: repo kökü), `fly.toml` (Frankfurt, uygulama `gogili-worker`, `[env]`: DRY_RUN=1, RECORD=1, FLOW1S=1, NEWS=0). Dağıtım `.github/workflows/fly.yml`: `FLY_API_TOKEN` secret'ı varsa main'e server/ değişikliğinde; Supabase sunucu anahtarını `SUPABASE_ACCESS_TOKEN` ile okuyup Fly gizli ayarına yazar. `DRY_RUN=1` yalnızca bildirimleri kapatır, kayıtlar yazılır. |
| `server/` (devam) | `spectral.ts` (FFT, bantlar, `decompose`, koherans, IC), `tape.ts` (ham işlem bandı: `/data/tape/SYM/gün/SS.csv`, saat bitince `.csv.gz`, kalite json, açılışta birleştirme), `lab.ts` (gece hesabı: kalite, Welch, β, entropi, Fano, ritim, öncülük, akış IC, karar), `akis-dogrula.ts`, `bant-oku.ts` (CLI). `main.ts` uçları: `/health`, `/ozet` (herkese açık, CORS), `/tape…` (Bearer service key). Ek ortam: `FLOW1S=1`, `TAPE=1`. LAB işi açılıştan 90 sn sonra, sonra saatte bir; bitmiş son 3 UTC gününden eksik olanı yazar (`LAB_V` artınca yeniden). Elle tanı: `.github/workflows/fly-tani.yml`. Toplam 54 sunucu testi |
| `tools/ai-eval.mjs` + `ai-cases.json` (temel 25) + `ai-cases-zor.json` (zor 25) | Gerçek modelle AI ölçümü. `OPENROUTER_KEY=… node tools/ai-eval.mjs model1,model2 [temel,zor]` |
| `tools/or-models.mjs` | OpenRouter'da JSON modu destekleyen ucuz güncel modeller |
| `tests/` | Playwright uçtan uca testler (§7) |
| `.github/workflows/test.yml` | Her push: Playwright (telefon + masaüstü) + sunucu tip kontrolü ve testleri. docs/arsiv/md değişikliklerinde çalışmaz |
| `.github/workflows/supabase.yml` | `main`'e `supabase/**` gelince: link → db push (dry-run, sonra gerçek) → tüm fonksiyonları yükle. CLI **3.5.0'a sabit**, `db push --remote`. Secrets: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` (ekli) |
| `.github/workflows/ai-eval.yml` | Elle: Actions → AI ölçümü (models=`liste` → güncel modeller). Secret: `OPENROUTER_KEY` (ekli) |

## 4. `app.html` mimarisi

Tek ana `<script>`; kodun tamamı en dışta bir `{ … }` bloğunda. **Yeni kodu bu bloğun içine ekle.** Bloktan önce iki küçük betik var: hata yakalayıcı (ana betik çökse de çalışır) ve `expr.js`.

### Durum
- `S` (localStorage `aiS`): ex, sym, tf, view, sym2, ex2; katmanlar `hm pr dl xr oi cn gh ht rg lp`; `cnH` (ufuk), `mode` ('sade'|'uzman'), `uz` (uzmanın katman seçimi), cihaza özel `tab sdTab dhR nbR ohR stR mini`.
- `bars`: `{time (yerel sn = UTC + TZ), open, high, low, close, volume, tb}`; `tb` taker-buy, yalnızca Binance.
- Diğer anahtarlar: `tfaInds`, `favs`, `cizim_<SYM>`, `aiobj_<SYM>`, `aiChat`, `tfaAlerts`, `tfaSyncAt`, `tfaAid` (anonim ölçüm), `tfaOnb`, `tfaAIkey/tfaAImodel` (yalnızca Supabase yokken).

### Çizim hattı
- İki canvas: `base` (grafik), `over` (imleç). `dirty(true)` → rAF → `drawBase()` / `drawOver()`.
- Koordinat: `xOf(i)`, `iOf(x)`, `yOf(p)`, `pOf(y)`; düzen: `pw, ph, pTop, pBot, pb, dh, oh, ih, nb, lh, bh, ty`, `AXW=76`, `AXH=26`, `VOLF=.2`.
- `layout()`: telefonda `curTab()` ile tek alt panel; geniş ekranda (`WIDE()` ≥1100 px) hepsi; yatay telefonda (`LAND()`) hiçbiri.
- `drawBase()` sırası: ızgara → **gelecek alanı** (son mumun sağı hafif mor zemin + kesikli "şimdi" çizgisi) → ısı haritası → bantlar → üst zaman → EMA (ince, soluk) → hacim (baskı açıksa alış/satış payına bölünmüş) → **mumlar** (aygıt pikseline hizalı, en az 1 px boşluk, geniş gövdede yuvarlak köşe, hep düz renk) → göstergeler → profil (duvar etiketi sağ kenarda) → uyumsuzluk noktaları → akış → koni → **hayalet** → çizimler → AI çizimleri → alarmlar → `LBL.flush` → paneller → eksenler → `rings()`.
- Hayalet: gelecek alanında **içi boş ortanca mumlar** (5 benzer anın her adımdaki ortancası, uzaklaştıkça soluk) + benzer anların zarfı (mor bant) + tek özet etiketi. Grafikte H1–H5 ya da geçmiş işaretleri yok (panelde var). Otomatik ölçek hayalet aralığını kapsar.

### Modüller
| Modül | Ana fonksiyonlar |
|---|---|
| Veri | `EX[ex].rest/ws/depth/tk`, `getJson`, `BN_HOSTS`, `load()`, `connect()`, `gen` (eski istekleri iptal) |
| Isı haritası | `hmStart` (2 sn'de bir derinlik), `drawHeat`, `drawBands`, `drawProfile` |
| Etiketler | `LBL` (begin/add/obstacle/flush): 16 yuvadan çakışmasız seçim (`slots`: 0 sağ, 1 sol, 2 sağ-üst, 3 sağ-alt, 4 üst, 5 alt, 6 sol-üst, 7 sol-alt). Açıklama paneli `S.lp` (`#lbPanel`, `renderLb`) |
| Röntgen/akış | `flStart`, `onTrades`, `onLiqs`, `makeEvent`, `renderFeed`, `flowTip` |
| Baskı | `calcDelta`, `calcStat`, `drawDelta`, `drawDivMarks` (küçük noktalar) |
| Pozisyon | `pozStart`, `pozOn()` (çizim) / `pozData()` (veri; Sade'de de) — yalnızca `binancef` |
| Balinalar | `whStart`, `whTrade`, `whTick`, `whTop`, `drawWh`, `whHTML`; `whKeep` zaman dilimi değişince adayları korur |
| Opsiyon beklentisi | `ivStart`, `ivParse`, `ivAt`, `ivNow`, `drawIv`, `ivLine`; koni (`S.cn`) açıkken çalışır |
| Koni / Hayalet | `calcCone`/`drawCone`; `calcGhost(skipOI)`/`drawGhost` |
| Üst zaman | `HT`, `htfStart`, `htfCalc`, `htfInfo`, `drawHTF` (eksen etiketleri `AXT`), `COMBO` |
| Halkalar / Şu an | `ringData()`, `nowLine(html)` (rejim → en yakın seviye → likidasyon/sert hareket → alıcı gücü → pozisyon; en fazla 4 parça), `rings()` |
| Sade / Uzman | `SADE()`, `LAYK`, `setMode()`; Sade'de katmanlar kapalı ama üst zaman, akış, pozisyon verisi toplanır |
| İlk açılış | `ONB` (3 adım), `onbShow/onbEnd`; yalnızca ilk kez gelen kullanıcı (`FIRST`), `?onb=1` zorlar |
| Göstergeler | `XP = TFAExpr.create(...)`, `calcInds` (işaret istatistiği `r.stat`), `drawIndPrice`, `drawOsc` |
| AI çizimleri | İlke: **model neyin çizileceğine karar verir, fiyatı uygulama mum verisinden hesaplar.** `AN` (levels, trendline, channel, vprofile, avwap, fib, heat_zones, note), `runAN` (`tf` ile başka zaman dilimi), `aio` (`aiobj_<SYM>`; `src` ile yeniden hesap), `aioPrice` (çizime alarm), `drawAIO` |
| AI | `AI_SYS`, `screenCtx()` (Şu an özeti dahil), `askAI(q, fix)`, `parseReply`, `applyActions(list, snap?)` → `{done, errs, notes, snap, an}`, `undoAI`. `aiSend`: bir kez **düzeltme turu**, analizden sonra **yorum turu** (`#aiCm`). `aiSuggest`/`renderSug` (duruma göre öneriler) |
| Asistan arayüzü | Tek sohbet paneli `#aiOut` (`#aiHead`: kalan hak, Temizle, ✕ · `#aiOutIn` balonlar · `#aiFoot` uyarı). Kendiliğinden kapanmaz; telefonda grafiğe dokununca kapanır, `#chBtn` açar. `chRender`, `chTurn`, `chShow`/`chHide`; `CH.cur` süren ya da kaydedilmeyen tur (bekleme, hata + Tekrar dene, giriş uyarısı). Son turda Geri al ve 3 devam önerisi (`.aiNxB`). Yatay telefon: `#aiFab` |
| Sohbet kaydı | `CH.list` (`aiChat`, en fazla 100, en yeni önce, hesapla senkron): tüm turlar `{t,q,a,c(yorum),d(sonuçlar),n,e,m,sym,tf,u}`. Eski kayıtlar (yalnızca q/a) da okunur |
| Çizimler | 13 araç (`TOOL`): t, ray, ext, h, hr, v, r, ch (paralel kanal, `w` fiyat farkı), fib, m (ölçüm), txt (`tx`), au/ad. Araç çubuğu kategorili (`TCAT`: line, zone, note; `#toolFly`), kategori düğmesi son aracı gösterir (`tfaToolCat`). Stil `st {c, w, d}` seçim çubuğundaki Stil panelinden; araç başına son stil `tfaDrawSt`. Kayıt `cizim_<sym>` (senkron) |
| Sağ panel (masaüstü) | `#sdState` (Şu an + 4 kart, sabit) + `#sdTabs`: Açıklamalar, Olaylar (rozet), Ayrıntı (`#sdMore`). `sdTabs()`, `sdGo()` |
| Alarmlar | `AL`, `alAdd`, `alTick`, `alOnEvent`, `alOnLiq`, `alFire`, `alNotify`, `alPull/alPush`, `alSubscribe`, `alUI`, `drawAlarms` |
| Hesap / senkron | `sb`, `ACC`, `accUI`, `syncPush` (2,5 sn gecikmeli), `syncPull`: cihaza özel ayarlar (`DEV_K`) senkrona girmez; **yalnızca ekrandaki grafiği değiştiren fark varsa** sayfa yeniden yüklenir (aksi hâlde açılışta kasılma oluyordu) |
| Geri bildirim | `FB`, `fbOpen(kind)`, `fbSend` (`rpc/send_feedback`, bağlam: parite, tf, mod, ekran, sürüm). Katman menüsünün altında `#fbBtn`, `app.html#geribildirim`, hesap sayfasında bağlantı. Yönetimde "Geri bildirim" listesi (okundu/çözüldü) |
| Veri hatası | `dataErr(sym, ex, e)`: `load()` başarısızsa grafikte kart: sebep (ağ / bölge / parite yok), Tekrar dene, `ALT_EX` ile diğer borsa |
| Davet | `?ref=ad` ilk gelişte `localStorage.tfaRef`'e yazılır (küçük harf, `[a-z0-9_-]`, ≤32), her ölçüm olayına `props.ref` eklenir. Yönetimde "Davet bağlantıları" (`admin_refs`, migration `20261210140000_davet.sql`) |
| Ölçüm | `track(name, props)`: anonim `tfaAid`; open (günde 1), ai_ask, ai_draw, alert_add, login, onb_*, mode |
| Hata takibi | Ayrı betik: `error`/`unhandledrejection` → `log_client_error`; sayfa başına 5, tekrar yok; yerel/test'te kapalı |
| Yatay telefon | `LAND()`, `placeLand()` (durum şeridi üst bara), `#aiFab` |
| Test kancası | `app.html?test=1` → salt okunur `window.__tfa` (bars, aio, inds, S, drawings, alerts) |

### AI eylem şeması (`AI_SYS` ile `applyActions` birlikte değişir)
`pair{sym,ex?}` · `tf{tf}` · `layer{name,on}` · `horizon{n}` · `view{mode,sym2?}` · `hline{price}` · `zone{from,to}` · `alert{price,cond?}` · `clear_drawings` · `fit` · `indicator{spec}` · `remove_indicator{id}` · `clear_indicators`
Analiz (fiyat almaz): `levels{n?,bars?,tf?}` · `trendline{dir?,bars?,tf?}` · `channel{bars?,tf?}` · `vprofile{bars?,tf?}` · `avwap{from,bars?,tf?}` · `fib{bars?,tf?}` · `heat_zones{n?}` · `note{text,bars_ago?,price?}`
Düzenleme: `remove{id|ids}` · `update{id,…}` · `alert_on{id,level?}` · `clear_ai`
Gösterge `spec`: `{id, title, plots:[{expr, pane:'price'|'osc', color?, name?, style}], levels?, marks?:{when:[{a,op,b,k?}], pos, color, fwd?}}`

## 5. Veri kaynakları ve tuzaklar
- **Binance Vadeli WS:** `wss://fstream.binance.com/market/ws/…` ve `/market/stream?streams=…` (eski `/ws` yolu 23 Nisan 2026'dan beri mum göndermiyor). 30 sn sessizlikte yeniden bağlanma.
- **Binance Spot:** `BN_HOSTS` yedekli. Bir kullanıcı ağında "Failed to fetch" görüldü.
- **Bybit:** v5; `tb` yok → baskı katmanı kapalı. Pozisyon katmanı Bybit Perp'te de var: OI geçmişi `/v5/market/open-interest` (coin cinsinden, en fazla 3×200), oran `/v5/market/account-ratio` (tüm hesaplar, büyük trader değil), fonlama ve canlı OI `/v5/market/tickers`.
- **Emir defteri (ısı haritası, derinlik):** canlı fark akışından yerel defter (`lbOpen`): Binance Spot `<sym>@depth` (1 sn), Binance Vadeli `wss://fstream.binance.com/public/stream?streams=<sym>@depth@500ms` (derinlik `/public` yolunda), Bybit `orderbook.200` (spot) / `orderbook.1000` (perp). Binance'te REST anlık görüntüsüyle eşitleme ve ardışıklık denetimi (spot `U = önceki u + 1`, vadeli `pu = önceki u`). Akış 3 kez düşerse o parite için REST'e (2 sn) kalınır; katman kapalıyken ve sekme gizliyken akış kapanır. Isı haritası düğmesinde "canlı akış" yazısı akışın çalıştığını gösterir.
- **BtcTurk (TL pariteleri):** mum `graph-api.btcturk.com/v1/klines/history` (`resolution` dakika: 1, 5, 15, 60, 240, 1440, 10080), canlı fiyat `wss://ws-feed-pro.btcturk.com/` işlem kanalı (`[151,{type:151,channel:'trade',event:<parite>,join:true}]`, mesaj `[422,{P,A,S,D}]`); BtcTurk'te mum akışı yok, son mum işlemlerden güncellenir. Emir defteri REST `api.btcturk.com/api/v2/orderbook` (100 kademe, en sık 4 sn). **BtcTurk REST tarayıcıya CORS izni vermiyor:** mum, fiyat listesi, emir defteri ve USDT/TL kuru `supabase/functions/btcturk` aktarıcısından geçer (`btJson`: önce aktarıcı, olmazsa doğrudan adres; girişsiz, `verify_jwt=false`, yalnızca bu üç GET). WebSocket CORS'a tabi değil, doğrudan bağlanır. Pozisyon ve likidasyon yok; sunucu fiyat alarmı yok (alarm yalnızca uygulama açıkken).
- **Hyperliquid (Balinalar katmanı, `S.wh`, varsayılan kapalı):** `POST https://api.hyperliquid.xyz/info` (anahtar yok; IP başına dakikada 1.200 ağırlık, `clearinghouseState` 2, `meta` 20) ve `wss://api.hyperliquid.xyz/ws` `trades` kanalı (her işlemde `users: [alıcı, satıcı]`; 50 sn'de bir `{"method":"ping"}`). 100 bin $ üstü işlem yapan adresler aday olur (en fazla 80), 10 sn'de en fazla 4 adresin pozisyonu okunur; 100 bin $ üstü en büyük 12 pozisyonun likidasyon fiyatı grafikte kesikli çizgi (kırmızı long, yeşil short), bilgi şeridinde özet. Coin = taban varlık (`1000PEPE` → `kPEPE`); yalnızca USDT/USDC/FDUSD paritelerinde. Adres hiçbir yerde gösterilmez. Şart (app.hyperliquid.xyz/terms, 15 Haziran 2026) yalnızca arayüzü kapsıyor; veri gösterimini ya da ticari kullanımı sınırlayan madde yok, 3.1.8 hız sınırını aşan otomatik kullanımı yasaklıyor. Kısıtlı kişiler: ABD, Ontario, yaptırımlı ülkeler (Türkiye değil).
- **Bybit opsiyonları (koni üstünde opsiyon beklentisi):** `GET https://api.bybit.com/v5/market/tickers?category=option&baseCoin=<X>` dakikada bir, yalnızca koni açıkken. Sembol `BTC-27DEC26-100000-C(-USDT)`, vade 08:00 UTC. Her vadede dayanağa en yakın kullanım fiyatının `markIv` ortalaması = başa baş IV; koni ufkuna göre vadeler arası toplam varyansla ara değer. Konide turuncu noktalı ±1σ çizgisi (fiyat × e^(±IV·√t)), bilgi şeridinde yıllık IV ve ufuktaki ±% hareket. Opsiyonu olmayan taban varlık 30 dk tekrar sorulmaz. **Şart:** bybit.com hizmet şartları (BVAPO, 30 Kasım 2026) 7.1(b): piyasa verisini de kapsayan "Material" yalnızca kullanıcı için, Bybit'in yazılı izni olmadan dağıtılamaz; 6.2 üçüncü kişiye erişim sağlamayı yasaklıyor. Tüm Bybit katmanları için hukuki görüş bekleniyor. Deribit (üyelik şartları 2.10, yazılı izin olmadan gösterim yasak) bu yüzden kullanılmadı.
- **TL primi:** BtcTurk X/TL ÷ (Binance X/USDT × BtcTurk USDT/TL) − 1, yalnızca BtcTurk'ün TL paritelerinde (`tlpStart`, 15 sn). Bilgi şeridinde, Şu an cümlesinde ve halkaların yanında.
- **Likidasyon:** Binance tüm piyasa akışı parite başına saniyede en fazla 1 emir gönderir → toplamlar gerçeğin altında.
- **OI** kontrat adediyle sınıflandırılır. **Zaman:** mum zamanları yerel saate kaydırılmış (`TZ`).
- Bu bulut ortamı borsalara ve gogili.app'e **erişemiyor**; uygulama doğrulaması sahte veriyle. GitHub API (`gh api`), `gogili-worker.fly.dev` ve Supabase MCP çalışıyor.

## 6. Supabase
- Proje `txzokjwyouzwyomntxse` (bölge bilinmiyor; kullanıcıya soruldu). Ücretsiz plan.
- Tablolar (hepsinde RLS): flow_1m, flow_1h, flow_1s, liq_log, big_trades, lab_daily, news_*, profiles, user_state, ai_log, pro_interest, alerts, push_subs, alert_log, app_kv, client_errors, flow_alerts, flow_log, scans, scan_hits, brief_prefs, briefs, events.
- Kota: ücretsiz toplam 5 (`FREE_AI_LIMIT`), Pro günde 200 (`PRO_AI_DAILY`). Süresi dolan Pro `ai_take`'te ücretsize döner.
- `ai` secrets: `OPENROUTER_KEY` (zorunlu), `AI_MODEL` (boş bırakılmalı → kod varsayılanı), `AI_USER_PER_MIN`, `AI_GLOBAL_PER_MIN`, `ALLOWED_ORIGINS` (varsayılan `https://gogili.app,https://aimech-ukpc.github.io`). `alerts-run`: `RESEND_KEY`, `ALERT_FROM` (isteğe bağlı).
- Auth: Site URL / Redirect gogili.app'e göre olmalı (alan adı değişiminden sonra kontrol edilmedi); e-posta bağlantısı (`signInWithOtp`) + Google. **Özel SMTP yok, captcha yok** (lansman engeli).
- Yönetici: `update public.profiles set is_admin = true where email = '…';`
- **Yerel SQL testi:** bu ortamda Postgres var (`service postgresql start`, veritabanı `tfa`, sahte `auth` şeması; `auth.uid()` = `current_setting('test.uid')`; `service_role` BYPASSRLS). Migration'ı `sudo -u postgres psql -d tfa -v ON_ERROR_STOP=1 -q < dosya.sql` ile iki kez çalıştır (idempotent mi).

## 7. Test ve yayın
- **Uçtan uca:** `npm ci && npx playwright test` (~130 test; telefon 390×780 + masaüstü 1280×800). `tests/fixture.mjs`: sahte mumlar (3000×15m), sahte WebSocket (`window.__px(c)`), sırayla dönen sahte AI cevapları (`ai: { r: [...] }`, istekler `page.aiCalls`), `settings` (null = ilk kez gelen kullanıcı), `query`. Her testte sayfa hatası olmamalı. `tests/sync.spec.mjs` senkron/yeniden yükleme.
- **Sunucu:** `cd server && deno test && deno check main.ts` (npx ile: `npx -y deno@2.9.6 …`).
- **Görsel kontrol:** geçici bir `tests/zz.spec.mjs` ile ekran görüntüsü al, işin bitince sil. Yavaş telefon için CDP `Emulation.setCPUThrottlingRate {rate:4}`; profil için `Profiler.start/stop`.
- **Yayın akışı:**
  1. Çalışma dalında commit, `git -c push.negotiate=true push origin <dal>`.
  2. `Test` iş akışı **yeşil** olunca `main`'i o commit'e ilerlet (`git push origin <sha>:refs/heads/main`). PR açılmaz.
  3. `supabase/**` değiştiyse Supabase iş akışının bitmesini bekle, adım sonuçlarına bak.
  4. Yalnızca `docs/` değiştiyse test çalışmaz; doğrudan `main`'e itilebilir.
  5. Her yayında `sw.js` `CACHE` artır.
  - İzleme: `gh api "repos/aimech-ukpc/freeingview/actions/workflows/test.yml/runs?head_sha=<TAM sha>"` (kısa sha çalışmaz).

## 8. Kurallar ve tercihler
- **Ürün sahibi açıkça "yayınlama" derse `main`'e birleştirme**; çalışma dalına push serbest (Pages yalnızca `main`'den yayınlar). Aksi hâlde testler yeşil olunca otomatik birleştirme beklenir.
- **Büyük görsel değişiklikler önce deneme sayfasında** (`app.html` kopyası, ör. `deneme.html`, `noindex`); beğenilmezse `arsiv/`'e taşınır.
- Gizli anahtar repoya girmez; kullanıcıdan anahtar sohbette istenmez (GitHub/Supabase secrets'a kendisi ekler).
- Arayüz Türkçe; sayılar Türkçe biçim (80.140,20 · %2,96).
- Tasarım: koyu tema (zemin `#09090f`, eylem moru `#7c5cff`, vurgu `#22d3ee`), yeşil/kırmızı yalnızca piyasa yönü; Space Grotesk + Inter; dokunma hedefi ≥ 40 px; telefon öncelikli; kaydırmalı gezinme reddedildi.
- Yeni özellik → `tests/app.spec.mjs`'e testi. Mümkünse testin eski kodda başarısız olduğunu da göster.
- Commit mesajları Türkçe, sonunda:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_013HeV7Ti5H1fUowgzeoXsuG
  ```
  (Başka oturumda kendi oturum satırını kullan.)

## 9. Açık işler

Tam liste ve sahipleri: **`docs/lansman.md`** (A: engeller, C: yapılanlar, D: Pro, ardından 8 Aralık açık tespiti K1–K6, Y1–Y6, O, Z).

**Lansman engelleri (kullanıcı tarafı):**
1. Özel SMTP (Resend/Brevo) + kayıtta captcha (Cloudflare Turnstile). Kod entegrasyonu Claude'da.
2. Google OAuth onay ekranı "In production" mı? (kontrol edilmedi)
3. Sunucu fiyat alarmı canlıda denenmedi; Supabase bölgesi bilinmiyor.
4. Yasal metinler (köşeli alanlar, hukukçu), şirket, 18+ şartı.
5. Barındırma geçişi (29 Aralık'ta tamamlandı; `www` Cloudflare kuralıyla ana adrese gider): `npm run yayin` → `dist/` (yalnız `tools/yayin.mjs` içindeki listede olan dosyalar, sıkıştırılmış; yeni sayfa/dosya listeye eklenmeli). `wrangler.jsonc` bunu Cloudflare'e yayınlar: derleme `npm run yayin`, dağıtım `npx wrangler deploy`. Kalan: repoyu gizli yapmak. Önce Actions süresi çözülmeli: gizli repoda ücretsiz hesap ayda 2.000 dakika, bugünkü kullanım bunun üstünde.
   - Eski not: Barındırma: GitHub Pages ticari SaaS için şartlara aykırı → Cloudflare Pages + kendi alan adı; ardından repo gizli yapılabilir.

**Kod tarafında:** ~~cihaz başına sınır, geri bildirim, veri hata kartı, 18+~~ (9 Ara yapıldı). Ağır hesapları mum kapanışına alma **reddedildi**: ürün sahibi anlık akışkan hesaplamayı istiyor. Hata patlamasında e-posta Resend hesabını bekliyor.

**Pro (lansmandan sonra):** şirket + iyzico teklifi → ödeme webhook'u (`pro_until`) · sunucuda `DRY_RUN=0` (bildirimler) · Pro arayüzü (akış alarmı, tarayıcı, brifing ekranları).

**Laboratuvar:** ~23 Ara akış süzgeci kararı (`lab.html`) → ürün sahibine anlat; geçerse Pro'ya taşıma önerisi, geçmezse dürüstçe "işe yaramadı". Bant kalite raporu → Adım 2 / 3 (`docs/arastirma-lab.md`).

**AI:** test seti zorlaştırılabilir (çok turlu konuşma, yazım hataları). Model zinciri değişirse `tools/or-models.mjs` + ölçüm.

**Diğer:** tanıtım ekran görüntüsü eski (`img/ekran-telefon.jpg`); BtcTurk ve Hyperliquid eklendi ama bu ortamın ağ izni olmadığı için canlı doğrulanamadı; Deribit şartı yüzünden yerine Bybit opsiyonları eklendi (Bybit API'si bu ortamın tarayıcısına coğrafi engelli, canlı denenemedi).

## 10. Bilinen sınırlar
- Tarayıcı kapanınca canlı izleme ve ısı haritası birikimi durur (sunucu fiyat alarmı hariç).
- Bybit'te alıcı/satıcı ayrımı yok. Pozisyon katmanı Binance Vadeli ve Bybit Perp'te; Bybit'in long/short oranı tüm hesaplar içindir.
- Canlı emir defteri akışı gerçek borsaya karşı bu ortamdan denenemedi (yalnızca sahte veriyle test edildi).
- BtcTurk bu ortamdan denenemedi: tarayıcıdan doğrudan çağrıya (CORS) izin verip vermediği, mum `resolution` değerlerinin (5, 1440, 10080) ve işlem mesajındaki `S` alanının (0 alış, 1 satış) gerçekte bu anlama gelip gelmediği doğrulanmadı.
- Hyperliquid bu ortamdan denenemedi: tarayıcıdan `POST` (CORS ön isteği) kabul edip etmediği ve `recentTrades` isteğinin çalışıp çalışmadığı doğrulanmadı. Adaylar yalnızca uygulama açıkken görülen büyük işlemlerden geldiği için ilk dakikalarda liste boş ya da eksik olabilir; çapraz teminatlı pozisyonların likidasyon fiyatı hesap bakiyesiyle değişir.
- Senkronda çakışma çözümü yok: son yazan kazanır.
- Her canlı mum güncellemesinde tüm hesap yeniden yapılıyor (4× yavaş CPU'da ~33 ms/güncelleme); düşük segment telefonda pil.
- Testlerin tamamı sahte veriyle; gerçek veriyle uçtan uca test yok.
