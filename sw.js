const CACHE = 'somtum-app-v6';
const SHELL = ['./', './index.html', './config.js', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon.png'];
const PUSH_MSG_URL = 'https://script.google.com/macros/s/AKfycbwlqav7YAXTuWmgFTzfOsHaXF5oaeDwlwgDq2eLNAa6z0C367YsdxgyOw_W8vdOHQ1m/exec?pushmsg=1';
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
/* v1.7 notifikasi HP: pengingat closing 21.45 WITA */
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let m = { title: 'Closing! Sebelum pulang 🙏', body: '1) Input orderan untuk besok  2) Opname stok  3) Catat barang keluar. Tap untuk buka Somtum App.' };
    try {
      if (e.data) m = e.data.json();
      else { const r = await Promise.race([fetch(PUSH_MSG_URL), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 6000))]); const j = await r.json(); if (j && j.title) m = j; }
    } catch (x) {}
    return self.registration.showNotification(m.title, { body: m.body, icon: 'icons/icon-192.png', badge: 'icons/favicon.png', tag: 'somtum-closing', renotify: true, requireInteraction: true, vibrate: [200, 100, 200], data: { url: './index.html?go=closing' } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './index.html';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { for (const c of cs) { if ('focus' in c) return c.focus(); } return clients.openWindow(url); }));
});
