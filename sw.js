// Keeps the whole game on the device. Raise VERSION whenever any file changes.
const VERSION = 'pane-relief-2';
const FILES = ['./', 'index.html', 'game.js', 'levels.js', 'scenes.js', 'audio.js', 'render.js', 'app.js', 'motion.js', 'manifest.webmanifest', 'fonts/alegreya-sans-500.woff2', 'fonts/alegreya-sans-700.woff2', 'fonts/alegreya-sans-800.woff2', 'fonts/grenze-gotisch-700.woff2', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pane-relief-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
