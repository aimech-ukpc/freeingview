/* Gogili service worker
   - Sayfalar (HTML): önce ağ, ağ yoksa önbellek → güncellemeler hemen gelir, çevrimdışı da açılır.
   - Uygulama dosyaları (simgeler, manifest): önce önbellek.
   - Borsa API'leri ve diğer sitelere hiç dokunulmaz (canlı veri asla önbellekten gelmez). */
const CACHE = 'tfa-v55';
const SHELL = ['./app.html', './index.html', './config.js', './expr.js', './nav.js', './img/gogili-wordmark.svg', './manifest.json', './icons/gogili.svg', './icons/gogili-192.png', './icons/gogili-512.png', './icons/apple-touch-icon.png', './icons/favicon-64.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));   // tarayıcı önbelleğini atla
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // başka siteler: dokunma
  const isPage = req.mode === 'navigate' || /\.(html|js)$/.test(url.pathname);   // sayfalar ve betikler (config.js dahil): önce ağ
  if (isPage){
    /* cache:'no-cache': tarayıcının HTTP önbelleği (GitHub Pages 10 dk) atlanır, sunucuya sorulur → yeni sürüm hemen gelir */
    e.respondWith(fetch(req.mode === 'navigate' ? new Request(req.url, {cache: 'no-cache', credentials: 'same-origin'}) : new Request(req, {cache: 'no-cache'})).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('./app.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })));
});

/* Alarm bildirimi (Web Push). Sunucu {title, body, url, tag} gönderir. */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch(_){ d = {title: 'Gogili', body: e.data ? e.data.text() : ''}; }
  e.waitUntil(self.registration.showNotification(d.title || 'Gogili alarmı', {
    body: d.body || '', tag: d.tag || 'tfa', renotify: true, icon: 'icons/gogili-192.png', badge: 'icons/gogili-192.png', data: {url: d.url || './app.html'} }));
});
/* Bildirime dokununca: açık Gogili penceresi varsa ona geç ve ilgili pariteyi aç, yoksa yeni pencere */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './app.html', self.location.href).href;
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => {
    const c = cs.find(x => new URL(x.url).pathname.endsWith('/app.html'));
    if (c) return c.focus().then(w => (w || c).navigate ? (w || c).navigate(url) : null).catch(() => self.clients.openWindow(url));
    return self.clients.openWindow(url);
  }));
});
