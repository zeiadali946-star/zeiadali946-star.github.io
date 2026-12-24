/* GAFFER service worker: caches every file up front, then serves from cache first.
   Change VERSION whenever any file changes. */
const VERSION = 'gaffer-1.0.0';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'js/util.js', 'js/data.js', 'js/world.js', 'js/engine.js', 'js/career.js', 'js/events.js', 'js/audio.js', 'js/store.js', 'js/match-ui.js', 'js/ui.js', 'js/app.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('gaffer-') && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? c.match('index.html') : null) || fetch(e.request))));
});
