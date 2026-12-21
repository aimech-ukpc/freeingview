# Akış süzgeci (Fourier) — tasarım ve doğrulama planı

Durum: **ASKIDA (21 Aralık 2026, ürün sahibi kararı).** Kayıtlı saniyelik veri silindi, sunucuda `FLOW1S=0`; kod ve hesap tekniği aşağıda anlatıldığı gibi duruyor. Yeniden açmak için `server/fly.toml`'da `FLOW1S=1` (tablo, yazma ve okuma fonksiyonları yerinde; 14 günlük temizlik `tfa-rec-clean` içinde). Doğrulama 7 güne ulaşmadan durdu, karar verilmedi.

Eski durum: **teknik hazırlık** (14 Aralık 2026). Kayıt tablosu `supabase/migrations/20261214120000_akis_saniye.sql`, kaydedici `server/recorder.ts` (`SecFlow`), Fourier hesabı `server/spectral.ts`, doğrulama aracı `server/akis-dogrula.ts`, testler `server/spectral.test.ts`. Kayıt, iş sunucusu dağıtılınca `FLOW1S=1` ile başlar. Bugün hiçbir şey kaydedilmiyor, uygulamada görünmüyor. Deneme ekranı `frekans.html` (yan menüde) açılışta kayıtlı paritelerin son 20 dakikasını `flow1s_recent` ile okur, sonra canlı akışla sürer (15 Ara 2026).

## Fikir

Her saniyenin **net akışı** (agresif alış $ − agresif satış $) bir sinyaldir. Fourier dönüşümü bu sinyali zaman ölçeklerine ayırır:

| Bant | Periyot | Ne olduğu varsayılıyor |
|---|---|---|
| Gürültü | 2–10 sn | Robotların al-sat gürültüsü, piyasa yapıcılar |
| Algoritma | 10 sn – 2 dk | Bölünmüş emirler, zamanlı robotlar, ritimler |
| Kalıcı | 2 dk üstü (ortalama dahil) | Süreğen alış ya da satış baskısı |

Ürün iddiası: kullanıcıya gürültülü alış/satış çubuğu yerine **kalıcı banttaki net akış** gösterilir. "Net alış var ama tamamı gürültü bandında" ile "kalıcı bantta satış birikiyor" ayrılır. Yön tahmini değildir, ölçümdür.

## Nasıl hesaplanır (`spectral.ts`)

- Pencere: o anın **son 512 saniyesi** (yalnızca geçmiş; doğrulamada geleceğe bakma hatası olmaz).
- Kenar bozulmasını azaltmak için seri aynalanır (1024), FFT, bant maskesi, ters FFT.
- Bandın "şimdi" değeri: geri dönüştürülmüş bant sinyalinin son 120 saniye ortalaması.
- Ayrıca bant güç payları (toplam 1) ve iki seri arası **koherans** (frekans başına doğrusal ilişki, 0–1).

## Sahte veride öğrendiklerimiz (testler)

- Rastgele akışta hiçbir bant fiyatı açıklamıyor (sahte bulgu yok).
- Fiyatı yalnızca kalıcı baskı sürüyorsa hem kalıcı bant hem de basit "son 5 dk toplam akış" bunu yakalıyor; gürültü bandı yakalamıyor.
- **Önemli:** Akış yalnızca "kalıcı baskı + rastgele gürültü" ise Fourier bandı, basit bir "son 2 dk toplamı"ndan **daha iyi değil** (kalıcı bileşeni takip: 0,41'e 0,40). Basit toplam da bir alçak geçiren süzgeçtir.
- Fourier'in üstünlüğü, akışta **fiyatı taşımayan bir algoritma ritmi** (ör. ~70 sn'de bir tekrar eden işlemler) olduğunda ortaya çıkıyor: basit toplamlar ritmi içine katıyor, bant onu ayırıyor. Kalıcı bileşeni takip (1 gün, sahte veri): orta güçte ritimde Fourier 0,29 · son 5 dk toplamı 0,25 · son 2 dk toplamı 0,18; güçlü ritimde 0,18 · 0,16 · 0,09. Fark gerçek ama küçük-orta.

Sonuç: Fourier'in değeri gerçek veride bu tür ritimlerin ne kadar olduğuna bağlı. Bu yüzden ölçmeden ürünleşmez.

## Doğrulama (gerçek veri)

**Veri:** Binance Vadeli, 5 parite (BTC, ETH, SOL, XRP, DOGE), en az **7 gün** saniyelik kayıt (`flow_1s`). Her paritenin her dakikası tek satır, 60'lık diziler: alış $, satış $, işlem sayısı, saniye sonu fiyatı. Yaklaşık 7.200 satır/gün, ~7 MB/gün; 14 gün saklanır.

**Soru:** Kalıcı banttaki net akış, sonraki 5 ve 15 dakikanın fiyat getirisini, ham akıştan (son 5 dk toplam net akış) daha iyi açıklıyor mu?

**Ölçü:** Her dakika bir örnek. Özellik ile ileri getiri arasındaki sıra ilintisi (bilgi katsayısı, IC), gün gün hesaplanıp ortalaması, t değeri ve pozitif gün oranı. Ayrıca bant bant akış ↔ fiyat koheransı (fiyatı hangi ölçekteki akış taşıyor).

**Geçme ölçütü** (`verdict`), paritelerin en az %60'ında, 15 dk ufkunda:
- kalıcı bant IC ≥ 0,03,
- ham akış IC'sinden en az 0,02 yüksek,
- t ≥ 2,
- günlerin ≥ %65'inde pozitif.

Geçerse: ana grafiğe "kalıcı akış" katmanı (sunucu hesaplar, beklemesiz), Pro. Geçmezse: frekans fikri arşive.

**Çalıştırma:** `SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… deno run --allow-net --allow-env server/akis-dogrula.ts 7` (çıktı: parite parite IC tablosu, koherans, SONUÇ: GEÇTİ / GEÇMEDİ).

## Sunucu

`FLOW1S=1` (`server/main.ts`): seçili parite listesi (`FLOW1S_SYMS`, varsayılan 5 parite) için tek bir aggTrade akışı; her işlem saniye kutusuna eklenir, dakika bitince satır olur, 10 saniyede bir `flow1s_write` ile toplu yazılır. Hata olursa satırlar tamponda kalıp yeniden denenir. `/health` çıktısında `flow1s`.

## Bekleyen

1. **İş sunucusunun dağıtımı** (Fly.io ya da Hetzner) — kayıt ancak o zaman başlar. Alış/satış kaydı ve haber dışı diğer sunucu işleri de bunu bekliyor.
2. 7 gün sonra doğrulama aracının çalıştırılması ve karar.
