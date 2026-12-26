import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'gp_comercial_sesion';
const EMISOR = 'gp-comercial';
const base64 = (dato: object): string => Buffer.from(JSON.stringify(dato)).toString('base64url');
/** Cabecera única: un token que declare otro algoritmo («none», RS256) no coincide y se rechaza. */
const CABECERA = base64({ alg: 'HS256', typ: 'JWT' });

const firma = (dato: string, secret: string): string => createHmac('sha256', secret).update(dato).digest('base64url');

/** JWT (HS256) de la sesión. Lleva solo su id: la persona y su rol se leen de la base en cada petición. */
export function firmarSesion(id: string, vence: number, secret: string, ahora = Date.now()): string {
  const dato = `${CABECERA}.${base64({ iss: EMISOR, sid: id, iat: Math.floor(ahora / 1_000), exp: Math.floor(vence / 1_000) })}`;
  return `${dato}.${firma(dato, secret)}`;
}

/** Id de la sesión, o null si falta el token, venció o no lo firmó esta API. */
export function leerSesion(cabecera: unknown, secret: string, ahora = Date.now()): string | null {
  if (typeof cabecera !== 'string' || !secret) return null;
  const inicio = `${COOKIE}=`;
  const valor = cabecera.split(';').map((parte) => parte.trim()).find((parte) => parte.startsWith(inicio))?.slice(inicio.length);
  const [tipo, cuerpo, recibida, sobra] = valor?.split('.') ?? [];
  if (tipo !== CABECERA || !cuerpo || !recibida || sobra !== undefined) return null;
  const esperada = Buffer.from(firma(`${tipo}.${cuerpo}`, secret));
  const dada = Buffer.from(recibida);
  if (dada.length !== esperada.length || !timingSafeEqual(dada, esperada)) return null;
  try {
    const { iss, sid, exp } = JSON.parse(Buffer.from(cuerpo, 'base64url').toString()) as { iss?: unknown; sid?: unknown; exp?: unknown };
    return iss === EMISOR && typeof sid === 'string' && /^[0-9a-f-]{36}$/i.test(sid) && typeof exp === 'number' && exp * 1_000 > ahora ? sid : null;
  } catch { return null; }
}

/** Con token vacío se borra. */
export const cookieSesion = (token: string, segundos: number, segura: boolean): string =>
  `${COOKIE}=${token}; Path=/api; Max-Age=${segundos}; HttpOnly; SameSite=Strict${segura ? '; Secure' : ''}`;
