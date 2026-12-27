export type Rol = 'VENDEDOR' | 'SUPERVISOR' | 'DISTRIBUCION' | 'ADMIN';
export const ROLES: readonly Rol[] = ['VENDEDOR', 'SUPERVISOR', 'DISTRIBUCION', 'ADMIN'];

/** Lo que un administrador puede dar o quitar a cada persona. Ver sus clientes no está aquí: eso lo deciden sus carteras. */
export const PERMISOS = [
  'MAPA', 'REVISION', 'REPORTES', 'HISTORIAL', 'UBI_CREAR', 'UBI_CAMBIAR', 'UBI_QUITAR', 'FOTO_AGREGAR', 'FOTO_QUITAR', 'CONT_CREAR', 'CONT_CAMBIAR', 'CONT_QUITAR',
  'CLASIFICAR', 'APROBAR', 'CORREGIR', 'XLS_CLIENTES', 'XLS_REPORTES', 'AVISOS', 'EN_VIVO',
] as const;
export type Permiso = typeof PERMISOS[number];

/** Persona con sesión abierta. */
export interface Persona { id: number; cuenta: string; nombre: string; rol: Rol; sesion: string; permisos: readonly Permiso[] }

export interface OrigenPeticion { ip: string | null; navegador: string | null }
export interface Coordenadas { latitude: number; longitude: number }
