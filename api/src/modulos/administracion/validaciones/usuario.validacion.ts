import { BadRequestException } from '@nestjs/common';

import { type Rol, ROLES } from '../../../comun/tipos/persona';
import { CORREO, objeto, obligatorio, sinSimbolos, texto } from '../../../comun/validaciones/campos';
import { type CambioEstado, ESTADOS_CUENTA, type UsuarioCambio, type UsuarioNuevo } from '../tipos/usuario';

function parseCarteras(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 100 || value.some((codigo) => typeof codigo !== 'string' || !/^[A-Za-z0-9]{1,3}$/.test(codigo))) {
    throw new BadRequestException('Las carteras no son válidas.');
  }
  return [...new Set((value as string[]).map((codigo) => codigo.toUpperCase()))];
}

function parseRol(value: unknown): Rol {
  if (!ROLES.includes(value as Rol)) throw new BadRequestException('El rol no es válido.');
  return value as Rol;
}

function parseTrabajador(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 2_147_483_647) throw new BadRequestException('El trabajador no es válido.');
  return value as number;
}

export function parseCuenta(value: unknown): string {
  const cuenta = obligatorio(objeto(value).cuenta, 'Usuario o correo', 150).toLowerCase();
  if (!CORREO.test(cuenta) && !/^[a-z0-9._-]{1,50}$/.test(cuenta)) {
    throw new BadRequestException('Escribe el usuario del ERP o el correo de Google.');
  }
  return cuenta;
}

export function parseUsuarioNuevo(value: unknown): UsuarioNuevo {
  const raw = objeto(value);
  const cuenta = parseCuenta(raw);
  return {
    cuenta, nombre: texto(raw.nombre, 'Nombre', 150), rol: parseRol(raw.rol), carteras: parseCarteras(raw.carteras),
    trabajadorId: parseTrabajador(raw.trabajadorId), sinTrabajador: raw.sinTrabajador === true,
  };
}

export function parseEstado(value: unknown): CambioEstado {
  const raw = objeto(value);
  const estado = ESTADOS_CUENTA.find((valor) => valor === raw.estado);
  if (!estado) throw new BadRequestException('El estado de la cuenta no es válido.');
  return { estado, motivo: sinSimbolos(texto(raw.motivo, 'Motivo', 200), 'Motivo', 'texto') };
}

export function parseUsuarioCambio(value: unknown): UsuarioCambio {
  const raw = objeto(value);
  if (typeof raw.activo !== 'boolean') throw new BadRequestException('Indica si la persona sigue activa.');
  return { rol: parseRol(raw.rol), activo: raw.activo, carteras: parseCarteras(raw.carteras), trabajadorId: parseTrabajador(raw.trabajadorId) };
}
