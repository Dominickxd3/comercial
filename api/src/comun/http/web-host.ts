import { existsSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import fastifyStatic from '@fastify/static';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';

/** Ruta sin parámetros: Fastify solo entrega la URL completa. */
export const rutaDe = (url: string): string => url.split('?', 1)[0];

const esPagina = (ruta: string): boolean => ruta !== '/api' && !/^\/(api|assets)\//.test(ruta) && !extname(ruta);

/** Sirve la web compilada desde la misma API. */
export async function servirWeb(app: NestFastifyApplication, carpeta: string): Promise<void> {
  if (!existsSync(join(carpeta, 'index.html'))) throw new Error('Falta web/dist/index.html. Ejecute npm run build.');
  await app.register(fastifyStatic, {
    root: carpeta, index: false, dotfiles: 'deny', cacheControl: false,
    setHeaders: (reply, archivo) => {
      reply.header('Cache-Control', relative(carpeta, archivo).startsWith(`assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache');
    },
  });
  app.getHttpAdapter().getInstance().addHook('onRequest', async (request, reply) => {
    if ((request.method === 'GET' || request.method === 'HEAD') && esPagina(rutaDe(request.url))) return reply.sendFile('index.html');
  });
}
