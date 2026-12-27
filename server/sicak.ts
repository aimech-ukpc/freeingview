// /sicak: son 24 saatte çok hareket eden Binance Vadeli paritelerin saatlik verisi (herkese açık piyasa ölçümü, yalnız okunur).
// Parite başına: kapanmış 1 saatlik mumlar, saat kapanışından 5 dk önceki açık pozisyon / uzun-kısa / büyük hesap / alıcı-satıcı oranı, fonlama.
// Saf kısım test edilir; istek işlevi dışarıdan verilir (main.ts: binanceGet). Bir parite saatte en çok bir kez çekilir.
export type Get = (path: string) => Promise<Response | null>;
export type Coin = { k: number[][]; p: (number | null)[][]; f: number[][] };
const H = 3600e3, M5 = 300e3;
export const SINIR = { oran: 1.2, aday: 40, ek: 30, saatlik: 90, mum: 96, kal: 8 * 24 * H, dakikaCoin: 12, dakikalik: 40 };

export const adaylar = (rows: { symbol: string; highPrice: string; lowPrice: string }[]) =>
  rows.filter(r => /^[A-Z0-9]{2,24}USDT$/.test(r.symbol) && +r.lowPrice > 0 && +r.highPrice / +r.lowPrice >= SINIR.oran)
    .sort((a, b) => +b.highPrice / +b.lowPrice - +a.highPrice / +a.lowPrice).slice(0, SINIR.aday).map(r => r.symbol);
export const ekListe = (q: string | null) => [...new Set((q ?? '').toUpperCase().split(',').filter(s => /^[A-Z0-9]{2,24}USDT$/.test(s)))].slice(0, SINIR.ek);
/* yalnız kapanmış mumlar: [açılış ms, o, h, l, c, hacim $, işlem sayısı, agresif alış $] */
export const mumlar = (rows: any[][], now: number) => rows.filter(k => +k[0] + H <= now).map(k => [+k[0], +k[1], +k[2], +k[3], +k[4], +k[7], +k[8], +k[10]]);
/* 5 dk serilerinden saatlik satır: T kapanışı için T−5 dk (yoksa en çok 2 saat geriye) değeri */
export function saatlik(seri: Map<number, number>[], now: number): (number | null)[][] {
  const ts = seri.flatMap(s => [...s.keys()]); if (!ts.length) return [];
  const out: (number | null)[][] = [];
  for (let T = Math.ceil((Math.min(...ts) + M5) / H) * H; T <= now; T += H) {
    const v = seri.map(s => { for (let t = T - M5; t > T - 2 * H; t -= M5) if (s.has(t)) return s.get(t)!; return null; });
    if (v.some(x => x !== null)) out.push([T, ...v]);
  }
  return out;
}
const SERI: [string, string][] = [['openInterestHist', 'sumOpenInterest'], ['globalLongShortAccountRatio', 'longShortRatio'], ['topLongShortPositionRatio', 'longShortRatio'], ['takerlongshortRatio', 'buySellRatio']];

export class Sicak {
  stat = { coin: 0, istek: 0, hata: 0, son: 0, dur: 0, err: '' };
  private kalan = new Map<string, number>();                                  // parite → en son aday olduğu an
  private bellek = new Map<string, { saat: number; d: Coin }>();
  private liste = { saat: -1, s: [] as string[] };
  private sayac = { saat: -1, n: 0 };
  private is: Promise<unknown> = Promise.resolve();
  constructor(private get: Get, private saat = () => Date.now()) {}
  private async json(path: string): Promise<any> {
    if (this.saat() < this.stat.dur) throw new Error('bekleme');
    this.stat.istek++; const r = await this.get(path); if (!r) throw new Error('Binance REST kapalı');
    if (r.ok) return r.json();
    await r.body?.cancel(); if (r.status === 429 || r.status === 418) this.stat.dur = this.saat() + 10 * 60e3;   // hız sınırı: 10 dk hiç istek yok
    throw new Error(path.split('?')[0] + ' ' + r.status);
  }
  private async coin(sym: string, now: number): Promise<Coin> {
    const k = mumlar(await this.json(`/fapi/v1/klines?symbol=${sym}&interval=1h&limit=${SINIR.mum + 1}`), now), seri: Map<number, number>[] = [];
    for (const [yol, alan] of SERI) seri.push(new Map((await this.json(`/futures/data/${yol}?symbol=${sym}&period=5m&limit=500`) as any[]).map(x => [+x.timestamp, +x[alan]])));
    const f = (await this.json(`/fapi/v1/fundingRate?symbol=${sym}&limit=50`) as any[]).map(x => [+x.fundingTime, +x.fundingRate]);
    return { k, p: saatlik(seri, now), f };
  }
  /* /dakika: istenen paritelerin son 60 dakikalık mumu (oluşan dahil) [açılış ms, o, h, l, c, hacim $]; parite başına 45 sn bellek, dakikada en çok 40 istek */
  private dk = new Map<string, { t: number; k: number[][] }>();
  private dkSayac = { dk: -1, n: 0 };
  dakika(syms: string[]): Promise<{ at: number; coin: Record<string, number[][]> }> { const p = this.dkIs.then(() => this.dakikaTopla(syms.slice(0, SINIR.dakikaCoin))); this.dkIs = p.catch(() => {}); return p; }
  private dkIs: Promise<unknown> = Promise.resolve();
  private async dakikaTopla(syms: string[]) {
    const now = this.saat(), m = Math.floor(now / 60e3), coin: Record<string, number[][]> = {}; if (this.dkSayac.dk !== m) this.dkSayac = { dk: m, n: 0 };
    for (const [s, b] of this.dk) if (now - b.t > 45e3) this.dk.delete(s);
    await Promise.all(syms.map(async s => {
      if (!this.dk.has(s)) { if (this.dkSayac.n >= SINIR.dakikalik) return; this.dkSayac.n++;
        try { this.dk.set(s, { t: now, k: (await this.json(`/fapi/v1/klines?symbol=${s}&interval=1m&limit=60`) as any[]).map(k => [+k[0], +k[1], +k[2], +k[3], +k[4], +k[7]]) }); }
        catch (e) { this.stat.hata++; this.stat.err = `${s}: ${String(e).slice(0, 120)}`; return; } }
      coin[s] = this.dk.get(s)!.k;
    }));
    return { at: now, coin };
  }
  /* istekler sıraya girer: aynı anda gelen çağrılar Binance'e iki kez gitmez */
  oku(ek: string[]): Promise<{ at: number; coin: Record<string, Coin> }> { const p = this.is.then(() => this.topla(ek)); this.is = p.catch(() => {}); return p; }
  private async topla(ek: string[]) {
    const now = this.saat(), saat = Math.floor(now / H);
    if (this.liste.saat !== saat) { this.liste = { saat, s: adaylar(await this.json('/fapi/v1/ticker/24hr')) }; for (const s of this.liste.s) this.kalan.set(s, now); }
    for (const [s, t] of this.kalan) if (now - t > SINIR.kal) { this.kalan.delete(s); this.bellek.delete(s); }
    if (this.sayac.saat !== saat) this.sayac = { saat, n: 0 };
    const hepsi = [...new Set(['BTCUSDT', ...ek, ...this.liste.s, ...[...this.kalan].sort((a, b) => b[1] - a[1]).map(x => x[0])])], bekle = hepsi.filter(s => this.bellek.get(s)?.saat !== saat).slice(0, Math.max(0, SINIR.saatlik - this.sayac.n));
    this.sayac.n += bekle.length; let i = 0;
    await Promise.all(Array.from({ length: 4 }, async () => { while (i < bekle.length) { const s = bekle[i++]; try { this.bellek.set(s, { saat, d: await this.coin(s, now) }); } catch (e) { this.stat.hata++; this.stat.err = `${s}: ${String(e).slice(0, 120)}`; } } }));
    const coin: Record<string, Coin> = {}; for (const s of hepsi) { const b = this.bellek.get(s); if (b?.saat === saat) coin[s] = b.d; }
    for (const [s, b] of this.bellek) if (b.saat < saat - 1) this.bellek.delete(s);
    this.stat.coin = Object.keys(coin).length; this.stat.son = now;
    return { at: now, coin };
  }
}
