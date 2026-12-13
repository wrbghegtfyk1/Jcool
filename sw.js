// JCool (iPad): keeps the app itself on the iPad so it opens with no internet.
// The brain's files are stored separately by WebLLM's own cache.
const CACHE = "jcool-app-v1";
const LIB = "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js";
const FILES = ["./", "./index.html", "./manifest.json", "./icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES).then(() => c.add(LIB).catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("jcool-app-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === "GET" && e.request.url === LIB) {   // the AI library never changes (fixed version): keep it
    e.respondWith(caches.match(LIB).then((r) => r || fetch(LIB).then((n) => { const c = n.clone(); caches.open(CACHE).then((x) => x.put(LIB, c)); return n; })));
    return;
  }
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;   // brain downloads go straight through
  // try the internet first (so updates arrive), fall back to the saved copy when offline
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("./index.html")))
  );
});
