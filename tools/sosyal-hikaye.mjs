// Gogili hikâye videoları: düz reklam yerine önce ilgi çekici bir hikâye ya da günün piyasa olayı, sonra doğal bir bağla Gogili.
// Hikâye bankası: kripto tarihinden kaynağı kontrol edilmiş olaylar (aşağıdaki facts). AI yalnızca bu olguları anlatır, tarih ve rakam uyduramaz.
// "bugun": sunucunun gerçek ölçümünden günün en çok oynayan coini (hikâye uydurulmaz, rakamlar ölçümden).
// Görüntü: hikâye bölümünde büyük yazılı "anlar" (tarih, rakam), sonra uygulamanın gerçek ekranından köprü kareleri (tools/sosyal-tanitim.mjs adHtml).
import { DISCLAIMER, base, guard, chat, esc, spark } from './sosyal-lib.mjs';
import { normScript } from './sosyal-tanitim.mjs';

export const STORY_DUR = { min: 16, max: 44 };
export const storyDur = voiceSec => Math.min(STORY_DUR.max, Math.max(STORY_DUR.min, Math.ceil((voiceSec || 0) + 0.5 + 2.4)));

const NAMES = { BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana', XRP: 'XRP', DOGE: 'Dogecoin' };
const spoken = sym => NAMES[base(sym)] ?? base(sym);
const say = v => String(Math.abs(v).toFixed(1)).replace('.', ',');
const usdSay = v => v >= 1e9 ? `${say(v / 1e9)} milyar dolar` : `${Math.round(v / 1e6)} milyon dolar`;
const usdShow = v => v >= 1e9 ? `≈ ${(v / 1e9).toFixed(1).replace('.', ',')} milyar $` : `≈ ${Math.round(v / 1e6)} milyon $`;
const px = v => v >= 1000 ? Math.round(v).toLocaleString('tr-TR') : v.toLocaleString('tr-TR', { maximumFractionDigits: v >= 10 ? 1 : 4 });

/* Köprüler: hikâyeden Gogili'ye geçiş, ürün gerçekleriyle (index.html ile aynı) */
export const BRIDGE = {
  ai: 'Gogili grafiğin yanında Türkçe konuşan bir yapay zekâ asistanıdır: soruyu Türkçe sorarsın, grafiği okuyup Türkçe cevaplar ve grafiğe çizer. İlk 5 soru ücretsizdir (sınırsız DEĞİL).',
  sinirsiz: 'Gogili\'de grafik, çizim ve fiyat alarmları ücretsiz ve sınırsızdır; fiyat seviyene gelince telefona bildirim gelir (bildirim için ücretsiz giriş gerekir). Reklam yok, kart yok.',
  nabiz: 'Gogili bekleyen emir duvarlarını, likidasyonları ve alıcı-satıcı baskısını borsanın ham verisinden hesaplayıp grafiğin üstünde gösterir. Bu katmanlar ücretsizdir.',
  kasa: 'Gogili para tutmaz: hesabına para yatırılmaz, kart istemez; sadece grafiği ölçer ve gösterir. Grafik ve çizim ücretsizdir.',
};

/* Hikâye bankası. md: yıldönümü (TR takvimi, "AA-GG"); o gün sıradan önce gelir.
   Kaynaklar (Aralık 2026'da kontrol edildi): docs/sosyal-icerik.md → Hikâye kaynakları. */
export const STORIES = [
  { id: 'pizza', md: '05-22', year: '2010', bridge: 'sinirsiz', shots: 'sinirsiz', scenes: ['a 2010-era laptop on a cluttered home developer desk at night, glowing screen, warm desk lamp, dark teal shadows', 'two closed pizza delivery boxes stacked on a wooden table, warm orange light, steam, cinematic close-up', 'a mountain of glowing golden coins in a dark vault, dramatic rim light'],
    tags: '#bitcoin #kriptotarihi #pizzaday',
    facts: ['22 Mayıs 2010\'da Laszlo Hanyecz adlı bir yazılımcı iki pizza için 10 bin bitcoin ödedi.', 'O gün bu 10 bin bitcoin yaklaşık 41 dolar ediyordu.', 'Bitcoin ile yapılan bilinen ilk gerçek dünya alışverişlerinden biri sayılır; 22 Mayıs her yıl Bitcoin Pizza Günü olarak anılır.'],
    beats: d => [['22 Mayıs 2010', 'bir yazılımcı'], ['10.000 BTC', 'iki pizza için'], ['≈ 41 $', 'o günkü değeri'], [usdShow(10000 * d.btc), 'bugünkü değeri']],
    extra: d => `Bugün aynı 10 bin bitcoin yaklaşık ${usdSay(10000 * d.btc)} ediyor (Bitcoin bugün ${px(d.btc)} dolar, ölçümden).`,
    fallback: d => `İki pizza için ne kadar öderdin? 22 Mayıs 2010'da Laszlo Hanyecz iki pizza için 10 bin bitcoin ödedi. O gün bu yaklaşık 41 dolar ediyordu. Bugün aynı 10 bin bitcoin yaklaşık ${usdSay(10000 * d.btc)}. Fiyatın bu yolculuğunu kendi grafiğinde izle, çizim ücretsiz ve sınırsız. gogili nokta app` },
  { id: 'genesis', md: '01-03', year: '2009', bridge: 'ai', shots: 'ai', scenes: ['an old printed newspaper folded on a wooden desk in cold morning light, headline blurred and unreadable', 'an abstract glowing cube floating alone in darkness, the first link of a chain, teal light', 'a classical bank building facade with stone columns at dusk under heavy storm clouds'],
    tags: '#bitcoin #kriptotarihi #satoshi',
    facts: ['3 Ocak 2009\'da Bitcoin\'in ilk bloğu (genesis blok, blok 0) oluşturuldu.', 'İlk bloğun içine The Times gazetesinin o günkü manşeti yazıldı: Maliye bakanı bankalar için ikinci kurtarma paketinin eşiğinde.', 'Bu not bugün hâlâ zincirin en başında duruyor.'],
    beats: () => [['3 Ocak 2009', 'ilk blok'], ['Blok 0', 'genesis'], ['The Times', 'manşet zincirde'], ['Bankalara 2. kurtarma', 'o günün haberi']],
    fallback: () => 'Bitcoin bir gazete manşetiyle doğdu. 3 Ocak 2009\'da ilk blok oluşturuldu ve içine The Times\'ın o günkü manşeti yazıldı: bankalar için ikinci kurtarma paketi kapıda. Bu not hâlâ zincirin en başında duruyor. Bitcoin\'in bugününü merak ediyorsan Gogili\'ye Türkçe sor, grafiği senin için okusun. gogili nokta app' },
  { id: 'hodl', md: '12-18', year: '2013', bridge: 'sinirsiz', shots: 'sinirsiz', scenes: ['silhouette of a person from behind at a computer in a dark room at night, a glass of whisky on the desk', 'a monitor glowing red in a dark room, abstract falling candlestick chart, nothing readable', 'a hand tightly gripping a golden coin, dramatic low key light'],
    tags: '#bitcoin #hodl #kriptotarihi',
    facts: ['18 Aralık 2013\'te Bitcoin fiyatı sert düşerken bir forum kullanıcısı "I am holding" (tutuyorum) yerine yanlışlıkla "I AM HODLING" yazdı.', 'Kendisi viski içerken yazdığını söylüyordu.', 'Bu yazım hatası kriptonun en bilinen sloganı oldu: HODL, yani düşüşte panik yapmadan tutmak.'],
    beats: () => [['18 Aralık 2013', 'fiyat sert düşüyor'], ['I AM HODLING', 'bir yazım hatası'], ['HODL', 'kriptonun sloganı']],
    fallback: () => 'Kriptonun en ünlü kelimesi bir yazım hatası. 18 Aralık 2013\'te fiyat sert düşerken bir forum kullanıcısı, tutuyorum demek isterken I am hodling yazdı. Hata sabrın sloganı oldu: HODL. Ekran başında beklemek yerine seviyeni çiz, alarmını kur, fiyat gelince bildirim gelsin. gogili nokta app' },
  { id: 'mtgox', md: '02-28', year: '2014', bridge: 'kasa', shots: 'sinirsiz', scenes: ['a rainy Tokyo side street at night with neon reflections on wet asphalt, signs blurred and unreadable', 'an empty server room with blinking lights, ominous blue glow, fog', 'a heavy locked steel vault door in cold light'],
    tags: '#bitcoin #mtgox #kriptotarihi',
    facts: ['Şubat 2014\'te dünyanın en büyük bitcoin borsalarından Mt. Gox çekimleri durdurdu ve iflas başvurusu yaptı.', 'Borsa yaklaşık 850 bin bitcoinin kaybolduğunu açıkladı.', 'Kullanıcılar paralarını geri almak için yıllarca bekledi.'],
    beats: () => [['Şubat 2014', 'Mt. Gox'], ['Çekimler durdu', 'iflas başvurusu'], ['850.000 BTC', 'kayıp']],
    fallback: () => 'Bir borsa, 850 bin bitcoinin kaybolduğunu açıkladı. Şubat 2014\'te dünyanın en büyük bitcoin borsalarından Mt. Gox çekimleri durdurdu ve iflas başvurusu yaptı. Kullanıcılar yıllarca bekledi. Gogili senin paranı tutmaz, kart da istemez; sadece grafiği ölçer ve gösterir. gogili nokta app' },
  { id: 'karapersembe', md: '03-12', year: '2020', bridge: 'nabiz', shots: 'nabiz', scenes: ['a stormy sky over a city skyline at dusk with lightning', 'trading screens glowing red in a dark empty office at night, abstract charts, nothing readable', 'a long chain of dominoes falling, dramatic macro shot, dark background'],
    tags: '#bitcoin #likidasyon #kriptotarihi',
    facts: ['12 Mart 2020\'de, Kara Perşembe olarak anılan günde Bitcoin 24 saatte yaklaşık yüzde 37 değer kaybetti.', 'Sert düşüş kaldıraçlı pozisyonları zorla kapattırdı (likidasyon) ve bu kapanışlar düşüşü büyüttü.'],
    beats: () => [['12 Mart 2020', 'Kara Perşembe'], ['−%37', '24 saatte'], ['Likidasyon zinciri', 'düşüş düşüşü büyüttü']],
    fallback: () => 'Bitcoin bir günde üçte birinden fazlasını kaybetti. 12 Mart 2020\'de, adı Kara Perşembe olarak kalan günde fiyat 24 saatte yaklaşık yüzde 37 düştü. Kaldıraçlı pozisyonlar zorla kapandı ve bu kapanışlar düşüşü büyüttü. Gogili bu likidasyonları ve satıcı duvarlarını grafiğin üstünde gösterir. gogili nokta app' },
  { id: 'luna', md: '05-09', year: '2022', bridge: 'sinirsiz', shots: 'sinirsiz', scenes: ['a pale moon over a dark calm ocean, eerie mood', 'a sand castle crumbling at night under moonlight', 'a shattered glass coin on a dark reflective floor'],
    tags: '#kripto #luna #kriptotarihi',
    facts: ['Mayıs 2022\'de 1 dolarda sabit kalması gereken UST adlı stabil coin dolara bağını kaybetti.', 'Kardeş coin LUNA birkaç gün içinde yüzde 99\'dan fazla değer kaybetti.', 'Yaklaşık 40 milyar dolarlık piyasa değeri silindi.'],
    beats: () => [['Mayıs 2022', 'UST ve LUNA'], ['1 $ → ?', 'sabit sanılan fiyat'], ['−%99', 'birkaç günde'], ['≈ 40 milyar $', 'silinen değer']],
    fallback: () => 'Bir dolarda sabit kalması gereken bir coin, birkaç günde her şeyi değiştirdi. Mayıs 2022\'de UST dolara bağını kaybetti, kardeşi LUNA birkaç gün içinde yüzde 99\'dan fazla değer kaybetti. Yaklaşık 40 milyar dolar silindi. Fiyat senin seviyene gelince haberin olsun: Gogili\'de alarm ücretsiz ve sınırsız. gogili nokta app' },
  { id: 'ftx', md: '11-11', year: '2022', bridge: 'nabiz', shots: 'nabiz', scenes: ['silhouettes of a long queue of people outside a glass tower at night', 'an empty modern office floor with the lights switched off, city lights outside', 'a cracked smartphone lying on a dark table, blank screen'],
    tags: '#kripto #ftx #kriptotarihi',
    facts: ['Kasım 2022\'de FTX borsasında kullanıcılar 72 saat içinde yaklaşık 6 milyar dolarlık çekim yaptı.', 'Borsa çekimleri durdurdu ve 11 Kasım 2022\'de iflas başvurusu yaptı.'],
    beats: () => [['Kasım 2022', 'FTX'], ['72 saat', 'çekim dalgası'], ['≈ 6 milyar $', 'çekim'], ['11 Kasım', 'iflas başvurusu']],
    fallback: () => 'Üç günde 6 milyar dolar. Kasım 2022\'de FTX kullanıcıları 72 saat içinde yaklaşık 6 milyar dolarlık çekim yaptı. Borsa çekimleri durdurdu ve 11 Kasım\'da iflas başvurusu yaptı. Panik önce emir defterinde görünür: Gogili alıcı satıcı baskısını ham veriden hesaplar. gogili nokta app' },
  { id: 'etf', md: '01-10', year: '2024', bridge: 'ai', shots: 'ai', scenes: ['a grand stone stock exchange building facade with columns in morning light', 'a busy trading floor with blurred motion of people and screens, nothing readable', 'a single golden coin resting on dark marble, elegant institutional mood'],
    tags: '#bitcoin #etf #kriptotarihi',
    facts: ['10 Ocak 2024\'te ABD\'de piyasa düzenleyicisi SEC, 11 spot Bitcoin ETF\'sine onay verdi.', 'Bu fonlar ertesi gün borsada işlem görmeye başladı.'],
    beats: () => [['10 Ocak 2024', 'ABD, SEC'], ['11 spot ETF', 'onaylandı'], ['Ertesi gün', 'borsada işlem']],
    fallback: () => 'Bitcoin bir gün borsada fon oldu. 10 Ocak 2024\'te ABD\'de SEC, on bir spot Bitcoin ETF\'sine onay verdi ve fonlar ertesi gün işlem görmeye başladı. Böyle bir haberin grafikte nasıl göründüğünü Gogili\'ye Türkçe sorabilirsin, grafiğin üstünde anlatsın. gogili nokta app' },
  { id: 'halving', md: '04-20', year: '2024', bridge: 'ai', shots: 'ai', scenes: ['long rows of crypto mining machines in an industrial hall with blue LED light', 'an hourglass with glowing golden sand, half run through, dark background', 'a golden coin split cleanly into two halves, macro, dramatic light'],
    tags: '#bitcoin #halving #kriptotarihi',
    facts: ['Bitcoin\'de madencilere verilen blok ödülü yaklaşık her 4 yılda bir yarıya iner (halving, yarılanma).', '20 Nisan 2024\'teki dördüncü yarılanmada ödül 6,25 bitcoinden 3,125 bitcoine düştü.'],
    beats: () => [['Her ~4 yıl', 'ödül yarıya iner'], ['20 Nisan 2024', '4. yarılanma'], ['6,25 → 3,125', 'BTC blok ödülü']],
    fallback: () => 'Bitcoin\'de her dört yılda bir maaşlar yarıya iner. Madencilere verilen blok ödülü 20 Nisan 2024\'te 6,25 bitcoinden 3,125 bitcoine düştü. Bu dördüncü yarılanmaydı. Yarılanmanın grafikte nasıl göründüğünü Gogili\'ye Türkçe sor, grafiğin üstünde anlatsın. gogili nokta app' },
  { id: 'yuzbin', md: '12-05', year: '2024', bridge: 'sinirsiz', shots: 'sinirsiz', scenes: ['fireworks over a city skyline at night', 'a climber silhouette standing on a mountain summit at sunrise', 'glowing light trails rising upward in darkness'],
    tags: '#bitcoin #kriptotarihi #grafik',
    facts: ['5 Aralık 2024\'te Bitcoin ilk kez 100 bin doların üstüne çıktı.', 'Yuvarlak rakamlar piyasada eşik olarak konuşulur.'],
    beats: d => [['5 Aralık 2024', 'ilk kez'], ['100.000 $', 'eşik geçildi'], [`${px(d.btc)} $`, 'bugün']],
    extra: d => `Bitcoin bugün ${px(d.btc)} dolar (ölçümden).`,
    fallback: () => 'Yuvarlak rakamlar hep konuşulur. 5 Aralık 2024\'te Bitcoin ilk kez 100 bin doların üstüne çıktı. Senin eşiğin hangi rakam? Gogili\'de seviyeni çiz, alarmını kur, fiyat gelince bildirim telefonuna gelsin. Çizim ve alarm ücretsiz. gogili nokta app' },
];

/* Sahne görselleri: tools/sosyal-gorsel.mjs bir kez üretir (Krea, OpenRouter üzerinden), img/hikaye/<id>-<n>.jpg olarak repoda durur */
export const SCENE_STYLE = 'Cinematic vertical photograph, moody, dark navy and teal color grade, soft film grain, shallow depth of field. Absolutely no text, letters, numbers, logos or watermarks. No recognizable real people or faces.';
export const scenePath = (id, n) => `img/hikaye/${id}-${n + 1}.jpg`;

/* Haftalık düzen (Türkiye günü): Çarşamba ve Cumartesi günün olayı, diğer günler tarihten bir hikâye */
export const WEEK = ['tarih', 'tarih', 'tarih', 'bugun', 'tarih', 'tarih', 'bugun'];   // Paz, Pzt, Sal, Çar, Per, Cum, Cmt

const trDay = iso => new Date(new Date(iso).getTime() + 3 * 3600e3);
/* Günün hikâyesi: HIKAYE ile elle seçilir (id ya da "bugun"); yıldönümü varsa o; yoksa sırayla */
export function storyFor(iso, forced) {
  if (forced === 'bugun') return { id: 'bugun' };
  const f = STORIES.find(s => s.id === forced); if (f) return f;
  const d = trDay(iso), md = `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  const yd = STORIES.find(s => s.md === md); if (yd) return yd;
  if (WEEK[d.getUTCDay()] === 'bugun') return { id: 'bugun' };
  return STORIES[(Math.floor(d.getTime() / 86400e3) + 1) % STORIES.length];
}

/* Günün en çok oynayan coini: gerçek ölçümden olgular ve anlar */
export function today(items) {
  const m = [...items].sort((a, b) => Math.abs(b.ch24) - Math.abs(a.ch24))[0];
  const yon = m.ch24 >= 0 ? 'yükseldi' : 'düştü', name = spoken(m.sym);
  return { id: 'bugun', item: m, bridge: 'ai', shots: 'ai', tags: `#${name.toLocaleLowerCase('tr-TR')} #kripto #piyasa`,
    facts: [`Son 24 saatte takip ettiğimiz coinler içinde en çok ${name} oynadı: yüzde ${say(m.ch24)} ${yon}.`,
      `Gün içinde en yüksek ${px(m.hi)} dolar, en düşük ${px(m.lo)} dolar görüldü.`,
      ...(m.buy3 != null ? [`Son 3 saatte işlemlerin yüzde ${m.buy3}'i alıcı tarafındaydı.`] : []), `4 saatlik eğilim: ${m.trend4h}.`],
    beats: () => [[name, 'günün en çok oynayanı'], [(m.ch24 >= 0 ? '+' : '−') + '%' + say(m.ch24), '24 saatte'], [`${px(m.lo)} – ${px(m.hi)} $`, 'gün içi aralık'],
      ...(m.buy3 != null ? [[`%${m.buy3} alıcı`, 'son 3 saat']] : [])],
    fallback: () => `Dün piyasada en çok ${name} oynadı. Son 24 saatte yüzde ${say(m.ch24)} ${yon}; gün içinde ${px(m.hi)} ile ${px(m.lo)} dolar arasında gidip geldi.${m.buy3 != null ? ` Son 3 saatte işlemlerin yüzde ${m.buy3}'i alıcı tarafındaydı.` : ''} Bu hareketi Gogili'ye Türkçe sor, grafiği okuyup seviyeleri çizsin. gogili nokta app` };
}

/* Hikâyeyi çalıştırılabilir hale getirir: d = { btc } (bugünkü Bitcoin fiyatı) */
export function resolveStory(st, items) {
  if (st.id === 'bugun') return today(items);
  const btc = items.find(m => base(m.sym) === 'BTC')?.px ?? items[0]?.px ?? 0, d = { btc };
  return { ...st, facts: [...st.facts, ...(st.extra ? [st.extra(d)] : [])], beats: () => st.beats(d), fallback: () => st.fallback(d), d };
}

export const STORY_SYS = `Sen Gogili adlı grafik uygulaması için kısa dikey video (Reels, TikTok) seslendirmesi yazarsın. Amaç reklam gibi değil, merak uyandıran bir hikâye anlatmak.
Yapı:
1) İlk cümle kanca: şaşırtıcı bir rakam ya da merak uyandıran kısa bir soru. Uygulamanın adı burada geçmez.
2) Hikâyeyi 2 ya da 3 kısa cümlede anlat. YALNIZCA verilen olguları kullan; tarih, rakam, isim ekleme ya da değiştirme. Olguların hepsini kullanmak zorunda değilsin.
3) Tek cümlelik doğal bir bağ: hikâyeden çıkan dersi verilen Gogili gerçeğine bağla. Bağırma, abartma, "devrim" gibi reklam kelimeleri kullanma.
4) Son kelimeler "gogili nokta app".
Türkçe, konuşur gibi, sıcak ve akıcı. 280 ile 420 karakter arası; 450 karakteri asla geçme.
Al/sat, tavsiye, tahmin, hedef, kazanç ya da kâr vaadi yok; geleceğe dair yorum yok. "al", "sat", "satın" kelimelerini hiçbir anlamda kullanma ("satın aldı" yerine "ödedi" de).
Yüzdeleri "yüzde 37" diye yaz, % işareti yok. Emoji, hashtag, bağlantı yok.
Yalnızca seslendirme metnini döndür.`;

export function storyUser(st) {
  return `OLGULAR (kaynağı kontrol edildi):\n- ${st.facts.join('\n- ')}\nGOGİLİ GERÇEĞİ (bağ cümlesi için):\n- ${BRIDGE[st.bridge]}`;
}

/* Kabul: uzunluk, süzgeç, ürün iddiası, olgularda olmayan yıl yok, sonda adres */
export function acceptStory(t, st) {
  if (!t) return 'boş cevap';
  if (t.length < 200) return `çok kısa (${t.length})`;
  if (t.length > 540) return `çok uzun (${t.length} > 540)`;
  const g = guard(t); if (!g.ok) return 'süzgeç: ' + g.bad.join(', ');
  if (/(sınırsız|limitsiz)[^.!?]{0,30}(soru|yapay|asistan|\bai\b)|(soru|yapay zek|asistan)[^.!?]{0,30}(sınırsız|limitsiz)/i.test(t)) return 'AI sınırsız denmiş';
  if (/kazan|kâr|zengin|garanti|devrim|%|https?:|#/i.test(t)) return 'yasak ifade';
  const known = new Set(st.facts.join(' ').match(/\b(19|20)\d\d\b/g) ?? []);
  const yeni = (t.match(/\b(19|20)\d\d\b/g) ?? []).filter(y => !known.has(y));
  if (yeni.length) return 'olgularda olmayan yıl: ' + yeni.join(', ');
  if (!/gogili nokta app\.?$/i.test(t.trim())) return '"gogili nokta app" ile bitmiyor';
  return null;
}

export async function writeStory(st, key, models, fetchFn = fetch) {
  const r = await chat(key, models, STORY_SYS, storyUser(st), t => acceptStory(normScript(t), st), fetchFn, 0.8);
  return r.text ? { script: normScript(r.text), by: r.by, why: r.why } : { script: st.fallback(), by: 'kalıp', why: r.why };
}

export function storyCaption(st, script, { tags = true } = {}) {
  const body = script.replace(/gogili nokta app\.?/ig, 'gogili.app').replace(/yüzde\s+(\d+(?:,\d+)?)/ig, '%$1');
  return `${body}\n\n${DISCLAIMER}${tags ? `\n${st.tags} #gogili` : ''}`;
}

/* Hikâyenin bittiği an (köprü cümlesi başlar): metnin karakter oranıyla, köprüye en az minShots sn kalır */
export function storySplit(script, voiceSec, dur, { voiceAt = 0.5, end = 3.2, minShots = 4.5 } = {}) {
  const s = script.split(/(?<=[.!?])\s+/), bridgeAt = s.length >= 3 ? s.slice(0, -2).join(' ').length : Math.round(script.length * 0.6);
  const t = voiceAt + (voiceSec || dur * 0.8) * bridgeAt / script.length;
  return Math.max(3, Math.min(t, dur - end - minShots));
}

/* Hikâye girişi: adHtml'e intro olarak verilir (html + window.introFrame) */
export function storyIntro(st, until, { wordmarkSvg = '', images = [] } = {}) {
  const beats = st.beats(), kicker = st.id === 'bugun' ? 'BUGÜN PİYASADA' : 'KRİPTO TARİHİ';
  const bg = st.id === 'bugun' ? `<div id="sp">${spark(st.item.closes, 1000, 520, 'isp')}</div>` : `<div id="yr">${esc(st.year)}</div>`;
  const bgi = images.map((src, i) => `<img class="bgi" id="bg${i}" src="${esc(src)}" alt="">`).join('');
  const html = `<div id="intro">${bgi}${images.length ? '<div id="veil"></div>' : ''}${bg}<div id="kick">${esc(kicker)}</div>
${beats.map(([b, s], i) => `<div class="beat" id="bt${i}"><div class="b">${esc(b)}</div><div class="s">${esc(s)}</div></div>`).join('')}
<div id="dots">${beats.map(() => '<i></i>').join('')}</div><div id="wm">${wordmarkSvg}</div></div>`;
  const css = `#intro{position:absolute;inset:0;background:radial-gradient(circle at 50% 35%,#132235,#0B0F14 72%);overflow:hidden}
#intro .bgi{position:absolute;left:0;top:0;width:1080px;height:1920px;object-fit:cover;opacity:0;transform-origin:50% 40%}
#intro #veil{position:absolute;inset:0;background:linear-gradient(#0B0F14d9,#0B0F1466 30%,#0B0F1499 55%,#0B0F14 88%)}
#intro .beat .b,#intro .beat .s{text-shadow:0 6px 40px #000c}
#intro #yr{position:absolute;left:-40px;right:-40px;top:420px;text-align:center;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:520px;letter-spacing:-20px;color:#E6EDF3;opacity:.05}
#intro #sp{position:absolute;left:40px;top:560px;opacity:.35}
#intro #kick{position:absolute;left:50%;top:250px;transform:translateX(-50%);border:3px solid #22D3EE;color:#22D3EE;border-radius:999px;padding:12px 34px;font-family:Outfit,Inter,sans-serif;font-weight:700;font-size:38px;letter-spacing:6px;white-space:nowrap}
#intro .beat{position:absolute;left:70px;right:70px;top:640px;text-align:center;opacity:0}
#intro .beat .b{white-space:nowrap;font-family:Outfit,Inter,sans-serif;font-weight:800;font-size:150px;line-height:1.02;letter-spacing:-4px}
#intro .beat .s{margin-top:28px;font-size:52px;color:#8B98A9;font-weight:600}
#intro .beat:last-of-type .b{background:linear-gradient(90deg,#22D3EE,#19C37D);-webkit-background-clip:text;background-clip:text;color:transparent}
#intro #dots{position:absolute;left:0;right:0;top:1300px;display:flex;justify-content:center;gap:18px}
#intro #dots i{width:22px;height:22px;border-radius:50%;background:#26313f}
#intro #wm{position:absolute;left:0;right:0;top:110px;text-align:center;opacity:.8}#intro #wm svg{height:64px;width:auto}`;
  const js = `(() => { const N = ${beats.length}, U = ${until.toFixed(2)}, bs = [...document.querySelectorAll('#intro .beat')], ds = [...document.querySelectorAll('#intro #dots i')];
  const fit = b => { const e = b.querySelector('.b'); let f = 150; e.style.fontSize = f + 'px'; while (e.scrollWidth > 940 && f > 70) { f -= 6; e.style.fontSize = f + 'px'; } };
  const gs = [...document.querySelectorAll('#intro .bgi')];
  window.introFrame = t => { bs.forEach(fit); const span = (U - .3) / N;
    if (gs.length) { const k = Math.min(N - 1, Math.max(0, Math.floor((t - .3) / span))), gi = Math.min(gs.length - 1, Math.round(k * (gs.length - 1) / Math.max(1, N - 1)));
      gs.forEach((g, i) => { const a = i === 0 ? -1 : .3 + Math.round(i * (N - 1) / Math.max(1, gs.length - 1)) * span; g.style.opacity = i === gi ? ease(t, a, a + .5) : i < gi ? 1 : 0;
        g.style.transform = 'scale(' + (1.12 - .1 * Math.min(1, Math.max(0, (t - Math.max(0, a)) / (span * 2)))) + ')'; }); }
    bs.forEach((b, i) => { const a = .3 + i * span, e = ease(t, a, a + .35), o = i < N - 1 ? 1 - ease(t, a + span - .2, a + span) : 1;
      b.style.opacity = Math.min(e, o); b.style.transform = 'translateY(' + (1 - e) * 70 + 'px) scale(' + (.92 + .08 * e) + ')'; });
    ds.forEach((d, i) => d.style.background = t >= .3 + i * span ? '#19C37D' : '#26313f');
    const y = q$('#intro #yr'); if (y) y.style.transform = 'translateY(' + (-t * 14) + 'px)';
    const sp = q$('#intro #sp polyline'); if (sp) { if (!sp.dataset.n) { sp.dataset.n = sp.getTotalLength(); sp.style.strokeDasharray = sp.dataset.n; } sp.style.strokeDashoffset = sp.dataset.n * (1 - ease(t, .2, U * .8)); }
  }; })();`;
  return { html, css, js, until };
}
