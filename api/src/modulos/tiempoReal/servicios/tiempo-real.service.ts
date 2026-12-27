import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { WebSocket, WebSocketServer } from 'ws';

import type { Persona } from '../../../comun/tipos/persona';
import { puede } from '../../acceso/utilidades/permisos';
import { IngresoService } from '../../acceso/servicios/ingreso.service';
import { type Marcas, NovedadesRepositorio, type Presente } from '../tipos/novedad';
import { leToca, redactar } from '../utilidades/redactar';

const RUTA = '/api/tiempo-real';
const LATIDO_MS = 20_000;
const PRESENTES_MS = 1_000;
const MAX_POR_PERSONA = 6;
/** Código con que la web sabe que su sesión terminó y no debe reconectar. */
const SESION_TERMINADA = 4001;

interface Conexion { socket: WebSocket; yo: Persona; vivo: boolean }

/**
 * Avisa a las pantallas abiertas. Lo que se envía sale de Historial y Auditoria: si no quedó registrado, no se avisa.
 * Además de avisar tras cada guardado, revisa cada 20 s, por si lo escribió otra instancia de la API.
 */
@Injectable()
export class TiempoRealService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly log = new Logger('TiempoReal');
  private readonly servidor = new WebSocketServer({ noServer: true, maxPayload: 1_024 });
  private readonly conexiones = new Set<Conexion>();
  private marcas: Marcas | null = null;
  private vueltas = 0;
  private latido?: NodeJS.Timeout;
  private espera?: NodeJS.Timeout;
  private conteo?: NodeJS.Timeout;
  private cola: Promise<void> = Promise.resolve();

  constructor(private readonly host: HttpAdapterHost, private readonly ingreso: IngresoService, private readonly novedades: NovedadesRepositorio) {}

  onApplicationBootstrap(): void {
    const http = this.host.httpAdapter.getHttpServer() as Server;
    http.on('upgrade', (request: IncomingMessage, socket: Duplex, cabeza: Buffer) => { void this.abrir(request, socket, cabeza); });
    this.latido = setInterval(() => this.latir(), LATIDO_MS);
  }

  onApplicationShutdown(): void {
    clearInterval(this.latido);
    clearTimeout(this.espera);
    clearTimeout(this.conteo);
    for (const { socket } of this.conexiones) socket.terminate();
    this.servidor.close();
  }

  /** Hubo un guardado: junta los que lleguen casi a la vez en un solo envío. */
  avisar(): void {
    if (this.conexiones.size === 0 || this.espera) return;
    this.espera = setTimeout(() => { this.espera = undefined; this.encolar(() => this.repartir()); }, 150);
  }

  get hayPantallas(): boolean { return this.conexiones.size > 0; }

  /** Cambiaron los clientes copiados del ERP: cada pantalla vuelve a pedir lo suyo y sale el aviso a quien le toca. */
  refrescar(): void {
    for (const conexion of this.conexiones) if (puede(conexion.yo, 'EN_VIVO')) this.enviar(conexion, { tipo: 'refrescar' });
    this.avisar();
  }

  private async abrir(request: IncomingMessage, socket: Duplex, cabeza: Buffer): Promise<void> {
    socket.on('error', () => socket.destroy());
    const rechazar = (estado: string) => socket.end(`HTTP/1.1 ${estado}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
    if (request.url?.split('?')[0] !== RUTA) return void rechazar('404 Not Found');
    // La cookie es SameSite=Strict: otra web no la envía. Esto lo comprueba además cuando el navegador lo dice
    const sitio = request.headers['sec-fetch-site'];
    if (sitio !== undefined && sitio !== 'same-origin') return void rechazar('403 Forbidden');
    try {
      const { usuario: yo } = await this.ingreso.estado(request.headers.cookie, false);
      if (!yo) return void rechazar('401 Unauthorized');
      this.marcas ??= await this.novedades.marcas();
      this.servidor.handleUpgrade(request, socket, cabeza, (ws) => this.recibir(ws, yo));
    } catch (error) {
      this.log.warn(error instanceof Error ? error.message : String(error));
      rechazar('503 Service Unavailable');
    }
  }

  private recibir(socket: WebSocket, yo: Persona): void {
    const conexion: Conexion = { socket, yo, vivo: true };
    const mias = [...this.conexiones].filter((otra) => otra.yo.id === yo.id);
    if (mias.length >= MAX_POR_PERSONA) mias[0]!.socket.terminate();
    this.conexiones.add(conexion);
    socket.on('pong', () => { conexion.vivo = true; });
    socket.on('error', () => socket.terminate());
    socket.on('close', () => { this.conexiones.delete(conexion); this.contarPresentes(); });
    this.contarPresentes();
  }

  /** Los que entran y salen casi a la vez se cuentan juntos: a la hora de ingreso serían cientos de avisos seguidos. */
  private contarPresentes(): void {
    this.conteo ??= setTimeout(() => { this.conteo = undefined; this.encolar(() => this.presentes()); }, PRESENTES_MS);
  }

  private latir(): void {
    // Una vez por minuto, haya o no pantallas abiertas
    if (++this.vueltas % 3 === 0) this.encolar(() => this.ingreso.vencer());
    if (this.conexiones.size === 0) { this.marcas = null; return; }
    for (const conexion of this.conexiones) {
      if (!conexion.vivo) { conexion.socket.terminate(); continue; }
      conexion.vivo = false;
      conexion.socket.ping();
    }
    this.encolar(() => this.repartir());
  }

  /** De a uno: dos lecturas a la vez repetirían avisos. */
  private encolar(tarea: () => Promise<void>): void {
    this.cola = this.cola.then(tarea).catch((error: unknown) => this.log.warn(error instanceof Error ? error.message : String(error)));
  }

  private async repartir(): Promise<void> {
    if (this.conexiones.size === 0) return;
    // Quien salió, fue reemplazado o perdió el acceso deja de recibir antes de repartir nada
    const abiertas = await this.ingreso.abiertas();
    for (const conexion of this.conexiones) {
      const { socket, yo } = conexion;
      const actual = abiertas.get(yo.sesion);
      if (!actual) { socket.close(SESION_TERMINADA); continue; }
      if (actual.rol === yo.rol && actual.permisos.join() === yo.permisos.join()) continue;
      // Le cambiaron el rol o los permisos: valen desde ya, y su pantalla se rehace
      conexion.yo = { ...yo, rol: actual.rol, permisos: actual.permisos };
      this.enviar(conexion, { tipo: 'permisos' });
    }
    const marcas = this.marcas ??= await this.novedades.marcas();
    const filas = await this.novedades.desde(marcas);
    if (filas.length === 0) return;
    const ultimo = (origen: string, antes: number) => filas.reduce((mayor, fila) => (fila.origen === origen ? Math.max(mayor, Number(fila.id)) : mayor), antes);
    this.marcas = { historial: ultimo('CLIENTE', marcas.historial), auditoria: ultimo('ACCESO', marcas.auditoria), erp: ultimo('ERP', marcas.erp) };
    const activas = [...this.conexiones].filter(({ yo }) => abiertas.has(yo.sesion) && (puede(yo, 'AVISOS') || puede(yo, 'EN_VIVO')));
    const carteras = await this.novedades.carteras([...new Set(activas.map(({ yo }) => yo.id))]);
    for (const conexion of activas) {
      const { id, rol } = conexion.yo;
      const leTocan = filas.filter((fila) => leToca(fila, rol, carteras.get(id)));
      if (leTocan.length === 0) continue;
      const suyas = leTocan.map((fila) => redactar(fila, id, rol));
      const refrescar = !puede(conexion.yo, 'EN_VIVO') ? null : leTocan.some(({ origen }) => origen !== 'ACCESO') ? 'todo' : 'accesos';
      this.enviar(conexion, { tipo: 'novedades', novedades: puede(conexion.yo, 'AVISOS') ? suyas : [], refrescar });
    }
  }

  /** «En la web ahora»: solo lo recibe el administrador. */
  private async presentes(): Promise<void> {
    const admins = [...this.conexiones].filter(({ yo }) => yo.rol === 'ADMIN');
    if (admins.length === 0) return;
    const abiertas = await this.ingreso.abiertas();
    const personas = new Map<number, Presente>();
    for (const { yo } of this.conexiones) {
      const desde = abiertas.get(yo.sesion)?.inicio;
      if (desde) personas.set(yo.id, { nombre: yo.nombre, rol: yo.rol, desde });
    }
    for (const admin of admins) this.enviar(admin, { tipo: 'presentes', personas: [...personas.values()] });
  }

  private enviar({ socket }: Conexion, mensaje: object): void {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(mensaje));
  }
}
