# Sosyal içerik (otomatik)

Her gün 09:00 (TR) sesli, dikey (1080×1920) bir video üretilir ve **yalnızca özel sohbete** (`TG_OZEL_CHAT_ID`) hazır açıklamasıyla gelir; Instagram Reels ve TikTok'a elle paylaşılır. Zamanlı çalışma kanala bir şey göndermez. Kod: `tools/sosyal.mjs`, `tools/sosyal-hikaye.mjs` (hikâye videoları), `tools/sosyal-tanitim.mjs` (tanıtım, reklam kurgusu, seslendirme, müzik), `tools/sosyal-lib.mjs` (süzgeç, kart, AI çağrısı). Zamanlayıcı: `.github/workflows/sosyal.yml`.

## Hikâye videoları (varsayılan, `MOD=hikaye`)

Düz reklam yerine önce ilgi çekici bir hikâye, sonra doğal bir bağla Gogili. Yapı: kanca cümlesi → hikâye (büyük yazılı tarih ve rakam anları) → tek cümlelik bağ (uygulamanın gerçek ekranından kareler) → "Ücretsiz başla · gogili.app". 16–44 sn.

Haftalık düzen (Türkiye günü): Çarşamba ve Cumartesi **günün olayı** (`bugun`: takip edilen coinler içinde son 24 saatte en çok oynayan, rakamlar sunucunun gerçek ölçümünden); diğer günler **kripto tarihinden bir hikâye**. Hikâyenin yıldönümünde o hikâye öne geçer (ör. 18 Aralık → HODL). Elle seçmek için Run workflow → Hikâye: `pizza, genesis, hodl, mtgox, karapersembe, luna, ftx, etf, halving, yuzbin, bugun`.

AI yalnızca hikâyenin kaynağı kontrol edilmiş olgularını anlatır; olgularda olmayan bir yıl yazarsa, tavsiye ya da kazanç dili kullanırsa, AI'ı sınırsız diye anlatırsa kalıp metne düşer. Yeni hikâye eklerken olguları önce kaynaktan kontrol et.

Kapanıştaki Gogili bölümü her içeriğe özeldir (`tools/sosyal-kapanis.mjs`, `OUTRO`): ekrandaki parite (BTC, ETH, SOL, DOGE), grafiğin şekli, çizilen şey (destek, trend, emir duvarı, alarm, likidasyon...) ve yapay zekâya sorulan soru o günün konusundan gelir. Yeni içerik eklerken `OUTRO`'ya da bir satır ekle.

Hikâye kaynakları (Aralık 2026'da kontrol edildi): Pizza Günü ve genesis blok genel kabul görmüş kayıtlar; HODL (18.12.2013, bitcointalk), Mt. Gox (Şubat 2014, ~850 bin BTC; IEEE Spectrum, PBS), Kara Perşembe (12.03.2020, 24 saatte ~%37; The Next Web), LUNA/UST (Mayıs 2022, ~40 milyar $; Time, The Block), FTX (72 saatte ~6 milyar $, 11.11.2022 iflas; Reuters/Investing.com, Fortune), spot ETF (10.01.2024, 11 fon; The Block), yarılanma (20.04.2024, 6,25 → 3,125), 100 bin $ (5.12.2024). Bitcoin makalesi (31.10.2008, Satoshi Nakamoto, kriptografi e-posta listesi, 9 sayfa: history.com, theblock.co), Dogecoin (6.12.2013, Billy Markus ve Jackson Palmer, şaka olarak: Wikipedia, dogecoin.com), Ethereum (Frontier ana ağı 30.07.2015: blog.ethereum.org; Buterin'in 2013 sonundaki makalesi: ethereum.org) Aralık 2026'da kontrol edildi.

## Tanıtım videoları (`MOD=tanitim`)

Temalar gün gün sırayla döner (elle seçmek için Run workflow → İçerik: tanitim, Tema):
- `ai`: "Grafiğe sor. Türkçe cevaplasın." Soru yazılır, Gogili o günün gerçek ölçümüyle cevaplar, "İlk 5 soru ücretsiz" rozeti.
- `sinirsiz`: "Çizim sınırı yok. Ücret yok." Grafiğe çizimler birikir, sayaç ∞ olur; sınırsız çizim, sınırsız alarm, reklamsız, 0 ₺.
- `nabiz`: "Piyasanın içini gör." BTC, ETH, SOL ve alıcı-satıcı baskısı.

Video bir reklam kurgusudur: kısa bir giriş yazısı, ardından uygulamanın gerçek telefon ekranı (`tools/sosyal-cekim.mjs`, `app.html` tarayıcıda açılır; son 48 saatin mumları sunucunun gerçek saatlik kapanışları, AI cevabı ve emir defteri gösterim için hazırlanır, çizimleri ve katmanları uygulama kendi kodu ile hesaplar) hızlı geçişler, yakınlaşma ve alt yazılarla; sonda "Ücretsiz başla · gogili.app". Arka planda ffmpeg ile üretilen telifsiz müzik çalar, seslendirme konuşurken kısılır. Uygulama ekranı alınamazsa çizimli sahneye düşer.

Seslendirme metnini AI yazar (en fazla 260 karakter, yalnızca verilen ürün gerçekleri; AI'ı sınırsız diye anlatırsa, kazanç vaat ederse ya da süzgeçten geçmezse kalıp metin). Ses OpenRouter üzerinden ElevenLabs ile (`elevenlabs/eleven-v4-turbo`, ses `george`; aynı `OPENROUTER_KEY`, günde yaklaşık 1 sent). Sesi değiştirmek için GitHub → Settings → Secrets and variables → Actions → Variables: `TTS_VOICE` (ör. `brian`, `sarah`, `daniel`). Video sesin süresine göre 12–30 sn; sonda "Ücretsiz başla · gogili.app" kartı. Alttaki 380 px boş (TikTok/Reels yazıları oraya biner). Ses alınamazsa video sessiz çıkar; video çizilemezse yedek olarak piyasa kartı gider.

AI ya da ses neden devreye girmedi: Actions kaydında sarı uyarı satırında her modelin nedeni yazar (anahtar yok, HTTP hatası, çok uzun, süzgeç).

Geliştirme: dalda `tools/sosyal*` değişince **Sosyal önizleme** iş akışı üç hikâye videosunu (pizza, karapersembe, bugun) üretir (göndermez) ve kayda küçük bir kare panosu yazar.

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
