/** El mismo nombre que usa public/sw.js. */
const GUARDADO = 'gp-comercial-app-v2';

/**
 * Registra la aplicación instalable. En la primera visita los archivos se descargan antes de que el service worker empiece a
 * trabajar: se guardan aquí, para que ya se pueda abrir sin internet desde ese momento.
 */
export function instalarAplicacion(): void {
  navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(async () => {
    const cache = await caches.open(GUARDADO);
    const guardar = async (direccion: string) => {
      const { origin, pathname } = new URL(direccion);
      if (origin !== location.origin || pathname.startsWith('/api') || pathname === '/sw.js' || await cache.match(direccion, { ignoreVary: true })) return;
      await cache.add(direccion).catch(() => undefined);
    };
    new PerformanceObserver((lista) => lista.getEntries().forEach(({ name }) => void guardar(name))).observe({ type: 'resource', buffered: true });
  }).catch(() => undefined);
}
