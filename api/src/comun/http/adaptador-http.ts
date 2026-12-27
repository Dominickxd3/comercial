import compress from '@fastify/compress';
import multipart from '@fastify/multipart';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';

import { rutaDe } from './web-host';

/** De dónde puede cargar cosas la web: la propia página, el mapa libre y Google (buscar direcciones e ingreso). */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval' blob: https://maps.googleapis.com https://maps.gstatic.com https://accounts.google.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://*.googleapis.com https://*.gstatic.com https://*.ggpht.com https://*.googleusercontent.com https://*.google.com",
  "connect-src 'self' data: blob: https://*.googleapis.com https://*.gstatic.com https://*.google.com https://tiles.openfreemap.org",
  'frame-src https://accounts.google.com https://www.google.com',
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const LECTURA = new Set(['GET', 'HEAD', 'OPTIONS']);

export function crearAdaptador(produccion: boolean): FastifyAdapter {
  const adapter = new FastifyAdapter({ routerOptions: { ignoreTrailingSlash: true }, bodyLimit: 256 * 1024 });
  adapter.getInstance().addHook('onRequest', async (request, reply) => {
    reply.header('X-Content-Type-Options', 'nosniff').header('X-Frame-Options', 'DENY')
      .header('Referrer-Policy', 'strict-origin-when-cross-origin')
      .header('Permissions-Policy', 'geolocation=(self), camera=(self), microphone=(), payment=()');
    if (produccion) {
      reply.header('Content-Security-Policy', CSP).header('Strict-Transport-Security', 'max-age=31536000');
    }
    if (rutaDe(request.url).startsWith('/api')) reply.header('Cache-Control', 'no-store');
    // El navegador dice desde qué página sale cada orden: otra web no puede guardar nada en nombre de la persona
    const origen = request.headers['sec-fetch-site'];
    if (!LECTURA.has(request.method) && origen !== undefined && origen !== 'same-origin') {
      return reply.code(403).send({ statusCode: 403, message: 'La petición no salió del portal.' });
    }
  });
  return adapter;
}

export async function prepararPeticiones(app: NestFastifyApplication): Promise<void> {
  await app.register(multipart, { limits: { files: 1, fileSize: 8 * 1024 * 1024, fields: 5, fieldSize: 2_000 } });
  await app.register(compress, {
    global: true, threshold: 1_024, encodings: ['gzip', 'identity'],
    customTypes: /^(application\/(json|javascript)|text\/|image\/svg)/,
  });
}
