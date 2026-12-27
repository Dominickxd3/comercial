import './comun/hilos';
import 'reflect-metadata';

import { resolve } from 'node:path';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module';
import { crearAdaptador, prepararPeticiones } from './comun/http/adaptador-http';
import { servirWeb } from './comun/http/web-host';
import configuracion from './configuracion/configuracion';

async function iniciar(): Promise<void> {
  // AppModule ya cargó el .env al importarse
  const config = configuracion();
  if (config.produccion && config.auth.secret.length < 32) throw new Error('Defina AUTH_SECRET (32 caracteres o más) antes de iniciar producción.');

  const app = await NestFactory.create<NestFastifyApplication>(AppModule, crearAdaptador(config.produccion));
  app.setGlobalPrefix('api');
  await prepararPeticiones(app);
  app.enableShutdownHooks();
  if (config.serveWeb) await servirWeb(app, resolve(__dirname, '../../web/dist'));
  if (config.swaggerEnabled) {
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app,
      new DocumentBuilder().setTitle('API de GP Comercial').setDescription('Portal de vendedores. Requiere la sesión del portal.').setVersion('1.0.0').build()));
  }
  await app.listen(config.port, config.host);
  Logger.log(`GP Comercial en http://${config.host}:${config.port}/api`, 'Inicio');
}

void iniciar().catch((error: unknown) => {
  Logger.error(error instanceof Error ? error.message : String(error), 'Inicio');
  // Terminar de verdad, para que el servicio de Windows la vuelva a iniciar
  process.exit(1);
});
