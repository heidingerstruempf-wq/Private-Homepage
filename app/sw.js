const CACHE = "mentalstark-v2";
const FILES = ["./", "index.html", "config.js", "fragebogen.js", "demo-inhalte.js", "icon.svg", "manifest.webmanifest", "../fonts/fonts.css"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
// Push-Nachrichten (werden später vom Server geschickt)
self.addEventListener("push", e => {
  const d = e.data ? e.data.json() : { title: "Neue Woche freigeschaltet!", body: "Dein nächstes Video wartet auf dich." };
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, icon: "icon.svg", badge: "icon.svg" }));
});
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(clients.openWindow("./")); });
