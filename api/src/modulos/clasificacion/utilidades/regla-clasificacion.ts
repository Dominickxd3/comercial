import type { Rol } from '../../../comun/tipos/persona';
import type { Cambio, Clasificacion } from '../tipos/clasificacion';

/** Qué impide el cambio, o null si se puede. Un principal tiene varios terceros; un tercero, un solo principal. */
export function impedimento(clienteId: number, { tipo, principalId }: Cambio, antes: Pick<Clasificacion, 'totalTerceros'>, tipoDelPrincipal: string | null): string | null {
  if (tipo !== 'TERCERO' && principalId !== null) return 'Solo un tercero lleva un cliente principal.';
  if (principalId === clienteId) return 'Un cliente no puede ser su propio principal.';
  if (principalId !== null && tipoDelPrincipal !== 'PRINCIPAL') return 'El cliente elegido no es principal. Clasifícalo primero como principal.';
  if (tipo !== 'PRINCIPAL' && antes.totalTerceros > 0) {
    return `Este cliente es el principal de ${antes.totalTerceros === 1 ? '1 tercero' : `${antes.totalTerceros} terceros`}. Asígnales otro principal antes de cambiarlo.`;
  }
  return null;
}

/** Con un punto registrado y su contacto, el vendedor ya no cambia la clasificación. Si falta clasificar o indicar el principal, todavía la completa. */
export const clasificacionCerrada = (rol: Rol, { tipo, principal }: Pick<Clasificacion, 'tipo' | 'principal'>, puntos: { estado: string }[], contactos: number): boolean =>
  rol === 'VENDEDOR' && tipo !== 'SIN_CLASIFICAR' && (tipo !== 'TERCERO' || principal !== null) && contactos > 0 && puntos.some(({ estado }) => estado !== 'BORRADOR');
