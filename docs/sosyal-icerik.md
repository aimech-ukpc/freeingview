# Sosyal içerik (otomatik)

Her gün 09:00 (TR) iş sunucusunun `/kart` ucundan BTC, ETH, SOL ölçümleri alınır, kısa bir metin yazılır (AI; süzgeçten geçmezse kalıp metin) ve 1080×1350 marka kartı çizilir. Kod: `tools/sosyal.mjs`, `tools/sosyal-lib.mjs`. Zamanlayıcı: `.github/workflows/sosyal.yml`.

Ayrıca 12 saniyelik dikey video (`video.mp4`, 1080×1920) çizilir: başlık, üç paritenin çizgisi sırayla çizilir, sonda marka, adres ve not. Alttaki 380 px boş bırakılır (TikTok/Reels yazıları oraya biner). Ses izi sessizdir; müziği uygulamada eklersin.

Çıktılar her çalışmada Actions → Sosyal içerik → Artifacts → `sosyal-cikti`: `kart.png`, `video.mp4`, `metin-x.txt` (bağlantısız, 280 karakter içinde), `metin-telegram.txt`, `metin-video.txt`.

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
4. Her sabah bot sana videoyu (TikTok/Reels metniyle) ve ayrı bir mesajla X metnini atar. Videoyu kaydedip uygulamadan yüklersin, X metnini kopyalarsın.

## Dil kuralı
Yalnızca ölçüm: al/sat, hedef, tahmin yok; her içerikte "Gogili ölçer, yatırım tavsiyesi vermez." Süzgeç listesi `tools/sosyal-lib.mjs` içinde (`YASAK`).

## Sonraki adımlar (henüz yok)
- X'e otomatik gönderim: X API gönderi başına ücretli (bağlantısız gönderi ~0,015 $, bağlantılı ~0,20 $; docs.x.com fiyat sayfası, Aralık 2026).
- Kısa videoyu doğrudan yüklemek (Shorts/Reels/TikTok): TikTok ve Instagram API'leri denetim / profesyonel hesap ister; şimdilik video telefona gelir, yükleme elle.
