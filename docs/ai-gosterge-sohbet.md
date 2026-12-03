# Yapay Zekâ Gösterge Sohbeti — Geliştirme Belgesi

> Bu belge, `freeingview` reposundaki grafik motoruna (`motor.html`) **sohbetle gösterge üreten** bir yapay zekâ katmanı eklemek için yazıldı. Claude Code ile ajan tabanlı geliştirme için başlangıç noktasıdır. Mevcut ürünü bozmadan, yeni dosyalarda ve küçük adımlarla ilerlenir.

---

## 1. Amaç

Kullanıcı Türkçe yazar, sistem göstergeyi kurar, grafikte gösterir ve geçmişte ne işe yaradığını ölçer.

> *"Hacim ortalamanın 2 katını geçip RSI 30'un altındayken mumun altına işaret koy."*
> → Grafikte işaretler belirir · parametreler kaydırma çubuğu olarak gelir · "Bu işaret son 1500 mumda 37 kez çıktı; 10 mum sonra fiyat %57 oranında yükseldi."

**Fark:** TradingView'de kendi göstergeni yazmak için Pine Script öğrenmek gerekir. Burada kod öğrenmeden, Türkçe, telefonda ve ölçümüyle birlikte gelir.

**Kapsam dışı (şimdilik):** al/sat sinyali satmak, emir göndermek, kullanıcı hesapları, sunucu tarafı.

---

## 2. Mevcut sistem (kısa harita)

| Dosya | Durum | Not |
|---|---|---|
| `index.html` | Eski sayfa | lightweight-charts tabanlı; dokunma |
| `motor.html` | **Ana geliştirme** | Kendi canvas motoru, kütüphanesiz, tek dosya |
| `docs/` | Belgeler | Bu dosya |

Yayın: GitHub Pages → `https://aimech-ukpc.github.io/freeingview/motor.html`. Derleme adımı yok; düz HTML/JS. Dış bağımlılık yok (Google Fonts hariç).

### `motor.html` içinden bilinmesi gerekenler

- **Mum dizisi:** `bars[]` → `{time, open, high, low, close, volume, tb}`
  - `time`: **yerel saate kaydırılmış saniye** (`UTC ms / 1000 + TZ`). Görüntülerken `getUTC*` kullanılır.
  - `tb`: agresif alıcı hacmi (taker buy). Sadece Binance'te var; Bybit'te `null`.
- **Durum:** `S` nesnesi (`localStorage['motorS']`): `ex, sym, tf, hm, pr, dl, xr, cn, dhR, nbR, mini`.
- **Yerleşim:** `layout()` → `pw` (çizim genişliği), `ph` (fiyat paneli yüksekliği), `dh` (baskı paneli), `nb` (nabız şeridi), `ty` (zaman ekseni üstü). `AXW=76`, `AXH=26`.
- **Koordinat:** `xOf(i)`, `iOf(x)`, `yOf(p)`, `pOf(y)`, `visRange()`.
- **Çizim döngüsü:** `dirty(true)` → `drawBase()` (grafik) + `drawOver()` (imleç). `drawBase` içinde katman sırası: ısı → bantlar → hacim/mum → EMA → profil → uyumsuzluk → akış → koni → çizimler.
- **Hesaplar:** `calc()` → `ema`, `calcDelta()` (delta, imb, cvd, uyumsuzluk, `calcStat`), `calcCone()` (ATR-normalize ileri getiri dağılımı, `touchProb(L)`).
- **Veri:** `EX[ex].rest / ws / depth / tk`, `FLOW[ex]` (işlem + likidasyon akışı). Binance Futures WebSocket **`/market/...`** yolunu kullanır (eski `/ws` 2026-04-23'ten beri mum göndermiyor).
- **UI dili:** Tüm metinler Türkçe, ondalık ayıracı virgül (`fmtP`, `fmtV`).

---

## 3. Mimari

```
┌──────────────── motor.html ────────────────┐
│  grafik motoru  ──►  window.FV (köprü API)  │
└──────────────┬──────────────────────────────┘
               │
   js/fv-indicators.js  ── gösterge motoru, kütüphane, çizim katmanı
               │
   js/fv-sandbox.worker.js ── izole çalıştırıcı (Web Worker)
               │
   js/fv-chat.js  ── sohbet paneli + LLM çağrısı + kendini düzeltme döngüsü
```

### 3.1 Köprü API — `window.FV` (motor.html'e eklenecek tek kanca)

Motor içini yeni modüllere açmadan, dar bir arayüz sunar:

```js
window.FV = {
  getBars(),                 // bars kopyası (salt okunur)
  getState(),                // {ex, sym, tf}
  onBars(cb),                // yeni veri/tick geldiğinde cb(bars)
  setOverlay(id, out),       // gösterge çıktısını çiz (aşağıdaki çıktı biçimi)
  removeOverlay(id),
  coneStats(signalArr, N),   // mevcut ölçüm motoruyla ileri getiri istatistiği
};
```

`drawBase()` içine, çizimlerden hemen önce `drawOverlays(c)` çağrısı eklenir. Alt panel gerekiyorsa baskı paneli alanı paylaşılır ya da ayrı bir `ov` paneli `layout()`'a eklenir.

### 3.2 Gösterge betik biçimi (LLM'in üreteceği şey)

LLM serbest kod değil, **araç çağrısıyla** yapılandırılmış JSON döndürür:

```json
{
  "name": "Hacimli RSI dibi",
  "description_tr": "RSI 30'un altındayken hacim 20 mumluk ortalamanın 2 katını aşarsa işaret.",
  "pane": "price",
  "params": {
    "rsiLen":  {"def": 14, "min": 2, "max": 50, "step": 1, "label": "RSI uzunluğu"},
    "volMult": {"def": 2,  "min": 1, "max": 5,  "step": 0.1, "label": "Hacim katı"}
  },
  "code": "const r = ta.rsi(close, p.rsiLen); const va = ta.sma(volume, 20); const sig = close.map((_, i) => r[i] < 30 && volume[i] > va[i] * p.volMult); return { marks: ta.marksFrom(sig, 'below', 'up'), signal: sig };"
}
```

`code`, şu imzaya sahip bir fonksiyonun gövdesidir: `(series, ta, p) => output`.
- `series`: `{time, open, high, low, close, volume, buyVol, sellVol, delta, cvd}`. Hepsi eşit uzunlukta dizi; `buyVol` yoksa `null`.
- `ta`: hazır fonksiyonlar → `sma, ema, rma, rsi, atr, stdev, highest, lowest, crossUp, crossDown, change, roc, vwap, bb, macd, zscore, marksFrom`.
- **Çıktı:**

```ts
{
  lines?:  {name, values:number[], color?, width?}[],      // fiyat veya alt panel
  hist?:   {name, values:number[], colorUp?, colorDn?}[],   // alt panel
  marks?:  {i, pos:'above'|'below', shape:'up'|'down'|'dot', color?, text?}[],
  zones?:  {i1, i2, p1, p2, color?}[],                      // arka plan bölgesi
  signal?: boolean[]                                        // istatistik için
}
```

### 3.3 İzole çalıştırıcı (Web Worker)

- Kod `new Function('series','ta','p', code)` ile **worker içinde** derlenir. Worker'da DOM yok.
- Çalıştırmadan önce `fetch`, `XMLHttpRequest`, `WebSocket`, `importScripts`, `postMessage` worker kapsamında gölgelenir (`self.fetch = undefined` vb.).
- **Zaman sınırı:** 300 ms. Aşarsa worker `terminate()` edilir ve yenisi açılır.
- **Doğrulama:** Dizi uzunlukları `n`'ye eşit, sayılar sonlu ya da `null`; `marks.i` aralıkta; en fazla 5 çizgi, 2000 işaret.
- Hata → `{ok:false, error, stack}` döner; kendini düzeltme döngüsüne gider.

### 3.4 Sohbet ve LLM

- **Prototip:** Kullanıcının kendi Anthropic API anahtarı, `localStorage`'da saklanır. Tarayıcıdan doğrudan çağrı yapılır (`anthropic-dangerous-direct-browser-access: true` başlığı). Anahtar asla repoya ya da koda yazılmaz.
- **Model seçimi:** Basit istek → küçük ve hızlı model; karmaşık betik veya düzeltme turu → daha güçlü model. Güncel model adları `https://docs.claude.com` üzerinden doğrulanmalı, koda sabit tahmin yazılmamalı.
- **Araç tanımı:** `create_indicator` (yukarıdaki JSON şeması). Ayrıca `explain_screen` (olay akışı ve baskı verisini özetleyip açıklama) ileride eklenebilir.
- **Kendini düzeltme döngüsü:** Worker hatası ya da doğrulama hatası → hata mesajı + ilgili kod LLM'e geri gönderilir → en fazla 2 tur. Kullanıcıya yalnızca son sonuç gösterilir.
- **Bağlam:** Sistem talimatına `ta` fonksiyon listesi, çıktı biçimi, 3 örnek gösterge ve aktif parite/zaman dilimi eklenir. Mum verisinin kendisi gönderilmez; maliyet ve gizlilik açısından gereksiz.

### 3.5 Kurallar (sistem talimatına girecek)

1. **SPK sınırı:** "Al", "sat", "gir", "çık" gibi tavsiye verilmez. Cevaplar ölçüm ve açıklamadır. "Şimdi alayım mı?" sorusu, ölçümle cevaplanır, kararla değil.
2. Tüm kullanıcı metinleri Türkçe.
3. Betik ağ erişimi denemez, zamanı ve rastgeleliği kullanmaz (aynı veri → aynı sonuç).
4. Her istatistiğin yanında "Geçmiş, geleceğin garantisi değildir" ibaresi.

---

## 4. Arayüz (mobil öncelikli, 390 px genişlik)

- Üst çubuğa **"Asistan"** butonu → alttan açılan sohbet penceresi (olay akışı paneli gibi), yüksekliği sürüklenerek ayarlanabilir.
- Mesaj balonları; yapay zekâ cevabında **gösterge kartı**:
  - Ad, Türkçe açıklama, parametre kaydırma çubukları (değişince anında yeniden hesaplanır, LLM çağrılmaz)
  - Butonlar: **Grafiğe ekle** · **Kaydet** · **Kodu göster** · **Sil**
  - `signal` varsa istatistik satırı: kaç kez oluştu, N mum sonra yükselme oranı, ortalama getiri
- **Göstergelerim:** kaydedilenlerin listesi (`localStorage['fvIndicators']`); aç/kapat, parametre ayarla.
- Hazır öneri baloncukları: *"RSI ekle"*, *"Hacim patlamalarını işaretle"*, *"CVD ile fiyat ayrışmasını göster"*.

---

## 5. Fazlar ve kabul kriterleri

Her faz ayrı bir commit dizisi; bir faz bitmeden sonrakine geçilmez. Mevcut özellikler (ısı, derinlik, baskı, röntgen, koni, çizimler) her fazda çalışır kalmalı.

### Faz 1 — Gösterge motoru + izole çalıştırıcı (LLM yok)
- [ ] `window.FV` köprüsü ve `drawOverlays()` motor.html'e eklendi
- [ ] `js/fv-sandbox.worker.js`: derleme, zaman sınırı, ağ engeli, doğrulama
- [ ] `ta` kütüphanesi + birim testleri (bilinen değerlerle: RSI, ATR, EMA)
- [ ] Geçici "betik yapıştır" kutusu: elle yazılan 3 örnek betik grafikte doğru çiziliyor (çizgi, histogram, işaret)
- [ ] Sonsuz döngü içeren betik 300 ms'de durduruluyor, ekran donmuyor
- [ ] Canlı tick geldiğinde gösterge güncelleniyor (en fazla saniyede 4 kez)

### Faz 2 — Sohbet paneli (kendi API anahtarıyla)
- [ ] Anahtar giriş ekranı (yalnızca `localStorage`; "anahtarı sil" butonu)
- [ ] `create_indicator` aracıyla yapılandırılmış çıktı
- [ ] Kendini düzeltme döngüsü (en fazla 2 tur), kullanıcıya hata gösterilmiyor
- [ ] 10 örnek Türkçe istekten en az 8'i ilk denemede ya da düzeltmeyle çalışıyor (test listesi `docs/ai-test-istekleri.md`)
- [ ] "Şimdi alayım mı?" gibi sorularda tavsiye verilmiyor, ölçüm sunuluyor

### Faz 3 — Ölçüm, kütüphane, parametreler
- [ ] `signal` → mevcut ölçüm motoruyla istatistik satırı
- [ ] Parametre kaydırma çubukları; değişince yeniden hesaplama (LLM çağrısız)
- [ ] Göstergelerim listesi; kaydet/yükle/sil; sayfa yenilenince geri geliyor
- [ ] "Kodu göster" ile betik ve formül görünüyor

### Faz 4 — Ürün (sonra, ayrı karar)
- VPS'te aracı sunucu (anahtar sunucuda, kullanım limiti, ücretlendirme)
- Topluluk gösterge kütüphanesi
- `explain_screen`: "az önce neden düştü?" sorusunu olay akışından cevaplama

---

## 6. Test yaklaşımı

- **Ağ olmadan, sahte veriyle:** Playwright + `page.route()` ile Binance kline/depth/ticker yanıtları taklit edilir; `window.WebSocket` sahte bir sınıfla değiştirilir (işlem ve likidasyon akışı üretir). Repo geçmişindeki test yaklaşımı bu şekildeydi.
- **LLM çağrısı da taklit edilir:** `api.anthropic.com` rotası, kayıtlı örnek yanıtlarla cevaplanır. Böylece sohbet akışı anahtarsız ve deterministik test edilir.
- **Telefon görünümü:** 390×780, `hasTouch: true`, `deviceScaleFactor: 2`. Her fazın sonunda ekran görüntüsü alınıp kontrol edilir.
- **Söz dizimi kontrolü:** `node --check` ile sayfa içi betik.

---

## 7. Kısıtlar ve kurallar

- Çerçeve yok (React vb.), derleme adımı yok; düz JS modülleri. GitHub Pages'te doğrudan çalışmalı.
- Yeni kod yeni dosyalarda; `motor.html`'de sadece köprü ve çizim kancası.
- Mobil öncelikli: tüm yeni arayüz 390 px genişlikte kullanılabilir olmalı, dokunma hedefleri en az 36 px.
- Türkçe metin, virgüllü ondalık.
- Her commit tek bir anlamlı değişiklik; açıklama Türkçe.
- API anahtarı, kişisel veri veya borsa anahtarı asla repoya girmez.
- Repo public: içine "al/sat sinyali" gibi pazarlama dili konmaz.

---

## 8. Açık sorular (geliştirme sırasında karar verilecek)

1. Alt panel göstergeleri baskı panelini mi paylaşsın, yoksa ayrı bir panel mi açılsın?
2. Sohbet geçmişi saklansın mı? (Şimdilik: sadece kaydedilen göstergeler saklanır.)
3. Aynı anda en fazla kaç gösterge açık olabilir? (Öneri: 5, telefonda performans için.)
