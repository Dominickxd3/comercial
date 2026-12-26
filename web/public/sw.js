// Aplicación instalable. Guarda solo los archivos de la aplicación, para poder abrirla sin internet.
// Los datos (clientes, fotos, contactos) nunca pasan por aquí: los maneja la página y se borran al cerrar sesión.
const GUARDADO = 'gp-comercial-app-v2';
const PAGINA = '/sin-conexion.html';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(GUARDADO).then((cache) => cache.addAll([PAGINA, '/'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((nombres) => Promise.all(nombres.filter((nombre) => nombre.startsWith('gp-comercial-') && nombre !== GUARDADO).map((nombre) => caches.delete(nombre))))
    .then(() => self.clients.claim()));
});

// Sin mirar «Vary»: el mismo archivo se pide con y sin encabezado Origin, y sin internet no se reconocería
const buscar = (clave) => caches.match(clave, { ignoreVary: true });
const guardar = (clave, respuesta) => caches.open(GUARDADO).then((cache) => cache.put(clave, respuesta));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api')) return;

  if (request.mode === 'navigate') {
    // Con internet, siempre la última versión; sin internet, la última que se abrió
    event.respondWith(fetch(request).then((respuesta) => {
      if (respuesta.ok) event.waitUntil(guardar('/', respuesta.clone()));
      return respuesta;
    }).catch(async () => (await buscar('/')) ?? buscar(PAGINA)));
    return;
  }
  // Los archivos de /assets llevan su versión en el nombre: nunca cambian
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(buscar(request).then((guardada) => guardada ?? fetch(request).then((respuesta) => {
      if (respuesta.ok) event.waitUntil(guardar(request, respuesta.clone()));
      return respuesta;
    })));
    return;
  }
  // Íconos, logo y configuración del mapa: primero internet
  event.respondWith(fetch(request).then((respuesta) => {
    if (respuesta.ok) event.waitUntil(guardar(request, respuesta.clone()));
    return respuesta;
  }).catch(async () => (await buscar(request)) ?? Response.error()));
});
