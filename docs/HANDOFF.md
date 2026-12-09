# TFA — Teknik devir notu (handoff)

> Başka bir oturumun ya da geliştiricinin bu projeyi kaldığı yerden sürdürmesi için yazıldı. Tarih: 5 Aralık 2026.
> Ürünün ne olduğu, hedef kullanıcı ve iş modeli için önce `docs/tfa-urun-ozeti.md` dosyasını oku.

## 1. Hızlı bakış

| | |
|---|---|
| Ürün | TFA — Trading for All. Kripto vadeli için ham borsa verisinden kendi hesaplayan grafik uygulaması + AI asistanı |
| Canlı | https://aimech-ukpc.github.io/freeingview/ (tanıtım) · `app.html` (uygulama) |
| Repo | `aimech-ukpc/freeingview`, dal `main`. GitHub Pages `main`'den otomatik yayınlar (push'tan 1–2 dk sonra canlıda) |
| Ön yüz | Statik HTML. Derleme adımı ve paket yöneticisi yok. Her sayfa tek dosya, satır içi CSS ve JS |
| Arka uç | Supabase: Auth (Google + e-posta linki), Postgres (RLS), Edge Function `ai` |
| AI | OpenRouter (`openrouter/free` varsayılan). Anahtar yalnızca Supabase Secrets'ta |
| Ürün sahibi | Utku. Yazılımcı değil, tasarımcı/mühendis. Küçük, artımlı adımlar ve telefonda kullanılabilir çıktılar istiyor. Türkçe konuşulur |

## 2. Dosya haritası

| Dosya | Ne | Durum |
|---|---|---|
| `index.html` | Tanıtım sayfası (özellikler, örnek AI konuşması, planlar, yasal not) | **Canlı** |
| `app.html` | **Ana uygulama** (~2700 satır). Aşağıda ayrıntılı | **Canlı, asıl dosya** |
| `hesap.html` | Kullanıcının hesap sayfası: plan, AI kullanımı, Pro ilgisi, veri indirme, hesap silme | Canlı |
| `yonetim.html` | Yönetici paneli: KPI'lar, 30 günlük grafik, kullanıcı listesi, Pro/AI işlemleri | Canlı (yalnızca `is_admin`) |
| `kosullar.html` | Kullanım koşulları **taslağı** (köşeli alanlar + hukukçu). Girişte ve hesap sayfasında bağlantı | Hukuk kontrolü bekliyor |
| `docs/lansman.md` | **Lansman kontrol listesi** (sahip, durum). Lansmana kadar buradan yürü | |
| `robots.txt`, `sitemap.xml`, `404.html`, `img/og.jpg` | Arama ve paylaşım. Adresler github.io; alan adı alınınca güncellenecek | |
| `gizlilik.html` | KVKK aydınlatma metni **taslağı**, `[köşeli]` alanlar boş | Hukuk kontrolü bekliyor |
| `config.js` | Supabase URL + publishable key (herkese açık değerler) | Dolu |
| `supabase/schema.sql` | v1: profiles, user_state, ai_log, ai_take/ai_refund, yeni kullanıcı tetikleyicisi | Çalıştırıldı |
| `supabase/schema_v2.sql` | v2: is_admin, pro_until, note, pro_interest, delete_me, admin_* fonksiyonları | Çalıştırıldı; kullanıcı yönetici yapıldı |
| `supabase/migrations/` | **Yeni şema değişiklikleri buraya**, `YYYYMMDDHHMMSS_ad.sql` adıyla. CI uygular, uygulananlar tekrar çalışmaz. v1/v2 elle uygulandı ve burada değil (taban) | |
| `supabase/migrations/20261205120000_v3_olcek.sql` | v3: `ai_log` indeksleri, `admin_users`/`admin_daily` tek geçiş (imza aynı), `ai_rate` (kullanıcı başına dakikalık sınır; `profiles.ai_win`, `ai_win_n`) | CI ile uygulanacak. Yerel Postgres'te sahte `auth` şemasıyla test edildi |
| `supabase/functions/ai/index.ts` | AI aracı (Deno). Kullanıcıyı doğrular, hız sınırı (kullanıcı + genel, hak düşmeden önce), kota düşer, OpenRouter'a iletir. Model zinciri `AI_MODEL` (varsayılan `anthropic/claude-haiku-5.5,deepseek/deepseek-v4.1-flash-1017,google/gemini-3.8-flash,openrouter/free`): herhangi bir hatada sıradakine geçer; JSON modu (`response_format`) reddedilirse aynı model düz denenir; 45 sn zaman aşımı. `fix:true` = takip turu (düzeltme ya da yorum): son normal soru 120 sn içindeyse ve ondan sonra en fazla 1 takip varsa hak/hız düşmez, `ai_log.fix=true` yazılır | CI ile yüklenir. v3 SQL yoksa `ai_rate` adımı atlanır |
| `supabase/migrations/20261206120000_ai_duzeltme.sql` | `ai_log.fix` kolonu + `(user_id, at desc)` indeksi | Yerel Postgres'te test edildi |
| `tools/ai-eval.mjs`, `tools/ai-cases.json` | AI ölçümü: `app.html`'deki `AI_SYS` ile gerçek modele 25 Türkçe istek sorar; JSON, beklenen/yasak eylem, bilinmeyen gösterge fonksiyonu, işaret, tavsiye dili denetlenir. `OPENROUTER_KEY=… node tools/ai-eval.mjs model1,model2` | |
| `.github/workflows/ai-eval.yml` | Elle: Actions → AI ölçümü → Run workflow (model listesi girilir). `OPENROUTER_KEY` GitHub secret'ı gerekir, yoksa atlar. Sonuç özet sayfasında + `ai-eval-sonuc.json` | |
| `supabase/migrations/20261205130000_alarmlar.sql` | `alerts` (fiyat alarmları, RLS, sınır tetikleyicisi: ücretsiz 3 / Pro 50 etkin), `push_subs`, `alert_log`, `app_kv` (yalnızca service_role: VAPID anahtarı, kilit), `alerts_apply`, `alerts_lock`, pg_cron `tfa-alerts` her dakika → `alerts-run` | Yerel Postgres'te test edildi (cron kısmı hariç) |
| `supabase/functions/alerts-run/index.ts` | Dakikalık alarm çalıştırıcı: borsalardan tek istekle tüm fiyatlar (Binance F/Spot, Bybit Spot/Perp), `last_px` ile kesişim, tekrarlıda bekleme süresi, Web Push, push yoksa e-posta (Resend, isteğe bağlı). `GET ?vapid=1` açık anahtar; `POST {test:true}` + jeton deneme bildirimi. 45 sn kilit sayesinde dışarıdan çağrılması zararsız | CI ile yüklenir |
| `supabase/functions/_shared/webpush.ts` | Bağımlılıksız Web Push (RFC 8291 aes128gcm + VAPID ES256), WebCrypto. VAPID anahtarını fonksiyon ilk çağrıda üretip `app_kv`'ye yazar (elle anahtar gerekmez) | Node'da `http_ece` referansıyla şifre çözme ve imza doğrulandı |
| `supabase/migrations/20261207120000_hata_takibi.sql` | İstemci hata takibi: `client_errors` (RLS, doğrudan erişim yok), `log_client_error(...)` (anon+authenticated, boyut kırpma, genel dakikada 300 sınırı), `admin_errors(days)` (yalnızca yönetici; mesaj+dosya+satır gruplu, en fazla 100), pg_cron `tfa-errors-clean` 30 günden eskileri siler | Yerel Postgres'te test edildi |
| `supabase/migrations/20261207140000_alarm_sinirsiz.sql` | **Ürün kararı:** çizim ve alarm ücretsiz ve sınırsız, para yalnızca AI'dan. `alerts_limit` plan ayrımı yok; yalnızca kötüye kullanım koruması 200 etkin alarm/kullanıcı | |
| `supabase/migrations/20261207160000_pro_sunucu.sql` | Pro sunucu özellikleri: `is_pro(uid)` (tek yetki kaynağı), `flow_alerts` (+`flow_log`), `scans` (+`scan_hits`, aynı mum için tek kayıt), `brief_prefs` (+`briefs`). Ekleme/etkinleştirme RLS'te yalnızca Pro; okuma/silme/pasifleştirme herkese. `pro_rules()` (service_role, Pro süzgeçli), `flow_fire(id, detail)` → kayıt id ya da bekleme dolmadıysa null, `flow_sent` | Yerel Postgres'te RLS, süzgeç, bekleme test edildi |
| `expr.js` | **Gösterge ifade dili** (`TFAExpr.create(ctx)` → parseExpr, evalSeries, evalNode, marks). `app.html` ve `server/` aynı dosyayı kullanır; sw.js SHELL'de | |
| `server/` | **İş sunucusu** (Deno, henüz dağıtılmadı): `events.ts` (Binance tüm piyasa akışları, Bybit, OI → ortak olay), `rules.ts` (`Engine`: liq, liq_sum, move, funding, oi, oi_regime), `scan.ts` (tarayıcı: hacme göre ilk 150 parite, son kapanmış mum), `brief.ts` (ölçüm + AI metni), `main.ts` (bağlantılar, 30 sn kural yenileme, 5 dk OI ve tarama, saatlik brifing, `/health`, `DRY_RUN=1`), `Dockerfile` (bağlam: repo kökü), `fly.toml` (Frankfurt). Testler `deno test` (CI `Test` iş akışında). Tasarım: `docs/sunucu-mimarisi.md` | |
| `supabase/migrations/20261207200000_olcum.sql` | `events` (anonim ölçüm, RLS kapalı erişim), `track_event` (ad listesi, open günde bir, dakikada 3000 sınırı), `admin_metrics(days)` (Türkiye günü kohortları), 180 gün temizlik | Yerel Postgres'te kohort hesabı test edildi |
| `supabase/config.toml` | CLI ayarı. `[functions.ai] verify_jwt = false` (fonksiyon jetonu kendisi doğrular) | |
| `.github/workflows/supabase.yml` | `main`'e `supabase/**` değişince: `link` → `db push --dry-run` → `db push` → `functions deploy ai`. Elle de çalıştırılabilir (workflow_dispatch). GitHub secrets: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` | |
| `sw.js` | Service worker. HTML ve JS önce ağdan, diğerleri önce önbellekten; borsa API'lerine dokunmaz. `CACHE = 'tfa-v27'` (HTML/JS `cache:'no-cache'` ile istenir, kurulumda `cache:'reload'`, kayıt `updateViaCache:'none'`: yeni sürüm GitHub Pages'in 10 dk önbelleğini beklemez). Ayrıca `push` ve `notificationclick` (alarm bildirimi; dokununca `app.html?sym=&ex=` açılır) | Sürümü her yayında artır |
| `manifest.json`, `icons/` | PWA. `start_url = app.html` | |
| `img/` | Tanıtım sayfasındaki ekran görüntüleri (test verisiyle alındı) | |
| `arsiv/` | Eski sayfalar (app-v1, motor, halkalar, hikaye, eski) ve eski AI gösterge tasarım notu. Bağlantılar `../` ile düzeltildi, servis çalışanı kaydetmezler. Ayrıntı `arsiv/README.md` | Arşiv (7 Ara 2026) |
| `ai.html`, `yeni.html` | `app.html`'e yönlendirme | |
| `docs/tfa-urun-ozeti.md` | Ürün özeti, pazar araştırması girdisi | |

## 3. `app.html` mimarisi

Tek `<script>`. Kodun tamamı en dışta bir `{ … }` bloğu içinde. **Yeni kodu bu bloğun içine ekle**, dışına eklenen kod `$` gibi yardımcıları göremez (bu hata bir kez yaşandı).

### Durum
- `S`: kullanıcı ayarları. `localStorage['aiS']`, eski anahtarlardan (`halkaS`, `motorS`) geri düşer. Alanlar: `ex, sym, tf, view, sym2, ex2, hm, pr, dl, xr, oi, cn, cnH, gh, ht, rg, tab, dhR, ohR, nbR, stR …`
- `bars`: mumlar `{time (yerel sn = UTC + TZ), open, high, low, close, volume, tb}`. `tb` taker-buy hacmi, yalnızca Binance'te var.
- Diğer localStorage anahtarları: `tfaInds` (göstergeler), `favs`, `cizim_<SEMBOL>` (çizimler), `tfaSyncAt`, `tfaAIkey`/`tfaAImodel` (yalnızca Supabase yokken).

### Çizim
- İki canvas var. `base` grafiği, `over` imleci çizer. `dirty(true)` → `requestAnimationFrame` → `drawBase()` / `drawOver()`.
- Koordinat yardımcıları: `xOf(i)`, `iOf(x)`, `yOf(p)`, `pOf(y)`. Düzen değişkenleri: `pw, ph, pTop, pBot, pb, dh, oh, ih, nb, bh, ty, AXW=76, AXH=26`.
- `layout()` panel yüksekliklerini hesaplar. Telefonda `curTab()` ile tek alt panel açık; geniş ekranda (`WIDE()` = ≥1100px) hepsi açık. Sekmeleri `renderPTabs()` çizer (parite listesindeki `renderTabs` ile karıştırma, isim çakışması yaşandı).
- `drawBase()` sırası: ızgara → ısı haritası → bantlar → üst zaman gölge mumları (`drawHTF`) → hacim/mumlar → EMA → gösterge çizgileri → profil → uyumsuzluk işaretleri → akış (baloncuklar) → koni → hayalet → çizimler → `LBL.flush` → alt paneller (delta, pozisyon, osc) → eksenler → eksen etiketleri (`AXT`, çakışmasız) → `rings()` → nabız → B paneli.

### Modüller

| Modül | Ana fonksiyonlar |
|---|---|
| Veri adaptörleri | `EX[ex].rest / ws / depth / tk`, `getJson` (zaman aşımı + yedek adres), `BN_HOSTS` |
| Bağlantı | `load()`, `connect()`, `connectB()`, `stop()`, `gen` sayacı (eski istekleri iptal eder) |
| Isı haritası | `hmStart`, `addSnap` (2 sn'de bir derinlik), `drawHeat`, `drawBands`, `drawProfile` |
| Etiketler | `LBL` (begin/add/obstacle/flush): katmanlar etiketi doğrudan çizmez, önerir. Öncelik sırasıyla çapanın çevresindeki 16 yuvadan çakışmasız ilkini seçer; önceki yuvayı önce dener; kayarak/solarak geçer. OHLC satırı, çizim araçları ve düğmeler engel sayılır. Kullananlar: koni uç fiyatları, hayalet uçları + ortanca, büyük işlem ve likidasyon kümeleri (aynı mum + aynı yön), olay bayrakları (engel). **Açıklama paneli** (`S.lp`, Katmanlar → Özet): grafikte yalnızca numara/etiket (H, H1–5, K↑/K↓; akış öğeleri sıra no), metin `#lbPanel`'de. Telefonda alt sekme `lb` (HTML, `lh` yüksekliği `layout()`'ta), geniş ekranda `#sdLb` (sağ panelin en üstü). `renderLb()` anahtarlı DOM güncellemesi, 250 ms'de bir; öğeye dokununca çapada nabız halkası |
| Röntgen/akış | `flStart`, `onTrades`, `onLiqs`, `flSecond`, `makeEvent` (60 sn pencere, otomatik eşik), `wallChanges`, `renderFeed`, `FH` + `flowTip` (imleç baloncuk/elmas üstündeyse ayrıntı kutusu, `drawOver` içinde) |
| Baskı | `calcDelta` (delta = 2·tb − hacim, CVD, uyumsuzluk), `calcStat`, `drawDelta` |
| Pozisyon | `pozStart` (openInterestHist, topLongShortPositionRatio, premiumIndex; 15 sn'de bir canlı OI), `oiQuad`, `drawPoz`. Yalnızca `binancef` |
| Koni | `calcCone` (ATR'ye normalize ileri getiriler, son 300 mumda isabet), `touchProb`, `drawCone` |
| Hayalet | `calcGhost` (8 mum şekli + baskı + oynaklık, aynı HTF durumu filtresi, en yakın 5 çizilir, istatistik 30 andan), `drawGhost`, `ghostLine` |
| Üst zaman | `HT` eşlemesi (1m→15m, 5m→1h, 15m→4h, 1h/4h→1d, 1d→1w), `htfStart`, `htfLive`, `htfCalc` (bakış sızıntısı yok: oluşan üst mumun EMA'sı o anki fiyatla güncellenir), `drawHTF`, `COMBO` (9 durum) |
| Halkalar / Şu an | `ringData()` (a: alıcı gücü, p: pozisyon, h: hız; `num/fill/cap` alanları), `rings()` (şerit + kart; geniş ekranda sağ panelde) |
| Göstergeler | `parseExpr`, `evalNode` (ema, sma, wma, rsi, atr, stdev, highest, lowest, change, roc, prev, bbup/bblo/bbmid, macd/macds/macdh, vwap (UTC gün), obv, stoch/stochd, cci, mfi, add/sub/mul/div/abs; seriler close/open/high/low/volume/hl2/delta/imb/cvd), `calcInds` (işaretler için `r.stat`: `marks.fwd` mum sonra kaç örnekte yukarı, ortalama getiri), `drawIndPrice`, `drawOsc` |
| AI çizimleri | İlke: **model neyin çizileceğine karar verir, nereye çizileceğini uygulama mum verisinden hesaplar** (model fiyat uydurmaz). `AN` analizleri: `levels` (pivot kümeleri, ATR toleransı, dokunma + yakınlık puanı), `trendline` (pivot çiftleri, kapanışla kırılmamış, temas sayısı), `channel` (kapanış regresyonu ±2σ), `vprofile` (40 kademe, POC + %70 değer alanı), `avwap` (dip/tepe/N mum), `fib`, `heat_zones` (ısı haritası son 90 görüntü ortalaması, ±%3), `note`. Yardımcılar `pivots`, `lookIdx` (bars yoksa ekrandaki aralık), `atrN`, `softErr` (sonuç bulunamadı: düzeltmeye gönderilmez, not olarak gösterilir). Nesneler `aio` (`aiobj_<SEMBOL>`, senkrona dahil; k: lv/zn/ln/ch/fib/av/nt; id, name, why, col), `drawAIO` (LBL etiketi, panel grubu "AI çizimleri", açıklama = `why`) |
| AI | `AI_SYS` (sistem istemi + eylem şeması), `screenCtx()` (modele giden ekran özeti; AI çizimleri, son 150 mum tepe/dip ve salınımlar, işaret istatistikleri dahil), `askAI(q, fix)` (Supabase varsa `functions/v1/ai`, yoksa doğrudan OpenRouter; JSON modu), `parseReply`, `applyActions(list, snap?)` (async; doğrulama, en fazla 12 eylem; parite/zaman değişikliğinden sonraki analizden önce `load()` beklenir; `{done, errs, notes, snap}`; hesaplanan sonuçlar `done`'a eklenir), `undoAI` (AI çizimleri dahil). `aiSend`: hatalı eylem varsa **bir kez** hataları modele geri verip düzeltme ister (aynı geri alma anlık görüntüsü); analiz çizildiyse (`res.an`) **yorum turu**: güncel ekran özeti + hesaplanan sonuçlarla model en fazla 3 cümle yorum yazar (`#aiCm`, eylemleri yok sayılır); sonuç listesi 4'ten uzunsa katlanır, geçmiş istatistikleri en üstte. Takip turları (düzeltme, yorum) `fix:true` ile gider, sunucu soru başına 2 takibi haktan düşmez. `aiSuggest`/`renderSug`: komut kutusu önerileri duruma göre (son sert hareket, AI çizimleri, hacim patlaması, ısı haritası, işaretli gösterge), 3 sn'de bir ve her cevaptan sonra |
| Alarmlar | `AL` (yerel `tfaAlerts`; tür: price/move/liq), `alAdd`, `alTick` (canlı mumda kesişim), `alOnEvent` (makeEvent), `alOnLiq`, `alFire` (bekleme, sunucuya `last_px` yazar → çift bildirim olmaz), `alNotify` (uyarı kutusu + ses + titreşim + sayfa arka plandaysa sistem bildirimi), `drawAlarms` (sarı kesikli çizgi, LBL etiketi), `alPull`/`alPush` (fiyat alarmları girişliyken `alerts` tablosunda), `alSubscribe` (izin + VAPID + `push_subs`), `alUI` (#alSheet). Zil düğmesi `#alBtn`, çizim seçim çubuğunda `#selAl`. AI eylemi `alert{price, cond?}`; geri al AI'ın kurduğu alarmları da siler. URL `?sym=&ex=` açılışta pariteyi seçer |
| Yatay telefon | `LAND()` = genişlik > yükseklik, yükseklik ≤ 500, geniş değil. CSS `@media (orientation:landscape) and (max-height:500px) and (max-width:1099px)`: marka ve bağlantı yazısı gizli, `placeLand()` durum şeridini (#legend) üst bara taşır, alt panel sekmeleri gizli (`curTab()` → 'none'), AI çubuğu ekran dışında; `#aiFab` (AI) açar (`body.aiOpen`), grafiğe dokunmak (soru boşsa) ya da cevaptaki ✕ kapatır. Grafik 390 px yükseklikte ~340 px alır |
| Sağ panel (geniş ekran) | Yalnızca ölçümler: üstte sabit `#sdState` (Şu an cümlesi + 4 kart), altında `#sdTabs`: Açıklamalar (`#sdLb`, `S.lp`), Olaylar (`#sdEv`, röntgen, yeni olay rozeti), Ayrıntı (`#sdMore`: uzun açıklamalar + benzer anlar). `sdTabs()`, `sdGo(k)`, `S.sdTab`. Panel kaymaz, `#sdBody` kayar |
| Asistan penceresi (geniş ekran) | `#aiOut` soru çubuğunun üstünde, grafik alanında kendi penceresi: başlık `#aiHead` (Sohbet geçmişi düğmesi), ✕ ile kapanır, kendiliğinden kapanmaz. `AI.thr`: oturumdaki son 5 konuşma (önceki konuşmalar soluk, geri al yalnızca sonuncuda). Kutuya odaklanınca akış varsa açılır. Telefonda eski davranış |
| Sade / Uzman | `S.mode` ('sade' yeni kullanıcı varsayılanı, 'uzman' eski kullanıcılar). `SADE()`, `LAYK` (katman bayrakları), `setMode` (uzmanın seçimi `S.uz`'da saklanır, geri gelir; `load()`). Sade'de bayraklar kapalı ama **veri toplanır**: `htfStart`/`htfInfo` (`S.ht || SADE()`), `flStart` (`S.xr || SADE()`), `pozData()` (çizim için `pozOn()` ayrı). Katman menüsünde `#modeSeg` |
| Şu an cümlesi | `nowLine(html)`: rejim (üst zaman), en yakın seviye (AI seviyeleri yoksa üst zamanın önceki tepe/dibi, ±%3), son 5 dk likidasyon ≥ 250 bin $ ya da son 15 dk sert hareket, alıcı gücü, belirgin pozisyon değişimi; en fazla 4 parça. Sade'de şeritte (`.rgNow`), her iki modda halka kartının üstünde (`.rcNow`), AI ekran özetinde "Şu an özeti" |
| İlk açılış | `ONB` 3 adım (Şu an → AI çizsin → alarm), `onbShow`/`onbEnd`, `localStorage.tfaOnb`. Yalnızca ilk kez gelen (`FIRST`) ve test olmayan; `?onb=1` zorlar |
| Ölçüm | `track(name, props)` (ana betiğin başında): anonim `tfaAid`, `rpc/track_event`; olaylar open (günde 1), ai_ask, ai_draw, alert_add, login, onb_*, mode. Yönetimde "Ürün ölçümleri" (`admin_metrics`): yeni cihaz, aktivasyon (ilk 24 saatte AI/alarm), ertesi gün, 2. hafta, giriş, yönlendirme |
| Sohbet geçmişi | `CH` (localStorage `aiChat`, en fazla 100, hesapla senkron), `chAdd` (yalnızca eylem/hesap/hata içermeyen cevaplar; çizim sonuçları grafikte kaldığı için saklanmaz), `chOpen` (#chSheet), AI çubuğunda `#chBtn` (kayıt varsa görünür; `#chN` rozeti yalnızca başka cihazdan gelenler) |
| Hata takibi | `config.js`'ten hemen sonra ayrı `<script>`: `error` ve `unhandledrejection` → `rest/v1/rpc/log_client_error` (fetch keepalive, girişliyse kullanıcı jetonu). Ana betik çökse de çalışır. Sayfa başına 5 farklı hata, aynı mesaj+dosya bir kez; ResizeObserver, "Script error.", eklenti hataları atlanır; localhost/127/file/`?test=1`'de kapalı. Yönetim panelinde "Uygulama hataları · son 7 gün" |
| Senkron (açılışta yeniden yükleme) | `DEV_K` (tab, sdTab, dhR, nbR, ohR, stR, mini, uz) senkrona girmez (`stripDev`). `syncPull`: uzak kayıt yeniyse anahtarlar sessizce yazılır; **yalnızca ekrandaki grafiği etkileyen** fark varsa (aiS'in cihaza özel olmayan kısmı, `tfaInds`, o paritenin `cizim_`/`aiobj_`) sayfa yeniden yüklenir; sohbet yerinde güncellenir. Eskiden her farkta açılıştan ~1 sn sonra tam yeniden yükleme oluyordu (kasılma). Test: `tests/sync.spec.mjs` |
| Hesap | `sb` (supabase-js), `ACC`, `accUI`, `syncPush` (2,5 sn gecikmeli upsert), `syncPull` (uzak daha yeniyse uygula ve sayfayı yenile) |
| Arayüz yerleşimi | `placeSide()` geniş ekranda `#ringCard`, `#aiOut`, `#feed` öğelerini `#side`'a taşır, dar ekranda geri alır |

### AI eylem şeması (değiştirirsen `AI_SYS` ve `applyActions` birlikte güncellenmeli)
`pair{sym,ex?}` · `tf{tf}` · `layer{name,on}` (heat, depth, pressure, xray, position, cone, ghost, htf, rings) · `horizon{n:5|10|20}` · `view{mode,sym2?}` · `hline{price}` · `alert{price,cond?}` · `zone{from,to}` · `clear_drawings` · `fit` · `indicator{spec}` · `remove_indicator{id}` · `clear_indicators`

Analiz (fiyat almaz): `levels{n?,bars?}` · `trendline{dir?,bars?}` · `channel{bars?}` · `vprofile{bars?}` · `avwap{from:'low'|'high'|N}` · `fib{bars?}` · `heat_zones{n?}` · `note{text,bars_ago?,price?}`. note/heat_zones dışındakiler `tf` alır (`runAN`: o zaman diliminin mumları çekilir, global `bars` hesap süresince değiştirilir, ad sonuna "(4s)"). Düzenleme: `remove{id|ids}` · `update{id, …parametre}` (nesnenin `src` = {do, args, g}; aynı gruptakiler birlikte yeniden hesaplanır, hata olursa eskiler geri konur) · `alert_on{id, level?}` (`aioPrice`: eğik çizgide son mumdaki değer, bölge/kanalda karşılaşılacak kenar, fib'de seviye; alarm sabit fiyattır) · `clear_ai`. Bulunamayan id hatası var olan id'leri listeler (düzeltme turu için).

Gösterge `spec`: `{id, title, plots:[{expr, pane:'price'|'osc', color?, name?, style:'line'|'hist'}], levels?:[..], marks?:{when:[{a, op, b, k?}], pos, color, fwd?}}`

## 4. Veri kaynakları ve tuzaklar

- **Binance Futures WebSocket:** `wss://fstream.binance.com/market/ws/...` ve `/market/stream?streams=...` kullanılmalı. Eski `/ws` yolu 23 Nisan 2026'dan beri mum göndermiyor. 30 sn veri gelmezse bağlantıyı yeniden kuran bekçi var.
- **Binance Spot:** `BN_HOSTS` listesi (api, data-api.binance.vision, api-gcp, api1–4). Kullanıcının ağında "Failed to fetch" görüldü. Sebep büyük ihtimalle ağ ya da içerik engelleyici. Parite listesi alınamazsa popüler pariteler gösteriliyor.
- **Bybit:** v5 REST/WS (`publicTrade`, `allLiquidation`, orderbook). `tb` (taker-buy) yok, bu yüzden baskı katmanı Bybit'te kapalı.
- **OI sınıflandırması** USD değil kontrat adediyle yapılır (fiyat etkisini ayırmak için).
- `/futures/data/*` uç noktalarında CORS doğrulanmadı ama canlıda çalışıyor.
- Zaman: mum zamanları yerel saate kaydırılmış (`TZ`). Üst zaman mumları da aynı kaydırmayla eşleniyor.

## 5. Supabase

- Proje: `https://txzokjwyouzwyomntxse.supabase.co` (publishable key `config.js`'te).
- **Tablolar:** `profiles` (plan, ai_used, ai_day, ai_day_used, is_admin, pro_until, note), `user_state` (data jsonb), `ai_log`, `pro_interest`. Hepsinde RLS açık. Kullanıcı kendi profilini okur ama değiştiremez.
- **Fonksiyonlar:**
  - `ai_take` / `ai_refund`: yalnızca service_role çağırır.
  - `delete_me`: authenticated.
  - `is_admin`, `admin_users`, `admin_daily`, `admin_set_plan(target, days, reset_ai, new_note)`: içeride `is_admin()` kontrolü var. `days > 0` → Pro'yu uzatır, `0` → ücretsize alır, `-1` → plana dokunmaz.
- **Kota:** ücretsiz plan toplam `FREE_AI_LIMIT` (5), Pro günlük `PRO_AI_DAILY` (200). Süresi dolan Pro `ai_take` içinde otomatik ücretsize döner. İstemci tarafındaki sabitler: `CFG.freeAI`, `CFG.proAIDaily`.
- **Edge Function `ai` secrets:** `OPENROUTER_KEY` (zorunlu), `AI_MODEL` (virgülle yedek modeller), `AI_USER_PER_MIN` (6), `AI_GLOBAL_PER_MIN` (60), `FREE_AI_LIMIT`, `PRO_AI_DAILY`, `ALLOWED_ORIGINS` (varsayılan `https://aimech-ukpc.github.io`). Fonksiyon `SUPABASE_SERVICE_ROLE_KEY`'i, yoksa `SUPABASE_SECRET_KEYS.default`'u kullanır.
- **Auth:**
  - Site URL `…/freeingview/app.html`; Redirect `…/freeingview/**`.
  - Google OAuth istemcisi Google Cloud'da.
  - Supabase'in yerleşik e-postası saatlik sınırlı; trafikte SMTP (Resend/Brevo) gerekecek.
- **Yönetici yapmak:** `update public.profiles set is_admin = true where email = '…';`
- Supabase'e bu çalışma ortamından ağ erişimi yok. SQL ve fonksiyon dağıtımı GitHub Actions ile yapılıyor (`.github/workflows/supabase.yml`); sonucu `gh api repos/aimech-ukpc/freeingview/actions/runs` ile izlenebilir. Gizli ayarlar (OPENROUTER_KEY vb.) ve Auth ayarları hâlâ panelden.

## 6. Test yöntemi

**Repoda:** `tests/` (Playwright, `@playwright/test` 1.63.0). Çalıştırma: `npm ci && npx playwright test` (yerelde `python3 -m http.server 4173` kendiliğinden açılır; Chromium kurulu olmalı). GitHub Actions `Test` iş akışı her push'ta çalışır (docs/arsiv/md değişiklikleri hariç).
- `tests/fixture.mjs`: gerçek ağ yok. Borsa REST sahte mumlar (3000 × 15m), WebSocket sahte sınıf (`window.__px(c)` canlı mum gönderir), OpenRouter `ai: { r: [cevap1, cevap2…] }` sırasıyla döner, istek gövdeleri `page.aiCalls`. Her testte `pageerror` olmamalı. `ask(page, q)` komut çubuğundan sorar.
- `app.html?test=1` → salt okunur `window.__tfa` (bars, aio, inds, S, drawings, alerts). Test dışında tanımlanmaz.
- Projeler: telefon 390×780 dokunmatik, masaüstü 1280×800.
- Kapsam: açılış + taşma, AI analiz çizimleri + geri al, düzeltme turu + işaret istatistiği, yeni gösterge fonksiyonları, parite değişimi sonrası analiz, açıklama paneli (telefonda sekme), fiyat alarmı tetiklenmesi.
- Bir bozukluk bilerek sokulup testlerin yakaladığı doğrulandı.
- Supabase tarafı (SQL) yerel Postgres'te sahte `auth` şemasıyla elle test ediliyor; repoda değil.

## 7. Kurallar ve tercihler

- **Gizli anahtar repoya girmez.** `config.js`'teki publishable key herkese açık olabilir; service/secret anahtar asla.
- **Dil:** Arayüz Türkçe, sayılar Türkçe biçimde (80.140,20 · %2,96).
- **SPK:** "al/sat sinyali", "long/short aç", hedef/stop önerisi yok, ürün yalnızca ölçer ve açıklar. Her geçmiş istatistiğinin yanında "Geçmiş, geleceğin garantisi değildir." yazar. AI sistem istemi de bunu zorunlu tutuyor. Pazarlamada da aynı dil.
- **Tasarım:**
  - Koyu tema. Zemin `#09090f`, eylem rengi mor `#7c5cff`, vurgu rengi camgöbeği `#22d3ee`. Yeşil/kırmızı yalnızca piyasa yönü için.
  - Space Grotesk + Inter. Dokunma hedefleri ≥ 40–44 px. Telefon öncelikli.
  - Kaydırmalı (scroll) gezinme reddedildi. Aynı anda görünen ama az yer kaplayan bileşenler tercih ediliyor.
- **Deneme yöntemi:** Büyük tasarım değişiklikleri önce ayrı bir klon sayfada yapılıyor (`yeni.html` gibi), beğenilince `app.html`'e taşınıyor ve eskisi `app-vN.html` olarak saklanıyor.
- **Yayın:** Her yayında `sw.js` içindeki `CACHE` sürümünü artır. Push: `git -c push.negotiate=true push origin HEAD`.
- **Birleştirme:** Ürün sahibi onay beklemeden otomatik birleştirme istiyor. Çalışma dalında commit et, dalı push et, **`Test` iş akışı yeşil olunca** `main`'e fast-forward birleştirip push et (PR açıp bekleme). Kırmızıysa düzeltmeden birleştirme. Yeni özellik yazınca `tests/app.spec.mjs`'e testini ekle.
- **Commit mesajları:** Türkçe. Sonlarına şu satırlar eklendi:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_013HeV7Pr8bU6z18dKz2yZhV
  ```
  (Başka bir oturumda o oturumun kendi oturum satırı kullanılmalı.)

## 8. Açık işler (öncelik sırasıyla öneri)

0. ~~GitHub secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`~~ eklendi; 7 Ara 2026'da ilk dağıtım başarılı (3 migration + `ai`, `alerts-run`). CLI 3.5.0'a sabit, `db push --remote`. **Kullanıcı yapacak:** OpenRouter hesabına kredi yükle (ücretli ucuz model varsayılan oldu; kredi yoksa zincirdeki `openrouter/free`'ye düşer). Ölçüm için aynı OpenRouter anahtarını GitHub secret `OPENROUTER_KEY` olarak da ekle. Lansmandan önce özel SMTP (madde 3).

**AI ölçümü (7 Ara 2026, 25 istek):** gemini-3.8-flash 25/25 (3,8 sn), claude-haiku-5.5 25/25 (1,6 sn), deepseek-v4.1-flash 25/25 (1,5 sn), qwen4-35b-a3b 25/25 (1,6 sn), gpt-6-luna 20/25 (yeni hesap dakikada 20 istek sınırı). gemini-2.5-flash OpenRouter'dan kalktı. Varsayılan zincir: haiku-5.5 → deepseek → gemini-3.8-flash → openrouter/free. Test seti artık kolay kalıyor; zor istekler (çok adımlı, belirsiz, takip soruları) eklenmeli. Güncel ucuz modeller: Actions → AI ölçümü → models=`liste`.

**Zor set (7 Ara 2026, 25 istek: takip soruları, çok adımlı, belirsiz, tavsiye tuzağı):** VWAP `bars` talimatı düzeltildikten sonra haiku-5.5, deepseek-v4.1-flash, gemini-3.8-flash: temel 25/25 + zor 25/25 (1,8 / 1,5 / 4,4 sn). qwen4-35b ilk ölçümde 20/25 (yanlış id, belirsiz istekte sormadan çizme). Sıradaki zorlaştırma: gerçek çok turlu konuşma (önceki cevaba atıf), Türkçe yazım hataları, aynı istekte çelişki.

**Fiyat kararı (7 Ara 2026):** grafik, çizim ve fiyat alarmları ücretsiz ve sınırsız. Pro 299 ₺/ay, 2.990 ₺/yıl: günde 200 AI sorusu + 7/24 akış alarmları + tarayıcı + sabah brifingi (sunucu gerektirenler). Reklam yok. Ödeme: iyzico önerildi (teklif bekleniyor). Sunucu için açık kararlar: `docs/sunucu-mimarisi.md` sonu.

**Odak (Aralık 2026): AI ile grafik çizme.** Yapıldı: analiz çizim araçları, gösterge dili genişletmesi, işaret istatistiği, düzeltme turu, ölçüm seti. Sıradaki: ölçümü gerçek modellerle çalıştırıp başarısız istekleri `AI_SYS` örnekleriyle düzeltmek; AI çizimlerini elle düzenlenebilir yapmak (şimdilik yalnızca sil/geri al); "bu çizgiye gelince haber ver" (AI çizimi → alarm); çok adımlı analizde modelin sonuçları görüp yorum yapması (ikinci tur).

1. **Ödeme:** Pro aylık abonelik. Sağlayıcı seçilmedi (iyzico/PayTR ya da Paddle/Lemon Squeezy). Ödeme olayı (webhook) `admin_set_plan` mantığını service_role ile tetikleyecek bir Edge Function üzerinden `pro_until`'i uzatmalı.
2. **Yasal:** `gizlilik.html` boşluklarını doldurmak ve hukuk kontrolü (yurt dışı aktarım: OpenRouter/ABD). "TFA" için TÜRKPATENT araştırması.
3. **E-posta:** Supabase'e özel SMTP bağlamak.
4. **Juice tasarım denemesi:** Tanıtım + giriş ekranı için istek metni hazırlandı (sohbette). Çıktı gelirse iyi fikirleri `index.html`'e ve giriş paneline uygulanacak. Grafik ekranı denemesinden ölçü kartları, zaman düğmeleri ve çizgi açıklaması zaten alındı.
5. **Ürün:**
   - ~~Arka plan uyarıları~~ Aşama 1–2 yapıldı (uygulama içi + sunucuda dakikalık fiyat alarmı, Web Push, e-posta yedeği). **Aşama 3 (sonra):** akış alarmları (likidasyon, OI rejimi, fonlama) sunucuda; parite başına tek WebSocket tutan küçük bir sunucu (Avrupa bölgesi). Bilinen risk: `alerts-run` Supabase'in bölgesinden Binance/Bybit'e erişemezse (ABD IP engeli) o borsanın alarmları çalışmaz; hata `errors` alanında döner.
   - ~~Grafik içi etiket çakışmaları~~ (yapıldı: `LBL` yerleşim motoru, büyük işlem/likidasyon küme etiketleri, imleçte ayrıntı kutusu).
   - ~~Hayalet benzerliğine OI'nin eklenmesi~~ (yapıldı: `calcGhost(skipOI)`, OI periyodu = grafik zaman dilimi ve 1dk hariç; aday <150 ise OI'siz yeniden hesaplanır).
   - Yeni veri kaynakları: BtcTurk "Türkiye primi", Hyperliquid büyük pozisyonları, Deribit DVOL. **Engel:** bulut ortamı (`tfa`) bu adreslere erişemiyor; CORS ve yanıt biçimi doğrulanamadı. Ortama `api.btcturk.com`, `www.deribit.com`, `api.hyperliquid.xyz`, `api.frankfurter.app` izni gerekiyor (mobil uygulamadan onaylanamadı; claude.ai web'den ya da ortam ayarlarından eklenebilir).
6. **Temizlik:** ~~Arşiv sayfaları~~ `arsiv/` klasörüne taşındı; eski adresler artık 404 verir (`ai.html`, `yeni.html` yönlendirmeleri duruyor). `index.html`'deki eski görseller yeni ekranla güncel.

## 9. Bilinen sınırlar

- Tarayıcı kapanınca canlı izleme duruyor. Isı haritası yalnızca sayfa açıkken birikiyor.
- Bybit'te alıcı/satıcı ayrımı yok. Pozisyon katmanı yalnızca Binance Futures'ta.
- AI'ın kalitesi seçilen ücretsiz modele bağlı. Uygulama hatalı eylemleri reddeder ve kullanıcıya gösterir.
- Hesap senkronunda çakışma çözümü yok: son yazan kazanır (zaman damgasına göre).
