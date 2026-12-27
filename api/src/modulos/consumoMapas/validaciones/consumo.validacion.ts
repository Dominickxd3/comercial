import { BadRequestException } from '@nestjs/common';

import { objeto } from '../../../comun/validaciones/campos';
import { type Servicio, SERVICIOS } from '../tipos/consumo';

const CLAVE = /^[A-Za-z0-9_.-]{30,120}$/;

export function parseClave(value: unknown): string {
  const { clave } = objeto(value);
  const limpia = typeof clave === 'string' ? clave.trim() : '';
  if (!CLAVE.test(limpia)) throw new BadRequestException('Esa no parece una clave de Google Maps. Cópiala completa, sin espacios.');
  return limpia;
}

export function parseConsulta(value: unknown): { servicio: Servicio; rechazada: boolean } {
  const { servicio, rechazada } = objeto(value);
  const conocido = SERVICIOS.find((uno) => uno === servicio);
  if (!conocido) throw new BadRequestException('El servicio no es válido.');
  return { servicio: conocido, rechazada: rechazada === true };
}
