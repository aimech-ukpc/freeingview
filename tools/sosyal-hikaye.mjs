// Gogili hikâye videoları: düz reklam yerine önce ilgi çekici bir hikâye ya da günün piyasa olayı, sonra doğal bir bağla Gogili.
// Hikâye bankası: kripto tarihinden kaynağı kontrol edilmiş olaylar (aşağıdaki facts). AI yalnızca bu olguları anlatır, tarih ve rakam uyduramaz.
// "bugun": sunucunun gerçek ölçümünden günün en çok oynayan coini (hikâye uydurulmaz, rakamlar ölçümden).
// Görüntü: hikâye bölümünde büyük yazılı "anlar" (tarih, rakam), sonra uygulamanın gerçek ekranından köprü kareleri (tools/sosyal-tanitim.mjs adHtml).
import { DISCLAIMER, base, guard, chat, esc, spark } from './sosyal-lib.mjs';
import { normScript } from './sosyal-tanitim.mjs';
import { SERI, OZEL, KOZ_TAIL, KOZ_END } from './sosyal-seri.mjs';
import { AI_FREE, AI_GIFT } from './sosyal-lib.mjs';
export { SERI };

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
  koz: `Gogili'de grafik, çizim ve fiyat alarmı ücretsiz ve sınırsızdır; çizerken ya da alarm kurarken "limitine ulaştın, planını yükselt" uyarısı çıkmaz, kart istenmez. Grafiğe Türkçe sorarsın, yapay zekâ grafiği okuyup üstüne çizer; yapay zekâ için ${AI_GIFT} (yapay zekâ sınırsız DEĞİL, hediye ayında günde 50 soru).`,
  ai: 'Gogili grafiğin yanında Türkçe konuşan bir yapay zekâ asistanıdır: soruyu Türkçe sorarsın, grafiği okuyup Türkçe cevaplar ve grafiğe çizer. Yeni üyelere ilk ay Pro hediyedir, kart istenmez; Pro\'da günde 200 soru (sınırsız DEĞİL).',
  sinirsiz: 'Gogili\'de grafik, çizim ve fiyat alarmları ücretsiz ve sınırsızdır; fiyat seviyene gelince telefona bildirim gelir (bildirim için ücretsiz giriş gerekir). Reklam yok, kart yok.',
  nabiz: 'Gogili bekleyen emir duvarlarını, likidasyonları ve alıcı-satıcı baskısını borsanın ham verisinden hesaplayıp grafiğin üstünde gösterir. Bu katmanlar ücretsizdir.',
  kasa: 'Gogili para tutmaz: hesabına para yatırılmaz, kart istemez; sadece grafiği ölçer ve gösterir. Grafik ve çizim ücretsizdir.',
};

/* Hikâye bankası. md: yıldönümü (TR takvimi, "AA-GG"); o gün sıradan önce gelir.
   Kaynaklar (Aralık 2026'da kontrol edildi): docs/sosyal-icerik.md → Hikâye kaynakları. */
export const STORIES = [
  { id: 'pizza', link: 'Bitcoin\'in bu uzun yolunu Gogili\'de grafikte açıp üstüne istediğin kadar çizebilirsin; çizim sınırsız ve ücretsiz.', md: '05-22', year: '2010', bridge: 'koz', shots: 'sinirsiz', tags: '#bitcoin #kriptotarihi #pizzaday',
    facts: ['22 Mayıs 2010\'da Laszlo Hanyecz adlı bir yazılımcı iki pizza için 10 bin bitcoin ödedi.', 'O gün bu 10 bin bitcoin yaklaşık 41 dolar ediyordu.', 'Bitcoin ile yapılan bilinen ilk gerçek dünya alışverişlerinden biri sayılır; 22 Mayıs her yıl Bitcoin Pizza Günü olarak anılır.'],
    beats: d => [['22 Mayıs 2010', 'bir yazılımcı'], ['10.000 BTC', 'iki pizza için'], ['≈ 41 $', 'o günkü değeri'], [usdShow(10000 * d.btc), 'bugünkü değeri']],
    extra: d => `Bugün aynı 10 bin bitcoin yaklaşık ${usdSay(10000 * d.btc)} ediyor (Bitcoin bugün ${px(d.btc)} dolar, ölçümden).`,
    fallback: d => `İki pizza için ne kadar öderdin? 22 Mayıs 2010'da Laszlo Hanyecz iki pizza için 10 bin bitcoin ödedi. O gün bu yaklaşık 41 dolar ediyordu. Bugün aynı 10 bin bitcoin yaklaşık ${usdSay(10000 * d.btc)}. ${KOZ_TAIL}` },
  { id: 'genesis', link: 'O ilk bloktan bu yana yazılan hikâye grafikte duruyor; Gogili\'de açıp üstüne istediğin kadar çiz, çizim sınırsız ve ücretsiz.', md: '01-03', year: '2009', bridge: 'koz', shots: 'ai', tags: '#bitcoin #kriptotarihi #satoshi',
    facts: ['3 Ocak 2009\'da Bitcoin\'in ilk bloğu (genesis blok, blok 0) oluşturuldu.', 'İlk bloğun içine The Times gazetesinin o günkü manşeti yazıldı: Maliye bakanı bankalar için ikinci kurtarma paketinin eşiğinde.', 'Bu not bugün hâlâ zincirin en başında duruyor.'],
    beats: () => [['3 Ocak 2009', 'ilk blok'], ['Blok 0', 'genesis'], ['The Times', 'manşet zincirde'], ['Bankalara 2. kurtarma', 'o günün haberi']],
    fallback: () => 'Bitcoin\'in ilk bloğunda bir gazete manşeti var, biliyor muydun? Bitcoin bir gazete manşetiyle doğdu. 3 Ocak 2009\'da ilk blok oluşturuldu ve içine The Times\'ın o günkü manşeti yazıldı: bankalar için ikinci kurtarma paketi kapıda. Bu not hâlâ zincirin en başında duruyor. ' + KOZ_TAIL },
  { id: 'hodl', link: 'Panik anında insanı sakin tutan, önceden çizdiği seviyelerdir; Gogili\'de istediğin kadar seviye çiz, çizim sınırsız ve ücretsiz.', md: '12-18', year: '2013', bridge: 'koz', shots: 'sinirsiz', tags: '#bitcoin #hodl #kriptotarihi',
    facts: ['18 Aralık 2013\'te Bitcoin fiyatı sert düşerken bir forum kullanıcısı "I am holding" (tutuyorum) yerine yanlışlıkla "I AM HODLING" yazdı.', 'Kendisi viski içerken yazdığını söylüyordu.', 'Bu yazım hatası kriptonun en bilinen sloganı oldu: HODL, yani düşüşte panik yapmadan tutmak.'],
    beats: () => [['18 Aralık 2013', 'fiyat sert düşüyor'], ['I AM HODLING', 'bir yazım hatası'], ['HODL', 'kriptonun sloganı']],
    fallback: () => 'Kriptonun en ünlü kelimesi bir yazım hatası. 18 Aralık 2013\'te fiyat sert düşerken bir forum kullanıcısı, tutuyorum demek isterken I am hodling yazdı. Hata sabrın sloganı oldu: HODL. ' + KOZ_TAIL },
  { id: 'mtgox', link: 'Gogili ise para tutmaz: hesabına para yatırılmaz, kart istemez, sadece grafiği ölçer ve gösterir. Grafik ve çizim sınırsız ve ücretsiz.', md: '02-28', year: '2014', bridge: 'koz', shots: 'sinirsiz', tags: '#bitcoin #mtgox #kriptotarihi',
    facts: ['Şubat 2014\'te dünyanın en büyük bitcoin borsalarından Mt. Gox çekimleri durdurdu ve iflas başvurusu yaptı.', 'Borsa yaklaşık 850 bin bitcoinin kaybolduğunu açıkladı.', 'Kullanıcılar paralarını geri almak için yıllarca bekledi.'],
    beats: () => [['Şubat 2014', 'Mt. Gox'], ['Çekimler durdu', 'iflas başvurusu'], ['850.000 BTC', 'kayıp']],
    fallback: () => 'Bir borsa, 850 bin bitcoinin kaybolduğunu açıkladı. Şubat 2014\'te dünyanın en büyük bitcoin borsalarından Mt. Gox çekimleri durdurdu ve iflas başvurusu yaptı. Kullanıcılar yıllarca bekledi. ' + KOZ_TAIL },
  { id: 'karapersembe', link: 'Gogili o zincirleme kapanışları, yani likidasyonları borsanın ham verisinden hesaplayıp grafiğin üstünde gösterir; grafik ve çizim sınırsız ve ücretsiz.', md: '03-12', year: '2020', bridge: 'koz', shots: 'nabiz', tags: '#bitcoin #likidasyon #kriptotarihi',
    facts: ['12 Mart 2020\'de, Kara Perşembe olarak anılan günde Bitcoin 24 saatte yaklaşık yüzde 37 değer kaybetti.', 'Sert düşüş kaldıraçlı pozisyonları zorla kapattırdı (likidasyon) ve bu kapanışlar düşüşü büyüttü.'],
    beats: () => [['12 Mart 2020', 'Kara Perşembe'], ['−%37', '24 saatte'], ['Likidasyon zinciri', 'düşüş düşüşü büyüttü']],
    fallback: () => 'Bitcoin bir günde üçte birinden fazlasını kaybetti. 12 Mart 2020\'de, adı Kara Perşembe olarak kalan günde fiyat 24 saatte yaklaşık yüzde 37 düştü. Kaldıraçlı pozisyonlar zorla kapandı ve bu kapanışlar düşüşü büyüttü. ' + KOZ_TAIL },
  { id: 'luna', link: 'Sabit sanılan fiyat bile kayabiliyor; Gogili\'de seviyeni çiz, fiyat oraya gelince telefonuna bildirim gelsin. Çizim ve alarm sınırsız ve ücretsiz.', md: '05-09', year: '2022', bridge: 'koz', shots: 'sinirsiz', tags: '#kripto #luna #kriptotarihi',
    facts: ['Mayıs 2022\'de 1 dolarda sabit kalması gereken UST adlı stabil coin dolara bağını kaybetti.', 'Kardeş coin LUNA birkaç gün içinde yüzde 99\'dan fazla değer kaybetti.', 'Yaklaşık 40 milyar dolarlık piyasa değeri silindi.'],
    beats: () => [['Mayıs 2022', 'UST ve LUNA'], ['1 $ → ?', 'sabit sanılan fiyat'], ['−%99', 'birkaç günde'], ['≈ 40 milyar $', 'silinen değer']],
    fallback: () => 'Bir dolarda sabit kalması gereken coin birkaç günde çöktü. Mayıs 2022\'de UST dolara bağını kaybetti, kardeşi LUNA birkaç gün içinde yüzde 99\'dan fazla değer kaybetti. Yaklaşık 40 milyar dolar silindi. ' + KOZ_TAIL },
  { id: 'ftx', link: 'Gogili\'de çekim sırası beklemezsin, çünkü Gogili para tutmaz: hesabına para yatırılmaz, sadece grafiği gösterir. Grafik ve çizim sınırsız ve ücretsiz.', md: '11-11', year: '2022', bridge: 'koz', shots: 'nabiz', tags: '#kripto #ftx #kriptotarihi',
    facts: ['Kasım 2022\'de FTX borsasında kullanıcılar 72 saat içinde yaklaşık 6 milyar dolarlık çekim yaptı.', 'Borsa çekimleri durdurdu ve 11 Kasım 2022\'de iflas başvurusu yaptı.'],
    beats: () => [['Kasım 2022', 'FTX'], ['72 saat', 'çekim dalgası'], ['≈ 6 milyar $', 'çekim'], ['11 Kasım', 'iflas başvurusu']],
    fallback: () => 'Üç günde 6 milyar dolar. Kasım 2022\'de FTX kullanıcıları 72 saat içinde yaklaşık 6 milyar dolarlık çekim yaptı. Borsa çekimleri durdurdu ve 11 Kasım\'da iflas başvurusu yaptı. ' + KOZ_TAIL },
  { id: 'etf', link: 'Artık büyük fonlar da aynı grafiğe bakıyor; Gogili\'de o grafiği açıp üstüne istediğin kadar çiz, çizim sınırsız ve ücretsiz.', md: '01-10', year: '2024', bridge: 'koz', shots: 'ai', tags: '#bitcoin #etf #kriptotarihi',
    facts: ['10 Ocak 2024\'te ABD\'de piyasa düzenleyicisi SEC, 11 spot Bitcoin ETF\'sine onay verdi.', 'Bu fonlar ertesi gün borsada işlem görmeye başladı.'],
    beats: () => [['10 Ocak 2024', 'ABD, SEC'], ['11 spot ETF', 'onaylandı'], ['Ertesi gün', 'borsada işlem']],
    fallback: () => 'ABD bir gün Bitcoin\'e borsanın kapısını açtı. 10 Ocak 2024\'te ABD\'de SEC, on bir spot Bitcoin ETF\'sine onay verdi ve fonlar ertesi gün işlem görmeye başladı. ' + KOZ_TAIL },
  { id: 'halving', link: 'Yarılanma dönemlerini grafikte görmek için Gogili\'de grafiği aç, tarihleri istediğin kadar çizgiyle işaretle; çizim sınırsız ve ücretsiz.', md: '04-20', year: '2024', bridge: 'koz', shots: 'ai', tags: '#bitcoin #halving #kriptotarihi',
    facts: ['Bitcoin\'de madencilere verilen blok ödülü yaklaşık her 4 yılda bir yarıya iner (halving, yarılanma).', '20 Nisan 2024\'teki dördüncü yarılanmada ödül 6,25 bitcoinden 3,125 bitcoine düştü.'],
    beats: () => [['Her ~4 yıl', 'ödül yarıya iner'], ['20 Nisan 2024', '4. yarılanma'], ['6,25 → 3,125', 'BTC blok ödülü']],
    fallback: () => 'Bitcoin\'de her dört yılda bir maaşlar yarıya iner. Madencilere verilen blok ödülü 20 Nisan 2024\'te 6,25 bitcoinden 3,125 bitcoine düştü. Bu dördüncü yarılanmaydı. ' + KOZ_TAIL },
  { id: 'yuzbin', link: 'Yuvarlak rakamlar grafikte çizgi olur; Gogili\'de 100 bin seviyesini çiz, fiyat oraya gelince alarm çalsın. Çizim ve alarm sınırsız ve ücretsiz.', md: '12-05', year: '2024', bridge: 'koz', shots: 'sinirsiz', tags: '#bitcoin #kriptotarihi #grafik',
    facts: ['5 Aralık 2024\'te Bitcoin ilk kez 100 bin doların üstüne çıktı.', 'Yuvarlak rakamlar piyasada eşik olarak konuşulur.'],
    beats: d => [['5 Aralık 2024', 'ilk kez'], ['100.000 $', 'eşik geçildi'], [`${px(d.btc)} $`, 'bugün']],
    extra: d => `Bitcoin bugün ${px(d.btc)} dolar (ölçümden).`,
    fallback: () => 'Bitcoin\'in yıllarca beklediği rakam: 100 bin dolar. 5 Aralık 2024\'te Bitcoin ilk kez 100 bin doların üstüne çıktı. ' + KOZ_TAIL },
  { id: 'makale', link: 'O dokuz sayfadan doğan fiyatın bütün yolu grafikte duruyor; Gogili\'de açıp üstüne istediğin kadar çiz, çizim sınırsız ve ücretsiz.', md: '10-31', year: '2008', bridge: 'koz', shots: 'ai', tags: '#bitcoin #satoshi #kriptotarihi',
    facts: ['31 Ekim 2008\'de Satoshi Nakamoto takma adlı biri, bir kriptografi e-posta listesine Bitcoin\'in tanıtım makalesini (whitepaper) gönderdi.', 'Makalenin adı "Bitcoin: A Peer-to-Peer Electronic Cash System" idi, yani eşten eşe elektronik nakit sistemi.', 'Makale 9 sayfaydı.', 'Satoshi Nakamoto\'nun gerçekte kim olduğu bugün hâlâ bilinmiyor.'],
    beats: () => [['31 Ekim 2008', 'bir e-posta'], ['9 sayfa', 'tek bir makale'], ['Eşten eşe nakit', 'aracı olmadan para'], ['Satoshi kim?', 'hâlâ bilinmiyor']],
    fallback: () => 'Bitcoin\'i başlatan dokuz sayfayı hiç okudun mu? Bitcoin dokuz sayfalık bir e-postayla başladı. 31 Ekim 2008\'de Satoshi Nakamoto takma adlı biri, bir kriptografi e-posta listesine dokuz sayfalık bir makale gönderdi. Adı eşten eşe elektronik nakit sistemiydi. Satoshi\'nin kim olduğu hâlâ bilinmiyor. ' + KOZ_TAIL },
  { id: 'doge', link: 'Şaka diye başlayan bir coinin bile bütün yolu grafikte yazılı; Gogili\'de açıp üstüne istediğin kadar çiz, çizim sınırsız ve ücretsiz.', md: '12-06', year: '2013', bridge: 'koz', shots: 'sinirsiz', tags: '#dogecoin #kriptotarihi #kripto',
    facts: ['Dogecoin, 6 Aralık 2013\'te yazılımcılar Billy Markus ve Jackson Palmer tarafından şaka olarak çıkarıldı.', 'Kripto paraların etrafındaki çılgınlıkla dalga geçmek için yapılmıştı.', 'Adını ve logosunu o yıllarda internette çok yayılan Shiba Inu köpeği meme\'inden aldı.', 'Bugün en bilinen kripto paralardan biri.'],
    beats: () => [['6 Aralık 2013', 'iki yazılımcı'], ['Bir şaka', 'kripto çılgınlığına'], ['Shiba Inu', 'logo bir meme'], ['Dogecoin', 'şaka tuttu']],
    fallback: () => 'Şaka diye yapılan bir coini sen de tanıyorsun. Bugün herkesin bildiği bir isim. 6 Aralık 2013\'te Billy Markus ve Jackson Palmer, kripto çılgınlığıyla dalga geçmek için Dogecoin\'i çıkardı. Logosu meşhur bir Shiba Inu meme\'iydi. Şaka tuttu. ' + KOZ_TAIL },
  { id: 'ethereum', link: 'Ether\'in o günden bu yana bütün yolu grafikte duruyor; Gogili\'de açıp üstüne istediğin kadar çiz, çizim sınırsız ve ücretsiz.', md: '07-30', year: '2015', bridge: 'koz', shots: 'ai', tags: '#ethereum #kriptotarihi #kripto',
    facts: ['Vitalik Buterin, 2013\'ün sonunda Ethereum\'u anlatan makaleyi yazdığında 19 yaşındaydı.', 'Ethereum, üzerinde akıllı sözleşme denen programların çalışabildiği bir blokzinciridir.', 'Ethereum\'un ana ağı 30 Temmuz 2015\'te Frontier adıyla açıldı.', 'Ağın kendi parası Ether\'dir (ETH).'],
    beats: () => [['19 yaşında', 'Vitalik Buterin'], ['Akıllı sözleşme', 'zincirde çalışan program'], ['30 Temmuz 2015', 'Frontier, ana ağ'], ['ETH', 'ağın kendi parası']],
    fallback: () => '19 yaşında bir genç, programların çalıştığı bir zincir hayal etti. 2013\'ün sonunda Vitalik Buterin, üzerinde akıllı sözleşmelerin çalıştığı bir ağı anlatan makalesini yazdı. 30 Temmuz 2015\'te Ethereum\'un ana ağı Frontier adıyla açıldı. ' + KOZ_TAIL },
];

/* Haftalık düzen (Türkiye günü). Tarih yıldönümü her günün önüne geçer. haber ve balina için güvenilir kaynak/veri gelince eklenir. */
// 21 Aralık (Utku): çarşamba ve cumartesi "Bugün piyasa" yerine yapay zekâ odaklı "Grafikle konuş" serisi. Bugün piyasa artık yalnız elle seçilir.
// 23 Aralık (Utku: "Seri yapalım", "Salı ve Pazar"): Pazar ipucu ve Salı tuzak yerine "A mı B mi?" çizgi karakter serisi (tools/sosyal-ab.mjs). ipucu ve tuzak artık yalnız elle seçilir.
export const WEEK = ['ab', 'ders', 'ab', 'konus', 'tarih', 'ders', 'konus'];   // Paz, Pzt, Sal, Çar, Per, Cum, Cmt
/* Seri sırası: 27 Aralık Pazar kafe ile başlar. otobus "kesişime alarm kur" dediği için özellik gelene kadar sırada yok (elle: ab-otobus). */
export const AB_SIRA = ['kafe', 'gece', 'ofis', 'dugun'];
export function abFor(iso) {
  const d = trDay(iso), days = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(2026, 11, 27)) / 86400e3);
  const i = Math.floor(days / 7) * 2 + (d.getUTCDay() === 2 ? 1 : 0), b = AB_SIRA[((i % AB_SIRA.length) + AB_SIRA.length) % AB_SIRA.length];
  return { id: 'ab-' + b, kind: 'ab', bolum: b };
}
export const ALL = [...STORIES, ...SERI, ...OZEL];
/* Ders sırası (21 Aralık): Utku'nun henüz paylaşmadığı yeni dersler önce gelir; trend kullanıldı, 21 Aralık'ta Fibonacci paylaşıldı. */
const KONUS_SIRA = ['kcizgi', 'kema', 'khacim', 'kalarm'];
const DERS_SIRA = ['kirilim', 'duvar', 'likidasyon', 'mum', 'destek', 'trend', 'fibo', 'hacim', 'fitil'];

const trDay = iso => new Date(new Date(iso).getTime() + 3 * 3600e3);
/* Günün içeriği: HIKAYE ile elle seçilir (id, "bugun" ya da tür adı); yıldönümü varsa o; yoksa günün türünden sıradaki */
export function storyFor(iso, forced) {
  if (forced === 'bugun') return { id: 'bugun' };
  if (/^ab-[a-z]+$/.test(forced ?? '')) return { id: forced, kind: 'ab', bolum: forced.slice(3) };
  const f = ALL.find(s => s.id === forced); if (f) return f;
  const d = trDay(iso), md = `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  if (!forced) { const yd = STORIES.find(s => s.md === md); if (yd) return yd; }
  const dow = d.getUTCDay(), kind = WEEK.includes(forced) ? forced : WEEK[dow];
  if (kind === 'bugun') return { id: 'bugun' };
  if (kind === 'ab') return abFor(iso);
  // tarih sırasında yıldönümüne 10 günden yakın olan hikâye gelmez: o hikâye kendi gününde gelir, iki kez gelmesin (17-18 Aralık'ta HODL iki kez geldi)
  const near = s => { const [mm, dd] = s.md.split('-').map(Number), y = d.getUTCFullYear();
    return [y - 1, y, y + 1].some(yy => Math.abs(Date.UTC(yy, mm - 1, dd) - Date.UTC(y, d.getUTCMonth(), d.getUTCDate())) < 10 * 86400e3); };
  const bank = kind === 'tarih' ? STORIES.filter(s => !near(s)) : [...SERI, ...OZEL].filter(s => s.kind === kind);
  if (kind === 'ders') bank.sort((x, y) => DERS_SIRA.indexOf(x.id) - DERS_SIRA.indexOf(y.id));
  if (kind === 'konus') bank.sort((x, y) => KONUS_SIRA.indexOf(x.id) - KONUS_SIRA.indexOf(y.id));
  // aynı tür haftada iki kez gelse de art arda aynı içerik gelmez: hafta × haftadaki sayı + o günün sırası
  const day = Math.floor(d.getTime() / 86400e3), week = Math.floor((day + 4) / 7), per = WEEK.filter(k => k === kind).length || 1;
  const occ = WEEK.slice(0, dow).filter(k => k === kind).length;
  return bank[(week * per + occ) % bank.length];
}

/* Günün en çok oynayan coini: gerçek ölçümden olgular ve anlar */
export function today(items) {
  const m = [...items].sort((a, b) => Math.abs(b.ch24) - Math.abs(a.ch24))[0];
  const yon = m.ch24 >= 0 ? 'yükseldi' : 'düştü', name = spoken(m.sym);
  return { id: 'bugun', item: m, link: `${name}'in bu hareketini Gogili'de açıp kendi seviyelerini çizebilirsin; çizim sınırsız ve ücretsiz, limitine ulaştın uyarısı çıkmaz.`, bridge: 'koz', shots: 'ai', tags: `#${name.toLocaleLowerCase('tr-TR')} #kripto #piyasa`,
    facts: [`Son 24 saatte takip ettiğimiz coinler içinde en çok ${name} oynadı: yüzde ${say(m.ch24)} ${yon}.`,
      `Gün içinde en yüksek ${px(m.hi)} dolar, en düşük ${px(m.lo)} dolar görüldü.`,
      ...(m.buy3 != null ? [`Son 3 saatte işlemlerin yüzde ${m.buy3}'i alıcı tarafındaydı.`] : []), `4 saatlik eğilim: ${m.trend4h}.`],
    beats: () => [[name, 'günün en çok oynayanı'], [(m.ch24 >= 0 ? '+' : '−') + '%' + say(m.ch24), '24 saatte'], [`${px(m.lo)} – ${px(m.hi)} $`, 'gün içi aralık'],
      ...(m.buy3 != null ? [[`%${m.buy3} alıcı`, 'son 3 saat']] : [])],
    fallback: () => `Dün piyasada en çok ${name} oynadı. Son 24 saatte yüzde ${say(m.ch24)} ${yon}; gün içinde ${px(m.hi)} ile ${px(m.lo)} dolar arasında gidip geldi.${m.buy3 != null ? ` Son 3 saatte işlemlerin yüzde ${m.buy3}'i alıcı tarafındaydı.` : ''} ${name}'in bu hareketini Gogili'de açıp kendi seviyelerini çizebilirsin; çizim sınırsız ve ücretsiz, limitine ulaştın uyarısı çıkmaz. ${KOZ_END}` };
}

/* Hikâyeyi çalıştırılabilir hale getirir: d = { btc } (bugünkü Bitcoin fiyatı) */
export function resolveStory(st, items) {
  if (st.id === 'bugun') return today(items);
  const btc = items.find(m => base(m.sym) === 'BTC')?.px ?? items[0]?.px ?? 0, d = { btc };
  const fb = () => { const f = st.fallback(d); return st.link && f.endsWith(KOZ_TAIL) ? `${f.slice(0, -KOZ_TAIL.length)}${st.link} ${KOZ_END}` : f; };
  return { ...st, facts: [...st.facts, ...(st.extra ? [st.extra(d)] : [])], beats: () => st.beats(d), fallback: fb, d, bridge: 'koz' };
}

export const STORY_SYS = `Sen Gogili adlı grafik uygulaması için kısa dikey video (Reels, TikTok) seslendirmesi yazarsın. Her şeyden önce dikkat çekici olmalı: izleyen ilk iki saniyede kaydırmayı bırakmalı. Reklam gibi değil, merak uyandıran bir hikâye ya da ders anlatırsın.
Yapı:
1) İlk cümle kanca: en çok 6 kelime, ilk kelimeden vurmalı. Şaşırtıcı bir rakam, ters köşe bir iddia, izleyenin yaptığı bir hatayı yakalayan cümle ya da "sen" diye soran kısa bir soru. Merak boşluğu bırak: cevabı hemen verme, izleyen sonunu duymak için kalsın. Ders gibi açma: kancada "nedir", "denir", "demektir", "anlatacağım", "bugün" yok. Uygulamanın adı burada geçmez. Kanca, verilen olgulardan çıkmalı. Verilen KANCA örneğini kullanabilir ya da daha çarpıcısını yazabilirsin. Kanca izleyene "sen" diye hitap etsin: grafikte yaşadığı bir derdi yakalasın ya da ona soru sorsun; üçüncü kişiyle anlatılan bir hikâyeyle açma.
2) Konuyu 2 ya da 3 kısa cümlede anlat. YALNIZCA verilen olguları kullan; tarih, rakam, isim ekleme ya da değiştirme. Olguların hepsini kullanmak zorunda değilsin.
3) Gogili bağı (tek cümle, en çok 25 kelime): geçiş konudan doğmalı. GEÇİŞ FİKRİ'ndeki gibi, az önce anlattığın şeyi (seviye, çizgi, düşüş, likidasyon, borsa...) Gogili'de neyin gösterdiğine bağla; "kendi grafiğinde sen de çiz" gibi konudan kopuk genel bir cümle kurma. Ana koz çizimin sınırsız ve ücretsiz olması; mutlaka söyle. İstersen yapay zekânın grafiğe çizmesini de ekle. Rakibe isim verme: hiçbir uygulama, site ya da marka adı kullanma; karşıtlığı "çizerken limitine ulaştın uyarısı çıkmaz", "kart istenmez" gibi Gogili'nin kendi gerçekleriyle kur. Yapay zekâ için asla "sınırsız" deme.
4) Son kelimeler "gogili nokta app".
Türkçe, konuşur gibi, enerjik ama abartısız. "Devrim" gibi reklam kelimeleri yok. 220 ile 330 karakter arası (video 20-25 saniye); 400 karakteri asla geçme.
Al/sat, tavsiye, tahmin, hedef, kazanç ya da kâr vaadi yok; geleceğe dair yorum yok. "al", "sat", "satın" kelimelerini hiçbir anlamda kullanma ("satın aldı" yerine "ödedi" de). "long", "short", "stop" deme.
Yüzdeleri "yüzde 37" diye yaz, % işareti yok. Emoji, hashtag, bağlantı yok.
Yalnızca seslendirme metnini döndür.`;

const TUR = { ders: 'GRAFİK DERSİ: kuru ders gibi değil, bir sır verir gibi anlat; genel bilgi ver, kimseye ne yapacağını söyleme.', tuzak: 'TRADER TUZAĞI: yaygın bir hatayı anlat, suçlama, korkutma; ders çıkar.', ipucu: 'GOGİLİ İPUCU: kanca ve ilk cümleler konuyu anlatır, Gogili adı yalnız bağda geçer.' };

export function storyUser(st) {
  const hook = st.fallback().split(/(?<=[.!?])\s+/)[0];
  return `${TUR[st.kind] ? `TÜR: ${TUR[st.kind]}\n` : ''}KANCA ÖRNEĞİ: ${hook}\nOLGULAR (kaynağı kontrol edildi):\n- ${st.facts.join('\n- ')}\nGEÇİŞ FİKRİ (bağ cümlesi bundan çıkmalı, kelimesi kelimesine olmak zorunda değil):\n- ${st.link ?? KOZ_TAIL}\nGOGİLİ GERÇEĞİ (bağ cümlesi için):\n- ${BRIDGE[st.bridge] ?? BRIDGE.koz}`;
}

/* Kabul: uzunluk, süzgeç, ürün iddiası, olgularda olmayan yıl yok, sonda adres */
export function acceptStory(t, st) {
  if (!t) return 'boş cevap';
  if (t.length < 200) return `çok kısa (${t.length})`;
  if (t.length > 560) return `çok uzun (${t.length} > 560)`;
  const hook = t.split(/(?<=[.!?])\s+/)[0];
  if (hook.length > 70) return `kanca uzun (${hook.length} > 70)`;
  if (/gogili/i.test(hook)) return 'kancada uygulama adı var';
  if (/\b(nedir|denir|demektir|anlatacağım|anlatalım)\b/i.test(hook)) return 'kanca ders gibi açılıyor';
  if (/trading\s?view|meta\s?trader|investing\.?com|binance|tradingview/i.test(t)) return 'rakip adı geçiyor';
  if (!/sınırsız/i.test(t) || !/ücretsiz/i.test(t) || !/çiz/i.test(t.slice(t.search(/gogili/i)))) return 'ana koz yok (çizim sınırsız ve ücretsiz)';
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
  if (st.fixed) return { script: st.fallback(), by: 'kalıp', why: [] };   // sahneleri metne göre kurulmuş özel içerik: AI yeniden yazmaz
  const r = await chat(key, models, STORY_SYS, storyUser(st), t => { const n = normScript(t); return n && n.length > 400 ? `çok uzun (${n.length} > 400, video 25 sn)` : acceptStory(n, st); }, fetchFn, 0.8);
  return r.text ? { script: normScript(r.text), by: r.by, why: r.why } : { script: st.fallback(), by: 'kalıp', why: r.why };
}

export function storyCaption(st, script, { tags = true } = {}) {
  const body = script.replace(/gogili nokta app\.?/ig, 'gogili.app').replace(/yüzde\s+(\d+(?:,\d+)?)/ig, '%$1');
  return `${body}\n\n${DISCLAIMER}${tags ? `\n${st.tags} #gogili` : ''}`;
}

/* Instagram ve TikTok açıklamaları: Utku kopyalayıp yapıştırır. Kural tabanlı (yapay zekâ yok), metin seslendirmeden çıkar.
   İlk satır kanca (akışta görünen tek satır), aranan kelimeler metnin içinde, 3-5 konuya uygun etiket, "link profilde".
   Rakip adı yok; yapay zekâ için ürünün bugünkü ifadesi (AI_FREE). */
const SEO = { pizza: 'Bitcoin Pizza Günü hikâyesi', genesis: 'Bitcoin ilk blok, genesis blok', hodl: 'HODL ne demek', mtgox: 'Mt. Gox borsası ne oldu',
  karapersembe: 'Kara Perşembe, bitcoin çöküşü', luna: 'LUNA ve UST çöküşü', ftx: 'FTX nasıl battı', etf: 'spot Bitcoin ETF nedir', halving: 'Bitcoin halving, yarılanma nedir',
  yuzbin: 'Bitcoin 100 bin dolar', destek: 'destek ve direnç nasıl çizilir', trend: 'trend çizgisi nasıl çizilir', likidasyon: 'likidasyon nedir',
  mum: 'mum grafik nasıl okunur', fomo: 'FOMO nedir', kaldirac: 'kaldıraç nedir, likidasyon nasıl olur', plan: 'işlemden çıkış planı',
  ekran: 'fiyat alarmı nasıl kurulur', kcizgi: 'yapay zekâ ile destek direnç çizimi', kema: 'yapay zekâ ile indikatör yazma, EMA kesişimi', khacim: 'yapay zekâ ile hacim patlaması bulma', kalarm: 'yapay zekâ ile fiyat alarmı kurma', hacim: 'işlem hacmi nasıl okunur', fitil: 'mum fitili ne anlatır', fibo: 'Fibonacci düzeltmesi nasıl çizilir', kirilim: 'direnç kırılımı ve sahte kırılım', ciz: 'ücretsiz grafik çizim', sor: 'yapay zekâ ile grafik analizi', alarm: 'ücretsiz fiyat alarmı' };
const ASK = { konus: 'Grafiğe ilk ne yazardın? Yorumlara yaz.', tarih: 'Bunu biliyor muydun? Yorumlara yaz.', ders: 'Sıradaki derste ne anlatalım? Yorumlara yaz.', tuzak: 'Sen de bu tuzağa düştün mü? Yorumlara yaz.',
  ipucu: 'Grafiğe ilk ne sorardın? Yorumlara yaz.', bugun: 'Sence bugün ne oldu? Yorumlara yaz.' };
const tagsOf = (st, extra) => [...new Set([...(st.tags ?? '').split(/\s+/).filter(Boolean), ...extra])].slice(0, 5).join(' ');
export function platformCaptions(st, script) {
  const kind = st.kind ?? (st.id === 'bugun' ? 'bugun' : 'tarih'), clean = x => x.replace(/yüzde\s+(\d+(?:,\d+)?)/ig, '%$1').trim();
  const s = script.replace(/\s*gogili nokta app\.?\s*$/i, '').split(/(?<=[.!?])\s+/).map(clean).filter(Boolean);
  if (s.length > 2 && s[0].length < 25) s.splice(0, 2, `${s[0]} ${s[1]}`);              // "%2." tek başına kanca olmaz
  const bi = s.findIndex((x, i) => i > 0 && /gogili/i.test(x)), hook = s[0], body = s.slice(1, bi > 0 ? bi : Math.max(1, s.length - 1));
  const seo = st.id === 'bugun' ? `${st.item ? spoken(st.item.sym) : 'kripto'} bugün ne yaptı, günün kripto hareketi` : SEO[st.id] ?? st.title ?? 'kripto grafik';
  const koz = `${st.link ?? `Gogili'de grafik çizimi sınırsız ve ücretsiz; çizerken "limitine ulaştın" uyarısı çıkmaz.`} Grafiğe Türkçe sor, yapay zekâ üstüne çizsin. Yeni üyelere ilk ay Pro hediye: yapay zekâya günde 50 soru, kart istenmez.`;
  const ig = [hook, '', body.join(' '), '', koz, '', `Konu: ${seo}.`, 'Sonra bakmak için kaydet, her gün yeni bir video için takip et.', 'Link profilde: gogili.app', '', DISCLAIMER, '',
    tagsOf(st, ['#kripto', '#teknikanaliz', '#gogili'])].join('\n');
  const tt = [`${hook} ${seo[0].toLocaleUpperCase('tr-TR') + seo.slice(1)}.`, body[0] ?? '', `Gogili'de çizim sınırsız ve ücretsiz, grafiğe Türkçe sor yapay zekâ çizsin. Yeni üyelere ilk ay Pro hediye. Link profilde.`, ASK[kind], DISCLAIMER, '',
    tagsOf(st, ['#kripto', '#bitcoin', '#gogili'])].filter(x => x !== undefined).join('\n').replace(/\n{3,}/g, '\n\n');
  return { ig, tt };
}

/* Hikâyenin bittiği an (köprü cümlesi başlar): metnin karakter oranıyla, köprüye en az minShots sn kalır */
export function storySplit(script, voiceSec, dur, { voiceAt = 0.5, end = 3.2, minShots = 4.5 } = {}) {
  // köprü, Gogili'nin ilk geçtiği cümledir (sondaki "gogili nokta app" sayılmaz); yoksa son iki cümle
  const s = script.split(/(?<=[.!?])\s+/), gi = s.findIndex((x, i) => i > 0 && /gogili/i.test(x) && !/^gogili nokta app\.?$/i.test(x.trim()));
  const bridgeAt = gi > 0 ? s.slice(0, gi).join(' ').length : s.length >= 3 ? s.slice(0, -2).join(' ').length : Math.round(script.length * 0.6);
  const t = voiceAt + (voiceSec || dur * 0.8) * bridgeAt / script.length;
  return Math.max(3, Math.min(t, dur - end - minShots));
}

/* Hikâye girişi: adHtml'e intro olarak verilir (html + window.introFrame) */
export function storyIntro(st, until, { wordmarkSvg = '' } = {}) {
  const beats = st.beats(), kicker = st.id === 'bugun' ? 'BUGÜN PİYASADA' : 'KRİPTO TARİHİ';
  const bg = st.id === 'bugun' ? `<div id="sp">${spark(st.item.closes, 1000, 520, 'isp')}</div>` : `<div id="yr">${esc(st.year)}</div>`;
  const html = `<div id="intro">${bg}<div id="kick">${esc(kicker)}</div>
${beats.map(([b, s], i) => `<div class="beat" id="bt${i}"><div class="b">${esc(b)}</div><div class="s">${esc(s)}</div></div>`).join('')}
<div id="dots">${beats.map(() => '<i></i>').join('')}</div><div id="wm">${wordmarkSvg}</div></div>`;
  const css = `#intro{position:absolute;inset:0;background:radial-gradient(circle at 50% 35%,#132235,#0B0F14 72%);overflow:hidden}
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
  window.introFrame = t => { bs.forEach(fit); const span = (U - .3) / N;
    bs.forEach((b, i) => { const a = .3 + i * span, e = ease(t, a, a + .35), o = i < N - 1 ? 1 - ease(t, a + span - .2, a + span) : 1;
      b.style.opacity = Math.min(e, o); b.style.transform = 'translateY(' + (1 - e) * 70 + 'px) scale(' + (.92 + .08 * e) + ')'; });
    ds.forEach((d, i) => d.style.background = t >= .3 + i * span ? '#19C37D' : '#26313f');
    const y = q$('#intro #yr'); if (y) y.style.transform = 'translateY(' + (-t * 14) + 'px)';
    const sp = q$('#intro #sp polyline'); if (sp) { if (!sp.dataset.n) { sp.dataset.n = sp.getTotalLength(); sp.style.strokeDasharray = sp.dataset.n; } sp.style.strokeDashoffset = sp.dataset.n * (1 - ease(t, .2, U * .8)); }
  }; })();`;
  return { html, css, js, until };
}
