// The build supplies a scoped list of public resources and a revision.
const prefix = "mekahoosh-offline:" + self.registration.scope + ":";
const version = prefix + revision;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(resources))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== version) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope))
    return;
  event.respondWith(
    (async () => {
      try {
        return await fetch(req);
      } catch {
        const cache = await caches.open(version);
        // The build pre-caches same-origin static assets with generic GET requests.
        // Module scripts and fonts can carry different request headers, so ignore
        // Vary mismatches. Pagefind also appends query strings to index requests;
        // ignoreSearch lets those requests reuse the pre-cached static index files.
        const saved = await cache.match(req, {
          ignoreSearch: true,
          ignoreVary: true,
        });
        if (saved) return saved;
        if (req.mode === "navigate") {
          const missing = await cache.match(
            new URL("404.html", self.registration.scope).href,
          );
          if (missing)
            return new Response(await missing.text(), {
              status: 404,
              headers: { "Content-Type": "text/html; charset=utf-8" },
            });
        }
        return Response.error();
      }
    })(),
  );
});
