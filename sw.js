/* sw.js — Service worker: aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu dengan cadangan offline.
 * API Google Apps Script TIDAK PERNAH di-cache. Naikkan VERSI setiap rilis. */
const VERSI = 'pk-2.0.0';
const ASET = [
  './', './index.html', './manifest.json', './css/style.css?v=2.0.0',
  './js/config.js?v=2.0.0', './js/ikon.js?v=2.0.0', './js/inti.js?v=2.0.0', './js/grafik.js?v=2.0.0',
  './js/publik.js?v=2.0.0', './js/admin.js?v=2.0.0', './js/ekspor.js?v=2.0.0',
  './css/fonts/inter-latin-400-normal.woff2', './css/fonts/inter-latin-500-normal.woff2', './css/fonts/inter-latin-600-normal.woff2',
  './css/fonts/inter-latin-700-normal.woff2', './css/fonts/playfair-display-latin-600-normal.woff2', './css/fonts/playfair-display-latin-700-normal.woff2',
  './img/icon-192.png', './img/icon-512.png', './img/favicon-32.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(ASET)));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;                                         // POST ke API selalu langsung ke jaringan
  if (url.origin !== self.location.origin) return;                          // Apps Script, Drive, Google: tidak disentuh
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const salin = r.clone(); caches.open(VERSI).then(c => c.put('./index.html', salin)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // Aset statis (termasuk pustaka vendor saat pertama dipakai): cache-dulu, segarkan di latar.
  e.respondWith(caches.open(VERSI).then(c => c.match(req).then(ada => {
    const jaringan = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => ada);
    return ada || jaringan;
  })));
});
