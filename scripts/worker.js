// The build supplies version and assets. Only cache this app's static files.
const prefix = "rezepti-" + self.registration.scope + "-";
const name = prefix + version;
const scope = self.registration.scope;
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      await cache.addAll([
        ...assets,
        "DecompressionStream" in self
          ? "./data/index.bin"
          : "./data/index.json",
      ]);
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  const relative = request.url.slice(scope.length).split("?")[0];
  const path = "./" + (relative || "index.html");
  if (
    !assets.includes(path) &&
    !/^\.\/data\/(\d+\.json|index\.(bin|json))$/.test(path)
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(name);
      const cached = await cache.match(path);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(path, response.clone()).catch(() => {});
      return response;
    })(),
  );
});
