/* 오프라인용. 인터넷이 되면 항상 새 파일을 받고, 안 되면 저장해 둔 파일을 쓴다. */
const NAME = 'cube-v1';
const FILES = ['./', 'index.html', 'style.css', 'engine.js', 'data.js', 'cube3d.js', 'pyra.js', 'skewb.js', 'mega.js', 'pyra3d.js', 'app.js', 'manifest.json', 'fonts/jua.woff2', 'icons/180.png', 'icons/192.png', 'icons/512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cube-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(NAME)).put(e.request, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  // 인터넷이 느리면 3초만 기다리고 저장해 둔 것을 보여 준다
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved).then(r => r || fresh);
  e.respondWith(Promise.race([fresh, slow]).catch(async () => (await saved()) || Response.error()));
});
