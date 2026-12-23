// keeps the start page itself on the phone, so the app opens without waiting for the network; a newer one is
// fetched behind it and used at the next opening. Everything else (prices, the sheet) goes straight through.
const SHELL = "trapp-shell-1", FILES = ["./", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("trapp-shell-") && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const q = e.request, scope = new URL(self.registration.scope), u = new URL(q.url);
  if (q.method !== "GET" || u.origin !== scope.origin || !u.pathname.startsWith(scope.pathname)) return;
  const name = u.pathname.slice(scope.pathname.length), key = name === "" || name === "index.html" ? "./" : name;
  if (!FILES.includes(key)) return;
  e.respondWith(caches.open(SHELL).then(async c => {
    const had = await c.match(new Request(new URL(key, scope)));
    const net = fetch(new Request(new URL(key, scope), { cache: "no-cache" })).then(r => { if (r.ok) c.put(new URL(key, scope).href, r.clone()); return r; });
    if (had) { e.waitUntil(net.catch(() => {})); return had; }
    return net;
  }));
});
