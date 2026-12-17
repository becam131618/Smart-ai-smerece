const scope = self.registration.scope;
const prefix = "smart-commerce:" + scope + ":";
const key = prefix + version;
const assets = files.map((path) => new URL(path, scope).href);
const index = new URL("index.html", scope).href;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(key)
      .then((cache) =>
        cache.addAll(
          assets.map((url) => new Request(url, { cache: "reload" })),
        ),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== key) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  url.search = "";
  if (req.mode === "navigate" && (url.href === scope || url.href === index)) {
    event.respondWith(
      fetch(req)
        .then(async (res) =>
          res.ok ? res : (await caches.match(index, { cacheName: key })) || res,
        )
        .catch(() => caches.match(index, { cacheName: key })),
    );
  } else if (assets.includes(req.url)) {
    event.respondWith(
      caches
        .match(req.url, { cacheName: key })
        .then((hit) => hit || fetch(req)),
    );
  }
});
