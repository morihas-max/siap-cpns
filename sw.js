// Service worker: aplikasi tetap bisa dibuka & dipakai latihan saat offline.
// Naikkan VERSION setiap kali file aplikasi diperbarui agar HP mengambil versi baru.
const VERSION = 'siapcpns-v10';
const CORE = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest',
  'js/main.js', 'js/config.js', 'js/backend.js', 'js/ui.js', 'js/state.js', 'js/analysis.js', 'js/quiz.js', 'js/views.js', 'js/admin.js', 'js/gen.js', 'js/gen_analitis.js', 'js/gen_induktif.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Jangan cache panggilan API Supabase
  const isStorageImg = url.pathname.includes('/storage/v1/object/public/');
  if ((url.hostname.endsWith('supabase.co') || url.hostname.endsWith('supabase.in')) && !isStorageImg) return;
  // Library CDN & file aplikasi: cache dulu, perbarui di latar belakang
  e.respondWith(
    caches.match(e.request).then(hit => {
      const net = fetch(e.request).then(res => {
        if (res.ok && (url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net' || isStorageImg)) {
          const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
