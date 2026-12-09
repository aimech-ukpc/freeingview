# Lansman kontrol listesi

Son güncelleme: 7 Aralık 2026. Sahip: **U** = Utku (ürün sahibi), **C** = Claude (kod).
Durum: ✅ bitti · 🟡 kısmen · ⬜ yapılmadı · ⛔ engelli (sebep yanında)

## A. Lansmanı engelleyenler (bunlar olmadan açık lansman yok)

| # | İş | Sahip | Durum | Not |
|---|---|---|---|---|
| A1 | Giriş e-postaları için özel SMTP (Resend ya da Brevo) | U → C | ⬜ | Supabase'in yerleşik e-postası saatte birkaç e-posta gönderir; lansman günü kayıtlar takılır. U hesap açar ve alan adını doğrular; C Supabase Auth ayarını adım adım tarif eder |
| A2 | Gizlilik metni ve kullanım koşulları: köşeli alanlar + hukukçu kontrolü | U | 🟡 | Metinler güncel ve eksiksiz taslak (C, 7 Ara). Doldurulacak: unvan, adres, e-posta, sunucu bölgeleri, yurt dışı aktarım dayanağı, cayma/iade, yetkili mahkeme |
| A3 | Sunucu fiyat alarmları canlıda deneme | U | ⬜ | Zil → bildirim izni → test bildirimi; fiyatın biraz üstüne alarm kur, uygulamayı kapat, bildirim geliyor mu. Tanıtım sayfası "uygulama kapalıyken de gelir" diyor |
| A4 | Supabase proje bölgesi | U | ⬜ | Dashboard → Project Settings → General. ABD ise Binance sunucu isteklerini engelleyebilir (alarmlar çalışmaz) |
| A5 | Telefonda uçtan uca deneme (iPhone + Android) | U | 🟡 | Yatay ekran, basılı tutma düzeltildi. Kontrol: giriş (Google + e-posta), AI, alarm, ana ekrana ekleme, sohbet geçmişi |

## B. Lansmandan önce güçlü öneri

| # | İş | Sahip | Durum | Not |
|---|---|---|---|---|
| B1 | Alan adı (ör. tfa.app / tfa.com.tr) | U → C | ⬜ | github.io adresi marka için zayıf; `robots.txt` ve arama motoru kaydı ancak kök alan adında çalışır. U alan adını alır; C GitHub Pages, Supabase giriş adresleri, `ALLOWED_ORIGINS`, paylaşım etiketlerini günceller |
| B2 | Tanıtım sayfası ekran görüntüsü | U | ⬜ | `img/ekran-telefon.jpg` eski tasarım. Telefondan gerçek veriyle bir ekran görüntüsü yeter; paylaşım görseli (`img/og.jpg`) da ondan yeniden üretilir |
| B3 | Kapalı beta (Pro ilgisi bırakanlar + 2–3 içerik üreticisi) | U | ⬜ | 2–3 hafta; hata takibi ve geri bildirim |
| B4 | Sosyal hesaplar (X, Telegram kanalı) ve ilk videolar | U | ⬜ | Senaryo taslaklarını C yazabilir |
| B5 | Veri koruma: VERBİS kaydı gerekip gerekmediği | U | ⬜ | Mali müşavir / hukukçu ile |

## C. Kodda yapılanlar (lansman hazırlığı)

| # | İş | Durum |
|---|---|---|
| C1 | Gizlilik metni: sohbet geçmişi, alarmlar, bildirim, hata kaydı, Pro verileri, aktarım listesi | ✅ |
| C2 | Kullanım koşulları taslağı (`kosullar.html`): tavsiye değildir, AI ve alarm sınırları, Pro, sorumluluk | ✅ |
| C3 | Girişte koşullar onayı metni, hesap sayfasında bağlantı | ✅ |
| C4 | "Verilerimi indir": alarmlar, bildirim abonelikleri, Pro verileri eklendi | ✅ |
| C5 | Paylaşım önizlemesi (Open Graph / X kartı, 1200×630 görsel) | ✅ |
| C6 | `robots.txt`, `sitemap.xml`, 404 sayfası, hesap/yönetim/arşivde `noindex` | ✅ (robots ancak kök alan adında etkili) |
| C7 | Güvenlik denetimi: tüm tablolarda RLS, hassas fonksiyonlar kapalı, `is_pro` girişsiz erişime kapatıldı | ✅ |
| C8 | Uçtan uca testler her push'ta, hata takibi yönetim panelinde | ✅ |
| C9 | Ölçüm paneli: aktivasyon, ertesi gün ve 2. hafta tutunma, girişe dönüşüm | ✅ |
| C11 | Sade/Uzman görünüm, ilk açılış yönlendirmesi, "Şu an" cümlesi | ✅ |
| C10 | Paylaş düğmesi (logolu grafik görseli), davet sistemi | ⬜ (pazarlama, sonra) |

## D. Pro satışı için (lansmandan sonra olabilir)

| # | İş | Sahip | Durum |
|---|---|---|---|
| D1 | Şahıs şirketi + mali müşavir | U | ⬜ |
| D2 | iyzico / PayTR abonelik teklifi ve başvuru | U | ⬜ |
| D3 | Mesafeli satış sözleşmesi + ön bilgilendirme formu | U (hukukçu) | ⬜ |
| D4 | Ödeme entegrasyonu (webhook → `pro_until`) | C | ⬜ (D2 sonrası) |
| D5 | İş sunucusu dağıtımı (Fly.io, `FLY_API_TOKEN`) + 48 saat gözlem | U → C | ⬜ |
| D6 | Pro arayüzü: akış alarmı, tarayıcı, brifing ekranları | C | ⬜ |

## Lansman günü

1. Supabase kullanımını ve yönetim panelindeki hata listesini izle (ilk 24 saat).
2. AI maliyetini OpenRouter panelinden izle; beklenmedik artışta `AI_GLOBAL_PER_MIN` düşürülür.
3. Bir sorun çıkarsa geri dönüş: `main`'i önceki commit'e almak birkaç dakikalık iş (C).

## Açık tespiti (8 Aralık 2026)

Doğrulama: ✔ bu ortamda ölçüldü/kontrol edildi · ? senin doğrulaman gerekiyor.

### Kritik: lansmanı durdurur

| # | Açık | Neden önemli | Çözüm | Sahip |
|---|---|---|---|---|
| K1 | Giriş e-postası: özel SMTP yok, kayıtta robot koruması (captcha) yok ✔ | Giriş e-postayla bağlantı (magic link). Supabase'in yerleşik e-postası saatte birkaç e-posta; lansman günü kayıt kilitlenir. Robot koruması olmadığı için herkes başkasının adresine e-posta yağdırabilir, sahte hesap açabilir | Resend/Brevo SMTP + Cloudflare Turnstile (ücretsiz) Supabase Auth'a bağlanır | U hesaplar, C entegrasyon |
| K2 | Google ile girişin yayın durumu ? | Google Cloud'daki onay ekranı "Testing" modundaysa yalnızca test listesindekiler girebilir | Google Cloud → OAuth consent screen → "In production" | U |
| K3 | Sunucu alarmları canlıda hiç denenmedi, Supabase bölgesi bilinmiyor ? | Tanıtım sayfası "uygulama kapalıyken bildirim gelir" diyor | Alarm testi + bölge bilgisi; çalışmazsa sunucuyu Avrupa'ya taşıma ya da metni düzeltme | U test, C düzeltme |
| K4 | Yasal: metinler taslak, şirket yok, 18 yaş şartı yok ✔ | KVKK, tüketici mevzuatı, SPK dili | Hukukçu kontrolü, unvan bilgileri, koşullara 18+ | U |
| K5 | GitHub Pages'te barındırma ✔ | GitHub'ın kullanım şartları Pages'in ticari SaaS / online işletme için kullanılmasına izin vermiyor. Ücretsiz lansmanda gri alan, Pro satışında açık ihlal | Cloudflare Pages (ücretsiz) + kendi alan adı | U alan adı, C taşıma |
| K6 | Repo herkese açık ✔ | Kod, AI talimatı, fiyat stratejisi, lansman listesi, sunucu mimarisi herkesin okuyabileceği yerde. Gizli anahtar yok (kontrol edildi) | Barındırma taşınınca repo gizli yapılır (GitHub Pages ücretsiz planda gizli repodan yayın yapmaz) | U karar |

### Yüksek: ilk haftada can yakar

| # | Açık | Çözüm | Sahip |
|---|---|---|---|
| Y1 | **Sınırlar eklendi (9 Ara).** Supabase ücretsiz plan: yedek yok (günlük yedek Pro'da), 500 MB sınır. Ölçüm ve hata tabloları dakikada 3000 / 300 kayıtla dolabilir (kötü niyetli biri günde milyonlarca satır yazabilir) ✔ | C: cihaz başına günlük sınır, genel sınırı düşürme. U: lansmanda Supabase Pro (25 $/ay) | C + U |
| Y2 | AI kötüye kullanım: ücretsiz 5 soru hesap başına, geçici e-postalarla sınırsız hesap | K1'deki captcha + OpenRouter panelinde aylık harcama sınırı | U (+ K1) |
| Y3 | ~~Uygulamada geri bildirim / iletişim yolu yok~~ **Yapıldı (9 Ara):** form + yönetim listesi. Destek e-postası hâlâ yok ✔ | "Geri bildirim" düğmesi → tablo → yönetim panelinde liste; destek e-postası | C + U e-posta |
| Y4 | Gerçek veriyle uçtan uca hiç test yok; bu ortam borsalara erişemiyor ✔. Daha önce kullanıcı ağında "Failed to fetch" görüldü | Beta: farklı cihaz ve ağlar. C: veri alınamazsa açık mesaj + diğer borsaya geçiş önerisi | U beta, C mesaj |
| Y5 | **Karar: değiştirilmeyecek** (anlık hesaplama ürünün görsel değeri). Pil/ısınma: her canlı mum güncellemesinde tüm hesap yeniden yapılıyor. 4× yavaşlatılmış telefon CPU'sunda güncelleme başına ~33 ms (ölçüldü) ✔ | Ağır hesaplar (hayalet, koni, göstergeler) mum kapanışında ya da saniyede bir | C |
| Y6 | Çöküş haberi yok: hatalar panelde birikir ama kimse bildirim almaz; site ya da sunucu düşerse fark edilmez | C: hata patlamasında e-posta. U: UptimeRobot (ücretsiz) | C + U |

### Orta

- O1: `app.html` 2.900 satır, tek dosya (279 KB). Değişiklik riski yüksek; 37 uçtan uca test var ama kapsam dar. Lansman engeli değil.
- O2: Likidasyon verisi eksik sayılır: Binance tüm piyasa akışı parite başına saniyede en fazla 1 likidasyon gönderir. Açıklamalarda belirtilmeli.
- O3: Erişilebilirlik: kırmızı/yeşil renk körlüğü, grafik ekran okuyucuya kapalı.
- O4: iPhone'da bildirim ancak ana ekrana eklenince çalışır; kurulum yönlendirmesi var ama alarm kurarken tekrar hatırlatılmalı.

### Ürün zayıflıkları (stratejik)

- Z1: Çok özellik, net tek vaat yok. Sade mod yeni ve gerçek kullanıcıyla denenmedi. Ölçüm yeni başladı.
- Z2: AI ürünün kalbi ama ücretsiz deneyim toplam 5 soru. Kullanıcı "aha" anına varmadan hak bitebilir; beta verisiyle karar (ör. günde 3).
- Z3: Güven ve sosyal kanıt yok: yeni marka, kripto kitlesi şüpheci, tanıtım görseli eski, kullanıcı yorumu yok.
- Z4: Farklılaşma (Türkçe AI + emir akışı) kopyalanabilir; repo da açık.
- Z5: Tamamen Binance/Bybit'in herkese açık API'sine bağımlı. Borsa politikası değişirse ürün durur. Ticari kullanım şartları hukuken kontrol edilmedi.
- Z6: Gelir yok: Pro satılamıyor (şirket + ödeme yok); maliyetler (AI, Supabase Pro, alan adı) cepten.
- Z7: Uygulama mağazasında yok; PWA keşfedilmesi zor.
