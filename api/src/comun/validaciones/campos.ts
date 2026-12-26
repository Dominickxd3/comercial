import { BadRequestException } from '@nestjs/common';

import type { Coordenadas } from '../tipos/persona';

export type Crudo = Record<string, unknown>;
export const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const objeto = (value: unknown): Crudo => (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Crudo;

export function texto(value: unknown, campo: string, max: number): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw new BadRequestException(`${campo}: el valor no es válido.`);
  const limpio = value.replace(/\s+/g, ' ').trim();
  if (limpio.length > max) throw new BadRequestException(`${campo}: máximo ${max} caracteres.`);
  return limpio || null;
}

export function obligatorio(value: unknown, campo: string, max: number): string {
  const limpio = texto(value, campo, max);
  if (!limpio) throw new BadRequestException(`Falta completar: ${campo.toLowerCase()}.`);
  return limpio;
}

/** Lo mismo que deja escribir la web, comprobado aquí: letras y números, y en una dirección los signos con que se escribe. */
const PERMITIDO = { letras: /^[\p{L}\p{M}\s]*$/u, texto: /^[\p{L}\p{M}\d\s]*$/u, direccion: /^[\p{L}\p{M}\d\s.,/°º-]*$/u };
export function sinSimbolos<T extends string | null>(valor: T, campo: string, tipo: keyof typeof PERMITIDO): T {
  if (valor !== null && !PERMITIDO[tipo].test(valor)) throw new BadRequestException(`${campo}: ${tipo === 'letras' ? 'escribe solo letras' : 'escribe solo letras y números, sin símbolos'}.`);
  return valor;
}

export function coordenadas(value: unknown): Coordenadas | null {
  if (value === undefined || value === null) return null;
  const { latitude, longitude } = objeto(value);
  const dentro = (n: unknown, limite: number): n is number => typeof n === 'number' && Math.abs(n) <= limite;
  if (!dentro(latitude, 90) || !dentro(longitude, 180)) throw new BadRequestException('Las coordenadas no son válidas.');
  return { latitude, longitude };
}

export function parseId(value: unknown, campo = 'El registro'): number {
  const id = typeof value === 'string' && /^\d{1,10}$/.test(value) ? Number(value) : value;
  if (typeof id !== 'number' || !Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw new BadRequestException(`${campo} no es válido.`);
  }
  return id;
}

export function parseUuid(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) {
    throw new BadRequestException('La foto no es válida.');
  }
  return value.toLowerCase();
}

/** Versión de la fila que la persona tenía a la vista al editar. */
export function parseVersion(value: unknown): Buffer {
  const { version } = objeto(value);
  if (typeof version !== 'string' || !/^[0-9a-f]{16}$/i.test(version)) throw new BadRequestException('Vuelve a abrir el punto antes de guardarlo.');
  return Buffer.from(version, 'hex');
}

const DIA_MS = 86_400_000;
/** «2026-12-25» → medianoche de ese día en Lima (UTC−5 todo el año). null = no se pidió. */
export function parseDia(value: unknown, campo: string): Date | null {
  if (value === undefined || value === '') return null;
  const fecha = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T05:00:00Z`) : null;
  // «2026-02-31» no existe: JavaScript lo pasaría a marzo
  if (!fecha || Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== value || fecha.getUTCFullYear() < 2000) throw new BadRequestException(`${campo} no es una fecha válida.`);
  return fecha;
}
export const diaSiguiente = (fecha: Date): Date => new Date(fecha.getTime() + DIA_MS);
