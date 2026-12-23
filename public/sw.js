/* PharMap — service worker : coquille, pages et données en secours hors-ligne. */
const V = "pharmap-v4";
const SHELL = [
  "/",
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/onboarding/illustration-1-garde.png",
  "/onboarding/illustration-2-carte.png",
  "/onboarding/illustration-3-urgences.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const put = (r, res) => {
  if (!res || res.status !== 200) return;
  const c = res.clone();
  caches.open(V).then((x) => x.put(r, c));
};

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (u.pathname.startsWith("/api/itineraire")) return;
  if (r.mode === "navigate") {
    e.respondWith(
      fetch(r)
        .then((res) => {
          put(r, res);
          return res;
        })
        .catch(() => caches.match(r).then((m) => m || caches.match("/").then((a) => a || caches.match("/offline")))),
    );
    return;
  }
  if (u.pathname.startsWith("/_next/static/")) {
    e.respondWith(fetch(r).then((res) => { put(r, res); return res; }).catch(() => caches.match(r)));
    return;
  }
  if (u.pathname.startsWith("/icons/") || u.pathname.startsWith("/onboarding/")) {
    e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => { put(r, res); return res; })));
    return;
  }
  if (u.pathname.startsWith("/api/")) {
    e.respondWith(fetch(r).then((res) => { if (res.ok) put(r, res); return res; }).catch(() => caches.match(r)));
  }
});
