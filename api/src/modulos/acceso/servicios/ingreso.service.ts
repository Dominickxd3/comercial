import { randomUUID } from 'node:crypto';
import { ConflictException, ForbiddenException, HttpException, HttpStatus, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { ObtenerLlaves } from '../../../comun/autenticacion/google-id-token';
import { identidadDeGoogle } from '../../../comun/autenticacion/google-login';
import { LoginAttempts } from '../../../comun/autenticacion/login-attempts';
import type { OrigenPeticion, Persona } from '../../../comun/tipos/persona';
import type { PuntoEquipo } from '../../auditoria/tipos/registro';
import { DURACION_S, type EstadoSesion, INACTIVIDAD_MIN, type MotivoCierre, type SesionAbierta, SesionesRepositorio } from '../tipos/sesion';
import { cookieSesion, firmarSesion, leerSesion } from '../utilidades/cookie-sesion';

const AVISO: Record<MotivoCierre, string> = {
  REEMPLAZADA: 'Tu cuenta se abrió en otro equipo y esta sesión se cerró. Si no fuiste tú, avisa a Sistemas.',
  VENCIDA: 'Tu sesión terminó por falta de uso. Vuelve a ingresar.',
  REVOCADA: 'Un administrador retiró tu acceso. Comunícate con Sistemas.',
  SALIDA: 'Inicia sesión para continuar.',
};

export interface OpcionesIngreso { reemplazar: boolean; origen: OrigenPeticion; equipo: PuntoEquipo }

@Injectable()
export class IngresoService {
  private readonly intentos = new LoginAttempts(5);

  constructor(private readonly sesiones: SesionesRepositorio, private readonly config: ConfigService) {}

  async conErp(usuario: string, clave: string, opciones: OpcionesIngreso): Promise<string> {
    const cuenta = usuario.toLowerCase();
    const espera = this.intentos.esperaRestante(cuenta, null);
    if (espera > 0) {
      throw new HttpException(`Demasiados intentos fallidos. Espera ${Math.ceil(espera / 60_000)} min para volver a intentarlo.`, HttpStatus.TOO_MANY_REQUESTS);
    }
    const nombre = await this.sesiones.credencialesErp(usuario, clave);
    if (!nombre) {
      this.intentos.registrarFallo(cuenta, null);
      await this.sesiones.anotarRechazo(cuenta, 'Contraseña incorrecta o usuario inactivo en el ERP', opciones.origen, opciones.equipo);
      throw new UnauthorizedException('Usuario o contraseña incorrectos.');
    }
    this.intentos.registrarExito(cuenta, null);
    return this.abrir(cuenta, nombre, opciones);
  }

  async conGoogle(idToken: string, opciones: OpcionesIngreso, llaves?: ObtenerLlaves): Promise<string> {
    const { email, name } = await identidadDeGoogle(this.config, idToken, llaves);
    return this.abrir(email.toLowerCase(), name, opciones);
  }

  async estado(cookie: unknown, usar = true): Promise<EstadoSesion> {
    const sesion = leerSesion(cookie, this.secreto());
    return sesion ? this.sesiones.vigente(sesion, INACTIVIDAD_MIN, usar) : { usuario: null, motivo: null };
  }

  /** Sesiones que siguen valiendo, para dejar de avisar a las que terminaron. */
  abiertas(): Promise<Map<string, SesionAbierta>> { return this.sesiones.abiertas(INACTIVIDAD_MIN); }

  vencer(): Promise<void> { return this.sesiones.vencer(INACTIVIDAD_MIN, DURACION_S); }

  /** La persona con sesión abierta; si no hay, dice por qué se cerró. */
  async exigir(cookie: unknown, usar = true): Promise<Persona> {
    const estado = await this.estado(cookie, usar);
    if (estado.usuario) return estado.usuario;
    throw new UnauthorizedException(this.aviso(estado));
  }

  aviso(estado: EstadoSesion): string {
    return estado.usuario === null && estado.motivo ? AVISO[estado.motivo] : AVISO.SALIDA;
  }

  async salir(cookie: unknown, origen: OrigenPeticion): Promise<string> {
    const { usuario } = await this.estado(cookie);
    if (usuario) await this.sesiones.cerrar(usuario, origen);
    return cookieSesion('', 0, this.segura());
  }

  googleClientId(): string | null { return this.config.get<string[]>('auth.googleClientIds', [])[0] ?? null; }

  /** Devuelve la cookie de la sesión nueva. */
  private async abrir(cuenta: string, nombre: string | null, { reemplazar, origen, equipo }: OpcionesIngreso): Promise<string> {
    if (!this.secreto()) throw new ServiceUnavailableException('El servidor no tiene AUTH_SECRET configurado. Avisa a Sistemas.');
    const usuario = await this.sesiones.cuenta(cuenta);
    if (!usuario) throw await this.pedirAcceso(cuenta, nombre, origen, equipo);
    if (!usuario.activo) {
      await this.sesiones.anotarRechazo(cuenta, 'Acceso retirado', origen, equipo);
      throw new ForbiddenException('Tu cuenta no tiene acceso al portal de vendedores. Pídelo a un administrador.');
    }
    // La ubicación se comprueba aquí y no solo en la página: sin ella no se abre ninguna sesión
    if (!equipo.punto) {
      const denegada = equipo.estado === 'DENEGADA';
      await this.sesiones.anotarRechazo(cuenta, denegada ? 'No permitió la ubicación' : 'El equipo no dio la ubicación', origen, equipo);
      throw new ForbiddenException(denegada ? 'Para ingresar tienes que permitir la ubicación de este equipo.'
        : 'No se pudo obtener la ubicación de este equipo. Activa la ubicación (GPS) e intenta de nuevo.');
    }
    const sesion = randomUUID();
    const previa = await this.sesiones.abrir({ usuarioId: usuario.id, cuenta, sesion, reemplazar, inactividadMin: INACTIVIDAD_MIN, origen, equipo });
    if (previa) throw new ConflictException({ message: 'Ya tienes una sesión abierta en otro equipo.', previa });
    return cookieSesion(firmarSesion(sesion, Date.now() + DURACION_S * 1_000, this.secreto()), DURACION_S, this.segura());
  }

  /** Llega aquí solo quien demostró quién es (contraseña del ERP o Google): su intento queda como solicitud para el administrador. */
  private async pedirAcceso(cuenta: string, nombre: string | null, origen: OrigenPeticion, equipo: PuntoEquipo): Promise<ForbiddenException> {
    const limpio = nombre?.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 150);
    const solicitud = await this.sesiones.solicitar(cuenta, limpio || cuenta, origen, equipo);
    if (solicitud === 'NEGADA') {
      await this.sesiones.anotarRechazo(cuenta, 'Su solicitud de acceso fue rechazada', origen, equipo);
      return new ForbiddenException('Un administrador rechazó tu solicitud de acceso. Comunícate con Sistemas.');
    }
    return new ForbiddenException({ solicitud, message: solicitud === 'ENVIADA' ? 'Enviamos tu solicitud al administrador. Cuando la apruebe, vuelve a ingresar con esta misma cuenta.'
      : 'Tu solicitud sigue en espera de un administrador. Cuando la apruebe, vuelve a ingresar con esta misma cuenta.' });
  }

  private secreto(): string { return this.config.get<string>('auth.secret', ''); }
  private segura(): boolean { return this.config.get<boolean>('produccion', false); }
}
