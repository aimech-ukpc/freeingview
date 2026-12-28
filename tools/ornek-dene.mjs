// Strateji örnekleri için ön deneme (yalnız feat/ornek-strateji dalında): GitHub sunucusundan veri kaynaklarına erişim ve
// derslerde yapay zekâya yazılacak cümlelerin app.html'deki gerçek talimatla ne ürettiği. Hiçbir şey göndermez.
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
const SYS = eval(html.match(/const AI_SYS = (`[\s\S]*?`);/)[1]);

const URLS = {
  binanceF: 'https://fapi.binance.com/fapi/v1/klines?symbol=BTCUSDT&interval=1m&limit=2',
  binanceS: 'https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1m&limit=2',
  binanceVision: 'https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1m&limit=2',
  bybit: 'https://api.bybit.com/v5/market/kline?category=linear&symbol=BTCUSDT&interval=1&limit=2',
  okx: 'https://www.okx.com/api/v5/market/candles?instId=BTC-USDT-SWAP&bar=1m&limit=2',
  hyperliquid: null,
  worker_kart: 'https://gogili-worker.fly.dev/kart',
  worker_dakika: 'https://gogili-worker.fly.dev/dakika?s=BTCUSDT',
};
for (const [k, u] of Object.entries(URLS)) {
  try {
    const r = u ? await fetch(u, { signal: AbortSignal.timeout(15000) })
      : await fetch('https://api.hyperliquid.xyz/info', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"type":"allMids"}', signal: AbortSignal.timeout(15000) });
    const t = await r.text();
    console.log(`VERI ${k}: ${r.status} ${t.slice(0, 160).replace(/\s+/g, ' ')}`);
  } catch (e) { console.log(`VERI ${k}: HATA ${e.message}`); }
}

const BASE = `Parite: BTCUSDT · Borsa: Binance Vadeli (binancef) · Zaman dilimi: 1m · Görünüm: single
Son fiyat: 49330 · Bu mum: A 49690 Y 49710 D 49132 · ATR(14): 62
Katmanlar: heat=açık, depth=açık, pressure=açık, xray=açık, position=kapalı, cone=kapalı, ghost=kapalı, htf=kapalı, rings=açık · ufuk: 10 mum
Son 12 mum (kapanış, alıcı payı %): 49760/51 49755/49 49742/48 49738/50 49731/47 49725/49 49718/46 49690/38 49330/31 49360/55 49350/52 49345/50
EMA20: 49690 · EMA50: 49720
Çizimler: yok · Göstergeler: yok
AI çizimleri (id "ad" [analiz]): yok
Son 150 mum: tepe 49.980, dip 49.132 · son tepeler 49.880, 49.910, 49.980 · son dipler 49.600, 49.640, 49.132`;
const QS = [
  'hacmi son 20 mum ortalamasının 3 katını geçen mumları işaretle',
  'hacmi ortalamanın 3 katını geçen mumları işaretle',
  'fiyat son 20 mumun zirvesini geçip CVD geçmezse işaretle',
  'en yoğun emir bölgelerini işaretle',
  'destek ve direnç seviyelerini çiz',
];
const MODEL = process.env.AI_MODEL_DENE || 'anthropic/claude-haiku-5.5';
for (const q of QS) {
  for (let k = 0; k < 2; k++) {
    try {
      const r = await fetch('https://openrouter.ai/api/v1/chat/completions', { method: 'POST',
        headers: { Authorization: 'Bearer ' + process.env.OPENROUTER_KEY, 'Content-Type': 'application/json', 'X-Title': 'Gogili ornek' },
        body: JSON.stringify({ model: MODEL, temperature: 0.2, max_tokens: 1500, response_format: { type: 'json_object' },
          messages: [{ role: 'system', content: SYS }, { role: 'user', content: `EKRAN ÖZETİ\n${BASE}\n\nKULLANICI: ${q}` }] }) });
      const j = await r.json();
      const t = String(j?.choices?.[0]?.message?.content || j?.error?.message || '').replace(/```(json)?/gi, '');
      console.log(`AI [${k + 1}] ${q}\n  → ${t.replace(/\s+/g, ' ').slice(0, 900)}`);
    } catch (e) { console.log(`AI [${k + 1}] ${q} → HATA ${e.message}`); }
  }
}
