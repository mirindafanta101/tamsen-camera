// ใช้ของใหม่จากเน็ตก่อนเสมอ ถ้าไม่มีเน็ตจึงใช้ของที่เก็บไว้
const CACHE = 'tamsen-4';
const FILES = ['./', 'index.html', 'style.css?v=16', 'common.js?v=16', 'engine.js?v=16', 'looks.js?v=16', 'editor.js?v=16', 'lens.js?v=16', 'app.js?v=16', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('tamsen-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith('http')) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => await caches.match(e.request) || Response.error()));
});
