import { BadRequestException } from '@nestjs/common';

import { CORREO, objeto, obligatorio, parseId, sinSimbolos } from '../../../comun/validaciones/campos';
import type { DatosContacto } from '../tipos/contacto';

export function parseContacto(value: unknown): DatosContacto {
  const raw = objeto(value);
  const telefono = (campo: unknown, nombre: string): string => {
    const numero = obligatorio(campo, nombre, 20).replace(/[\s()+-]/g, '');
    if (!/^\d{6,15}$/.test(numero)) throw new BadRequestException(`${nombre}: escribe solo números.`);
    return numero;
  };
  const correo = obligatorio(raw.correo, 'Correo', 150);
  if (!CORREO.test(correo)) throw new BadRequestException('El correo no es válido.');
  return {
    puntoId: raw.puntoId === undefined || raw.puntoId === null ? null : parseId(raw.puntoId, 'El punto'),
    nombre: sinSimbolos(obligatorio(raw.nombre, 'Nombre del contacto', 150), 'Nombre del contacto', 'letras'),
    cargo: obligatorio(raw.cargo, 'Cargo', 80),
    telefono: telefono(raw.telefono, 'Teléfono'),
    whatsapp: telefono(raw.whatsapp, 'WhatsApp'),
    correo,
  };
}
