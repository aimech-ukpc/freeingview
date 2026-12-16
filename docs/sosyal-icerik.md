# Sosyal içerik (otomatik)

Her gün 09:00 (TR) sesli, dikey (1080×1920) bir tanıtım videosu üretilir. Kod: `tools/sosyal.mjs`, `tools/sosyal-tanitim.mjs` (tema, seslendirme, sahne), `tools/sosyal-lib.mjs` (süzgeç, kart, AI çağrısı). Zamanlayıcı: `.github/workflows/sosyal.yml`.

Temalar gün gün sırayla döner (elle seçmek için Run workflow → Tema):
- `ai`: "Grafiğe sor. Türkçe cevaplasın." Soru yazılır, Gogili o günün gerçek ölçümüyle cevaplar, "İlk 5 soru ücretsiz" rozeti.
- `sinirsiz`: "Çizim sınırı yok. Ücret yok." Grafiğe çizimler birikir, sayaç ∞ olur; sınırsız çizim, sınırsız alarm, reklamsız, 0 ₺.
- `nabiz`: "Piyasanın içini gör." BTC, ETH, SOL ve alıcı-satıcı baskısı.

Video bir reklam kurgusudur: kısa bir giriş yazısı, ardından uygulamanın gerçek telefon ekranı (`tools/sosyal-cekim.mjs`, `app.html` tarayıcıda açılır; son 48 saatin mumları sunucunun gerçek saatlik kapanışları, AI cevabı ve emir defteri gösterim için hazırlanır, çizimleri ve katmanları uygulama kendi kodu ile hesaplar) hızlı geçişler, yakınlaşma ve alt yazılarla; sonda "Ücretsiz başla · gogili.app". Arka planda ffmpeg ile üretilen telifsiz müzik çalar, seslendirme konuşurken kısılır. Uygulama ekranı alınamazsa çizimli sahneye düşer.

Seslendirme metnini AI yazar (en fazla 260 karakter, yalnızca verilen ürün gerçekleri; AI'ı sınırsız diye anlatırsa, kazanç vaat ederse ya da süzgeçten geçmezse kalıp metin). Ses OpenRouter üzerinden ElevenLabs ile (`elevenlabs/eleven-v4-turbo`, ses `george`; aynı `OPENROUTER_KEY`, günde yaklaşık 1 sent). Sesi değiştirmek için GitHub → Settings → Secrets and variables → Actions → Variables: `TTS_VOICE` (ör. `brian`, `sarah`, `daniel`). Video sesin süresine göre 12–30 sn; sonda "Ücretsiz başla · gogili.app" kartı. Alttaki 380 px boş (TikTok/Reels yazıları oraya biner). Ses alınamazsa video sessiz çıkar; video çizilemezse yedek olarak piyasa kartı gider.

AI ya da ses neden devreye girmedi: Actions kaydında sarı uyarı satırında her modelin nedeni yazar (anahtar yok, HTTP hatası, çok uzun, süzgeç).

Geliştirme: dalda `tools/sosyal*` değişince **Sosyal önizleme** iş akışı üç videoyu üretir (göndermez) ve kayda küçük bir kare panosu yazar.

Çıktılar her çalışmada Actions → Sosyal içerik → Artifacts → `sosyal-cikti`: `video.mp4`, `ses.mp3`, `ses-izi.wav`, `ek-*.jpg` (uygulama kareleri), `seslendirme.txt`, `metin-video.txt` (TikTok/Reels), `metin-x.txt`, `metin-telegram.txt`.

## Telegram'a otomatik gönderim (iki secret)
1. Telegram'da @BotFather → `/newbot` → ad ver → verdiği jetonu kopyala.
2. Kanal aç (ya da önce kendi sohbetinde dene), botu kanala yönetici olarak ekle.
3. Sohbet kimliği: herkese açık kanalda `@kanaladi`; kendi sohbetin için bota bir mesaj yaz, sonra `https://api.telegram.org/bot<JETON>/getUpdates` adresinde `chat.id`.
4. GitHub → Settings → Secrets and variables → Actions: `TG_BOT_TOKEN`, `TG_CHAT_ID`.
5. Actions → Sosyal içerik → Run workflow ile dene.

## Video ve X metni telefonuna (isteğe bağlı üçüncü secret)
1. Bota Telegram'dan bir mesaj yaz (botun seninle konuşabilmesi için).
2. Kendi sohbet kimliğin: Telegram'da @userinfobot'a yaz, verdiği `Id` sayısı.
3. GitHub secret: `TG_OZEL_CHAT_ID` = o sayı.
4. Her sabah bot sana videoyu (TikTok/Reels metniyle) ve ayrı bir mesajla X metnini atar. Kanala da aynı video gider. Videoyu kaydedip uygulamadan yüklersin, X metnini kopyalarsın.

## Dil kuralı
Ürünü anlat, piyasa için yalnızca ölçüm: al/sat, hedef, tahmin, kazanç vaadi yok; AI asistanı ücretsiz kısmı "ilk 5 soru", sınırsız olan çizim ve alarmdır; her içerikte "Gogili ölçer, yatırım tavsiyesi vermez." Süzgeç listesi `tools/sosyal-lib.mjs` içinde (`YASAK`).

## Sonraki adımlar (henüz yok)
- X'e otomatik gönderim: X API gönderi başına ücretli (bağlantısız gönderi ~0,015 $, bağlantılı ~0,20 $; docs.x.com fiyat sayfası, Aralık 2026).
- Kısa videoyu doğrudan yüklemek (Shorts/Reels/TikTok): TikTok ve Instagram API'leri denetim / profesyonel hesap ister; şimdilik video telefona gelir, yükleme elle.
