import { type Permiso, PERMISOS, type Persona, type Rol } from '../../../comun/tipos/persona';

/** Lo que registra datos del cliente, además de su tipo. */
export const REGISTRO: readonly Permiso[] = ['UBI_CREAR', 'UBI_CAMBIAR', 'UBI_QUITAR', 'FOTO_AGREGAR', 'FOTO_QUITAR', 'CONT_CREAR', 'CONT_CAMBIAR', 'CONT_QUITAR'];
/** Con lo que empieza cada rol. */
const DEL_ROL: Record<Rol, readonly Permiso[]> = {
  VENDEDOR: ['MAPA', ...REGISTRO, 'CLASIFICAR', 'XLS_CLIENTES', 'AVISOS', 'EN_VIVO'],
  SUPERVISOR: PERMISOS,
  // Revisa, pero no registra ni ve quién cambió qué
  DISTRIBUCION: ['MAPA', 'REVISION', 'APROBAR', 'CORREGIR', 'XLS_CLIENTES', 'AVISOS', 'EN_VIVO'],
  ADMIN: PERMISOS,
};
/** Lo que no se puede dar: el vendedor no aprueba lo suyo. */
const NUNCA: Partial<Record<Rol, readonly Permiso[]>> = { VENDEDOR: ['REVISION', 'APROBAR', 'CORREGIR'] };
/** La primera versión guardaba tres permisos que juntaban varios: lo que alguien quitó con ellos sigue quitado. */
const ANTES: Record<string, readonly Permiso[]> = { EDITAR: [...REGISTRO, 'CLASIFICAR'], REVISAR: ['APROBAR', 'CORREGIR'], EXPORTAR: ['XLS_CLIENTES', 'XLS_REPORTES'] };
export const DE_ANTES = Object.keys(ANTES);

/** Cortos, para que quepan todos en una fila de la auditoría. */
export const NOMBRE: Record<Permiso, string> = {
  MAPA: 'Mapa', REVISION: 'Revisión', REPORTES: 'Reportes', HISTORIAL: 'Historial', UBI_CREAR: 'Registrar ubicación', UBI_CAMBIAR: 'Cambiar ubicación', UBI_QUITAR: 'Quitar punto',
  FOTO_AGREGAR: 'Agregar fotos', FOTO_QUITAR: 'Quitar fotos', CONT_CREAR: 'Agregar contactos', CONT_CAMBIAR: 'Cambiar contactos', CONT_QUITAR: 'Quitar contactos', CLASIFICAR: 'Tipo de cliente',
  APROBAR: 'Aprobar', CORREGIR: 'Pedir corrección', XLS_CLIENTES: 'Excel clientes', XLS_REPORTES: 'Excel reportes', AVISOS: 'Avisos', EN_VIVO: 'Tiempo real',
};
export const sinPermiso = (permiso: Permiso): string => `No tienes este permiso: ${NOMBRE[permiso].toLowerCase()}. Pídelo a un administrador.`;

export type Excepciones = Partial<Record<Permiso, boolean>>;
export const delRol = (rol: Rol): readonly Permiso[] => DEL_ROL[rol];
export const aplicables = (rol: Rol): Permiso[] => PERMISOS.filter((uno) => !NUNCA[rol]?.includes(uno));

/** Los de su rol, más los que le dieron y menos los que le quitaron. Al administrador no se le quita nada: siempre tiene que quedar quién los devuelva. */
export function permisosDe(rol: Rol, excepciones: Excepciones): Permiso[] {
  if (rol === 'ADMIN') return [...PERMISOS];
  return aplicables(rol).filter((uno) => excepciones[uno] ?? DEL_ROL[rol].includes(uno));
}

/** «REPORTES+,EXPORTAR-,» → lo que se le dio y lo que se le quitó. */
export function leerExcepciones(texto: string | null): Excepciones {
  const partes = (texto ?? '').split(',').filter(Boolean).map((parte): [string, boolean] => [parte.slice(0, -1), parte.endsWith('+')]);
  const antes = partes.flatMap(([permiso, dado]) => (ANTES[permiso] ?? []).map((uno): [string, boolean] => [uno, dado]));
  return Object.fromEntries([...antes, ...partes.filter(([permiso]) => (PERMISOS as readonly string[]).includes(permiso))]);
}

export const puede = ({ permisos }: Pick<Persona, 'permisos'>, permiso: Permiso): boolean => permisos.includes(permiso);
