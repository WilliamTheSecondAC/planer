/* Legt den ganzen Planer auf dem Gerät ab. Neue Versionen laden im Hintergrund und gelten ab dem nächsten Öffnen. */
const VERSION = 'planer-1568690192', DATEIEN = ["./", "app.js", "apple-touch-icon.png", "daten.js", "flaechen.js", "haus.js", "icon-192.png", "icon-512.png", "icon-maske.png", "manifest.webmanifest", "mehr.js", "modelle.js", "pdf.js", "planer.js", "raum.bin", "schrift.woff2", "stein.js", "three-0.170.lib.js", "zimmer.js"];
addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN.map(d => new Request(d, {cache: 'reload'})))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('planer-') && k !== VERSION).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => await c.match(e.request.mode === 'navigate' ? './' : e.request, {ignoreSearch: true}) || fetch(e.request)));
});
