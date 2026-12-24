/* PharMap - service worker : coquille statique en secours hors-ligne. */
const V = "pharmap-v5";
const SHELL = [
  "/",
  "/offline",
  "/manifest.webmanifest",
  "/onboard-init.js",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/onboarding/illustration-1-garde.png",
  "/onboarding/illustration-2-carte.png",
  "/onboarding/illustration-3-urgences.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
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
  const copy = res.clone();
  eWait(caches.open(V).then((c) => c.put(r, copy)));
};

function eWait(p) {
  return p;
}

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;

  if (u.pathname.startsWith("/api/")) {
    e.respondWith(fetch(r));
    return;
  }

  if (r.mode === "navigate") {
    e.respondWith(
      fetch(r)
        .then((res) => {
          const copy = res.clone();
          e.waitUntil(caches.open(V).then((c) => c.put(r, copy)));
          return res;
        })
        .catch(async () => (await caches.match(r)) || (await caches.match("/offline")) || (await caches.match("/"))),
    );
    return;
  }

  if (u.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.match(r).then((m) =>
        m ||
        fetch(r).then((res) => {
          const copy = res.clone();
          e.waitUntil(caches.open(V).then((c) => c.put(r, copy)));
          return res;
        }),
      ),
    );
    return;
  }

  if (u.pathname.startsWith("/icons/") || u.pathname.startsWith("/onboarding/") || SHELL.includes(u.pathname)) {
    e.respondWith(
      caches.match(r).then(
        (m) =>
          m ||
          fetch(r).then((res) => {
            const copy = res.clone();
            e.waitUntil(caches.open(V).then((c) => c.put(r, copy)));
            return res;
          }),
      ),
    );
  }
});
