/* 2ème cerveau : fonctionne hors connexion.
   2.55.2 : ouverture rapide. appdata.js (3,5 Mo, change rarement) vient de la copie locale tout de suite, mis à jour en arrière-plan.
   Le reste : réseau d'abord, mais si le réseau met plus de 2,5 s, on ouvre la copie locale (la nouvelle version arrive à la réouverture suivante). */
const CACHE = "cerveau-v3";
const SHELL = ["./", "./index.html", "./appdata.js", "./manifest.webmanifest", "./config.js", "./data/news.json",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const key = u.origin + u.pathname;
  const net = fetch(e.request).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(key, cp)); }
    return r;
  });
  if (u.pathname.endsWith("/appdata.js")) {
    e.respondWith(caches.match(key).then(c => { if (c) { e.waitUntil(net.catch(() => {})); return c; } return net; }));
    return;
  }
  const slow = new Promise(res => setTimeout(res, 2500)).then(() => caches.match(key));
  e.respondWith(
    Promise.race([net.catch(() => null), slow]).then(r => r || net.catch(() => null))
      .then(r => r || caches.match(key).then(c => c || caches.match("./index.html")))
  );
  e.waitUntil(net.catch(() => {}));
});
