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
