# Araştırma laboratuvarı (iç araç)

Durum: **Adım 1 — veri temeli** (15 Aralık 2026). Karar (ürün sahibi): laboratuvar önce **iç araştırma aracıdır**; yalnızca kayıtlı veride işe yaradığı kanıtlanan ölçüler Pro'ya taşınır. Al/sat sinyali yok, ölçüm var.

Çıkış noktası: ChatGPT'nin önerdiği altı alanlı "nicel araştırma laboratuvarı" metni. Değerlendirmesi (özet): ilkeleri doğru (önce sahte veriyle doğrula, veri dürüstlüğü, varsayım ihlallerini göster), kapsamı ürün için fazla; emir girişi/iptali/kuyruk gibi verileri Binance kimseye vermiyor. Üç adımlı plan seçildi.

## Plan

1. **Veri temeli.** Saniyelik akış (`flow_1s`, 5 parite) + **tek tek işlem bandı** (BTC, ETH) + basit kalite kontrolü. ← şimdi
2. **Spektral laboratuvar v2** (`frekans.html`): Lomb–Scargle (düzensiz aralıklı işlemler, saniyeye yuvarlamadan), dalgacık haritası, spektral entropi/düzlük, yedek veriyle (surrogate) anlamlılık, parametre denetimleri, CSV dışa aktarma, ayarların adreste saklanması.
3. **İlk Pro adayı: Hawkes dallanma oranı** (işlemlerin ne kadarı önceki işlemlerce tetikleniyor; Filimonov–Sornette). Kayıtlı veride sert hareketlerden önce yükselip yükselmediği test edilir.

Sonraya: gerçekleşen oynaklık ve sıçramalar, transfer entropisi. Kapsam dışı: multifraktal analiz, emir yaşam döngüsü (veri yok).

## Veri tablosu

| Veri | Durum | Nerede |
|---|---|---|
| Tek tek işlemler (aggTrade) | **Kaydediliyor (Adım 1)**: BTC, ETH | Fly diski `/data/tape`, 30 gün |
| Saniyelik akış (alış $, satış $, işlem sayısı, fiyat) | **Askıda (21 Ara)**: veri silindi, `FLOW1S=0` | `flow_1s` (boş) |
| 1 dk alış/satış, likidasyon, büyük işlemler | Kaydediliyor | `flow_1m`, `liq_log`, `big_trades` |
| Açık pozisyon, fonlama | Borsadan anlık, 5 dk çözünürlük | kaydı yok |
| Emir defteri | Uygulamada anlık; geçmişi yok | — |
| Emir girişi, iptali, kuyruk sırası | **Binance vermiyor** | — |

Not: aggTrade, aynı fiyat ve aynı agresif emirden gelen dolumları tek kayıtta toplar; "tek tek işlem" bu anlamdadır (ham dolum değil).

## İşlem bandı (`server/tape.ts`)

- Kaynak: Binance Vadeli `<sym>@aggTrade` (ayrı bağlantı). `TAPE=1`, `TAPE_SYMS` (BTCUSDT,ETHUSDT), `TAPE_DIR` (/data/tape), `TAPE_DAYS` (30).
- Dosya: `/data/tape/<SYM>/<YYYY-MM-DD>/<SS>.csv` (UTC saat, içinde bulunulan saat; 30 sn'de bir eklenir). Saat bitince (2 dk pay) tek parça `<SS>.csv.gz`'ye sıkıştırılır.
  Art arda eklenen gzip parçaları kullanılmaz: Deno'nun açıcısı dahil bazı okuyucular okuyamıyor (testte görüldü).
- Satır: `T,a,p,q,m` — işlem zamanı (ms), Binance toplu işlem kimliği (sıralı), fiyat, miktar (borsadaki metin, değiştirilmeden), `m` = 1 agresif satış / 0 agresif alış.
- Kalite (`<SS>.json`): kimlik sıralı olduğu için kaçırılan işlem (boşluk sayısı, eksik kimlik), tekrar, sıra dışı; en büyük işlem arası süre. Tekrar ve sıra dışı satırlar yazılmaz. Boşluklar **doldurulmaz** (Binance REST, Fly'dan bölge engelli); analiz bunları bilerek yapılır.
- Hacim tahmini: BTC + ETH ≈ 1–3 milyon işlem/gün, gzip'li ≈ 30–60 MB/gün → 30 gün ≈ 1–2 GB. Disk 5 GB (`tape`, Frankfurt), aylık ≈ 0,75 $.
- Erişim: `GET /tape` (liste), `GET /tape/<SYM>/<gün>/<SS>.csv.gz|.csv|.json` — yalnızca `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>`. Okuma aracı: `server/bant-oku.ts`.
- `/health` → `tape`: işlenen, yazılan, sıkıştırılan, kaçırılan, tekrar, sıra dışı, hata.

## Gece hesabı ve laboratuvar sayfası

- **21 Ara'dan beri çalışmıyor** (`flow_1s` boş, `FLOW1S=0`); mevcut `lab_daily` satırları duruyor.
- Sunucu (`server/lab.ts`, `main.ts` LAB işi) her saat, bitmiş son 3 UTC gününden eksik olanı hesaplar ve `lab_daily` tablosuna (gün, parite, tür, jsonb) yazar. Türler: `quality` (kapsam, bant kaçırma), `spectral` (β, entropi, Fano, ritimler), `flow_ic` (kalıcı/ham akış IC, 15 dk), `lag` (BTC→ETH öncülük). Sürüm `LAB_V` artınca yeniden hesaplanır.
- `lab.html`: tabloyu okur; akış süzgeci kararı her paritede ≥7 gün dolunca verilir (eşikler `docs/akis-suzgeci.md`). `izleme.html` altından bağlantılı.
- 15 Aralık kısmi gündür (kayıt akşam başladı).

## Bekleyen

- Adım 2'ye geçmeden önce: en az 1 günlük kesintisiz bant ve kalite raporu (kaçırılan işlem oranı).
