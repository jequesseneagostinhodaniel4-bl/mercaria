const CACHE = 'mercearia-v3';
const FILES = ['./','./index.html','./style.css','./app.js','./manifest.json'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(()=>{}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.map(k => { if(k !== CACHE) return caches.delete(k); }))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if(e.request.mode === 'navigate'){
    e.respondWith(fetch(e.request).then(res => {
      let copia = res.clone();
      caches.open(CACHE).then(c => c.put('./index.html', copia));
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(fetch(e.request).then(res => {
    let copia = res.clone();
    caches.open(CACHE).then(c => c.put(e.request, copia));
    return res;
  }).catch(() => caches.match(e.request)));
});
