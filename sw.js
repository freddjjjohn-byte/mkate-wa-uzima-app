const VERSION = 'mkate-v1.0.41';
const CORE = [
  './', './index.html', './manifest.json', './icon-192.png', './icon-512.png',
  './icon-512-maskable.png', './apple-touch-icon.png', './assets/nia-ya-kristo-somo1.mp3'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req=event.request; if(req.method!=='GET') return;
  const url=new URL(req.url), sameOrigin=url.origin===self.location.origin;
  const isFont=url.origin==='https://fonts.googleapis.com'||url.origin==='https://fonts.gstatic.com';
  if(!sameOrigin&&!isFont) return;
  if(req.mode==='navigate'){
    event.respondWith(fetch(req).then(res=>{const copy=res.clone();caches.open(VERSION).then(c=>c.put('./index.html',copy));return res;}).catch(()=>caches.match('./index.html')));return;
  }
  event.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(res=>{if(res&&(res.status===200||res.type==='opaque')){const copy=res.clone();caches.open(VERSION).then(c=>c.put(req,copy));}return res;})));
});


// Pokea Aya/Ujumbe wa Siku bila kuathiri mfumo wa cache uliopo.
self.addEventListener('push', event => {
  event.waitUntil((async () => {
    let payload = {};
    try {
      if (event.data) {
        const raw = event.data.text();
        try { payload = JSON.parse(raw); }
        catch (_) { payload = { body: raw }; }
      }
    } catch (_) { payload = {}; }

    const daily = payload.daily_message;
    const nested = daily && typeof daily === 'object' ? daily : {};
    const title = String(payload.title || nested.title || 'MKATE WA UZIMA');
    const body = String(payload.body || payload.message || payload.text ||
      (typeof daily === 'string' ? daily : '') || nested.body || nested.message ||
      'Ujumbe mpya wa kiroho kutoka MKATE WA UZIMA.');
    const target = payload.url || nested.url || './';
    await self.registration.showNotification(title, {
      body,
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: 'mkate-wa-uzima-daily',
      renotify: false,
      data: { url: target }
    });
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const raw = event.notification.data && event.notification.data.url;
    let target = new URL('./', self.location.href);
    if (raw) {
      try {
        const candidate = new URL(raw, self.location.href);
        if (candidate.origin === self.location.origin) target = candidate;
      } catch (_) {}
    }
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin) {
        await client.navigate(target.href);
        return client.focus();
      }
    }
    return self.clients.openWindow(target.href);
  })());
});
