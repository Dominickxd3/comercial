export type Rol = 'VENDEDOR' | 'SUPERVISOR' | 'DISTRIBUCION' | 'ADMIN';
export const ROLES: readonly Rol[] = ['VENDEDOR', 'SUPERVISOR', 'DISTRIBUCION', 'ADMIN'];

/** Persona con sesión abierta. */
export interface Persona { id: number; cuenta: string; nombre: string; rol: Rol; sesion: string }

export interface OrigenPeticion { ip: string | null; navegador: string | null }
export interface Coordenadas { latitude: number; longitude: number }
