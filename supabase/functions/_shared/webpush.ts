// Web Push (RFC 8291 aes128gcm şifreleme + RFC 8292 VAPID), yalnızca WebCrypto ile. Dış bağımlılık yok.
// Deno (Supabase Edge) ve Node 20+ üzerinde çalışır.

const te = new TextEncoder();
export const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64u = (s: string) => { const t = s.replace(/-/g, '+').replace(/_/g, '/'); const p = t + '='.repeat((4 - t.length % 4) % 4); return Uint8Array.from(atob(p), c => c.charCodeAt(0)); };
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };

export type Vapid = { publicKey: string; privateJwk: JsonWebKey; subject: string };
export type PushSub = { endpoint: string; p256dh: string; auth: string };

/** Yeni VAPID anahtar çifti (P-256). publicKey: ham 65 bayt, base64url. */
export async function makeVapid(subject: string): Promise<Vapid> {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  return { publicKey: b64u(pub), privateJwk: await crypto.subtle.exportKey('jwk', kp.privateKey), subject };
}

async function vapidHeader(endpoint: string, v: Vapid): Promise<string> {
  const aud = new URL(endpoint).origin, exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const enc = (o: unknown) => b64u(te.encode(JSON.stringify(o)));
  const unsigned = `${enc({ typ: 'JWT', alg: 'ES256' })}.${enc({ aud, exp, sub: v.subject })}`;
  const key = await crypto.subtle.importKey('jwk', v.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(unsigned)));   // ham r||s (64 bayt)
  return `vapid t=${unsigned}.${b64u(sig)}, k=${v.publicKey}`;
}

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, len: number) {
  const k = await crypto.subtle.importKey('raw', ikm as BufferSource, 'HKDF', false, ['deriveBits']);   // yeni TS sürümlerinde Uint8Array<ArrayBufferLike> uyarısı
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: salt as BufferSource, info: info as BufferSource }, k, len * 8));
}

/** Yükü abonenin anahtarlarıyla şifreler (tek kayıt, aes128gcm). */
export async function encrypt(payload: Uint8Array, sub: PushSub, salt = crypto.getRandomValues(new Uint8Array(16)), eph?: CryptoKeyPair) {
  const ua = unb64u(sub.p256dh), auth = unb64u(sub.auth);
  const kp = eph ?? await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, kp.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(te.encode('WebPush: info\0'), ua, as), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(payload, new Uint8Array([2]))));
  const rs = new Uint8Array(4); new DataView(rs.buffer).setUint32(0, 4096);
  return cat(salt, rs, new Uint8Array([as.length]), as, ct);
}

/** Bildirimi gönderir. Dönen status: 201 başarılı; 404/410 abonelik geçersiz (silinmeli). */
export async function sendPush(sub: PushSub, data: unknown, v: Vapid, ttl = 3600): Promise<number> {
  const body = await encrypt(te.encode(JSON.stringify(data)), sub);
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: { Authorization: await vapidHeader(sub.endpoint, v), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'high' },
    body,
  }).catch(() => null);
  if (!r) return 0;
  await r.body?.cancel().catch(() => {});
  return r.status;
}

export { vapidHeader as _vapidHeader };
