const files=["assets/be-vietnam-pro-latin-400-normal-PpnXBOrz.woff2","assets/be-vietnam-pro-latin-500-normal-B6LVzGNe.woff2","assets/be-vietnam-pro-latin-600-normal-BZDkUTrt.woff2","assets/be-vietnam-pro-latin-700-normal-DlW1Zbsh.woff2","assets/be-vietnam-pro-latin-ext-400-normal-CiZNW1ec.woff2","assets/be-vietnam-pro-latin-ext-500-normal-h0Fp6aX0.woff2","assets/be-vietnam-pro-latin-ext-600-normal-BNd8euf0.woff2","assets/be-vietnam-pro-latin-ext-700-normal-C8_gqRu2.woff2","assets/be-vietnam-pro-vietnamese-400-normal-CRcqvyg1.woff2","assets/be-vietnam-pro-vietnamese-500-normal-DREgrEoJ.woff2","assets/be-vietnam-pro-vietnamese-600-normal-nyU-ZL2p.woff2","assets/be-vietnam-pro-vietnamese-700-normal-Csr0PCuG.woff2","assets/index-CqvSJ9SL.css","assets/index-Df1is3Wh.js","assets/localPages-DQOe-8EZ.js","assets/publicEvidence-DwX8gE7K.js","assets/sample-products-CO-Tcbon.png","brand.svg","demo.json","icon-180.png","icon-192.png","icon-512.png","index.html","manifest.webmanifest","mau.csv"], version="16e108c4da801b3b";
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
