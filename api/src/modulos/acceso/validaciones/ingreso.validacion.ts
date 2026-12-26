import { BadRequestException } from '@nestjs/common';

import { objeto } from '../../../comun/validaciones/campos';

type Ingreso = { reemplazar: boolean } & ({ idToken: string } | { usuario: string; clave: string });

export function parseIngreso(value: unknown): Ingreso {
  const raw = objeto(value);
  const reemplazar = raw.reemplazar === true;
  if (raw.idToken !== undefined) {
    if (typeof raw.idToken !== 'string' || raw.idToken.length > 8_000 || raw.idToken.split('.').length !== 3) {
      throw new BadRequestException('Google no devolvió una respuesta válida. Intenta de nuevo.');
    }
    return { reemplazar, idToken: raw.idToken };
  }
  const usuario = typeof raw.usuario === 'string' ? raw.usuario.trim() : '';
  const clave = typeof raw.clave === 'string' ? raw.clave : '';
  if (!usuario || !clave) throw new BadRequestException('Escribe tu usuario y tu contraseña.');
  if (!/^[A-Za-z0-9._-]{1,50}$/.test(usuario) || clave.length > 50) throw new BadRequestException('El usuario o la contraseña no tienen un formato válido.');
  return { reemplazar, usuario, clave };
}
