// Keeps a copy of the app so it opens offline. Savings are in localStorage, not here.
// Change the version when the icons or manifest change; index.html refreshes by itself.
const CACHE = 'savings365-v1';
const FILES = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('savings365-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    // Newest page when online; saved copy when offline or after 3 seconds.
    const fresh = fetch(e.request).then(async r => {
      if (r.ok && !r.redirected) await (await caches.open(CACHE)).put('./', r.clone());
      return r;
    });
    e.waitUntil(fresh.catch(() => {}));
    const saved = () => caches.match('./');
    const slow = new Promise(done => setTimeout(done, 3000)).then(saved);
    e.respondWith(Promise.race([fresh, slow]).then(r => r || fresh).catch(async () => (await saved()) || Response.error()));
  } else {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
  }
});
