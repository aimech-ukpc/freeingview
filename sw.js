/* TFA service worker
   - Sayfalar (HTML): önce ağ, ağ yoksa önbellek → güncellemeler hemen gelir, çevrimdışı da açılır.
   - Uygulama dosyaları (simgeler, manifest): önce önbellek.
   - Borsa API'leri ve diğer sitelere hiç dokunulmaz (canlı veri asla önbellekten gelmez). */
const CACHE = 'tfa-v7';
const SHELL = ['./app.html', './index.html', './config.js', './manifest.json', './icons/tfa-192.png', './icons/tfa-512.png', './icons/apple-touch-icon.png', './icons/favicon-64.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // başka siteler: dokunma
  const isPage = req.mode === 'navigate' || /\.(html|js)$/.test(url.pathname);   // sayfalar ve betikler (config.js dahil): önce ağ
  if (isPage){
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('./app.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })));
});
