/** Registriert den Service Worker (nur im Produktions-Build) und meldet ihm die geladenen Dateien. */
export function registerOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./sw.js');
      const ready = await navigator.serviceWorker.ready;
      const base = location.href.split('#')[0]!;
      const urls = [
        base,
        ...performance
          .getEntriesByType('resource')
          .map((e) => e.name)
          .filter((u) => u.startsWith(location.origin)),
      ];
      ready.active?.postMessage({ type: 'precache', urls });
    } catch {
      // Ohne Service Worker läuft die App normal weiter, nur nicht offline.
    }
  });
}
