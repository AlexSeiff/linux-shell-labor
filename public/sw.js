// Service Worker: macht Shell-Labor offline nutzbar.
// - Seitenaufrufe: erst Netz (neue Version), sonst die zuletzt gespeicherte Seite
// - /assets/* (Dateinamen mit Hash, ändern sich nie): erst Cache
// - übrige Dateien (Icons, Manifest): Cache, im Hintergrund aktualisieren
const CACHE = 'shell-labor-v1';
const scope = self.registration.scope;
const INDEX = new URL('./', scope).href;
const STATIC = ['./', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'].map((p) => new URL(p, scope).href);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(STATIC)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

// Die Seite meldet, welche Dateien sie geladen hat; alte Asset-Versionen fliegen raus.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'precache') return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Startliste plus alles, was index.html und die JS-Dateien importieren (z. B. kleine Laufzeit-Chunks).
      const keep = new Set(event.data.urls.filter((u) => u.startsWith(scope)));
      const queue = [...keep, INDEX];
      while (queue.length) {
        const url = queue.shift();
        let res = await cache.match(url, { ignoreVary: true });
        if (!res) {
          try {
            res = await fetch(url);
            if (!res.ok) continue;
            await cache.put(url, res.clone());
          } catch {
            continue;
          }
        }
        keep.add(url);
        if (!/\.(js|html)$/.test(new URL(url).pathname) && url !== INDEX) continue;
        const text = await res.text();
        for (const m of text.matchAll(/(?:src|href)="(\.?\/?assets\/[^"]+)"|from\s*"(\.\/[\w.-]+\.(?:js|css))"|import\("(\.\/[\w.-]+\.js)"\)/g)) {
          const ref = new URL(m[1] || m[2] || m[3], url).href;
          if (ref.startsWith(scope) && !keep.has(ref)) {
            keep.add(ref);
            queue.push(ref);
          }
        }
      }
      for (const req of await cache.keys()) {
        if (req.url.includes('/assets/') && !keep.has(req.url)) await cache.delete(req);
      }
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(INDEX, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(INDEX, { ignoreVary: true })) || Response.error()),
    );
    return;
  }

  if (req.url.includes('/assets/')) {
    event.respondWith(
      caches.match(req, { ignoreVary: true }).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreVary: true }).then((hit) => {
      const fresh = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => hit || Response.error());
      return hit || fresh;
    }),
  );
});
