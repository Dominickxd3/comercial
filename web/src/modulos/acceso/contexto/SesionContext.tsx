import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, ErrorApi, mensajeDe, SESION_CERRADA } from '../../../compartido/api/api';
import { olvidarBorradores } from '../../../compartido/formulario/borrador';
import type { Punto } from '../../../compartido/mapas/ubicacion';
import { fijarCuenta, olvidarLecturas, recuperarSesion, respaldarSesion } from '../../../compartido/sinConexion/respaldo';

export type Rol = 'VENDEDOR' | 'SUPERVISOR' | 'DISTRIBUCION' | 'ADMIN';
/** Lo da su rol o un administrador. Aquí solo decide qué se muestra: quien lo exige es la API. */
export type Permiso = 'MAPA' | 'REVISION' | 'REPORTES' | 'HISTORIAL' | 'UBI_CREAR' | 'UBI_CAMBIAR' | 'UBI_QUITAR' | 'FOTO_AGREGAR' | 'FOTO_QUITAR' | 'CONT_CREAR' | 'CONT_CAMBIAR' | 'CONT_QUITAR' | 'CLASIFICAR' | 'APROBAR' | 'CORREGIR' | 'XLS_CLIENTES' | 'XLS_REPORTES' | 'AVISOS' | 'EN_VIVO';
/** Registrar ubicación, fotos o contactos. */
export const REGISTRO: Permiso[] = ['UBI_CREAR', 'UBI_CAMBIAR', 'UBI_QUITAR', 'FOTO_AGREGAR', 'FOTO_QUITAR', 'CONT_CREAR', 'CONT_CAMBIAR', 'CONT_QUITAR'];
export interface Usuario { cuenta: string; nombre: string; rol: Rol; permisos: Permiso[]; ultimoIngreso: string | null }
interface RespuestaSesion { usuario: Usuario | null; aviso: string | null; opciones: { googleClientId: string | null } }
export type Credencial = { usuario: string; clave: string } | { idToken: string };

interface Sesion {
  cargando: boolean;
  usuario: Usuario | null;
  aviso: string | null;
  googleClientId: string | null;
  /** Sin la ubicación del equipo, el servidor no abre la sesión. */
  entrar: (credencial: Credencial, equipo: Punto, reemplazar: boolean) => Promise<void>;
  salir: () => Promise<void>;
  puede: (permiso: Permiso) => boolean;
  /** Le cambiaron los permisos con el portal abierto. */
  releer: () => Promise<void>;
  /** Acaba de ingresar en esta pestaña; al volver con la sesión abierta es falso. */
  recienIngreso: boolean;
  /** Terminó la pantalla de carga y ya se ve el portal. */
  abierto: boolean;
  abrir: () => void;
}
const Contexto = createContext<Sesion | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<{ cargando: boolean; usuario: Usuario | null; aviso: string | null; googleClientId: string | null }>(
    { cargando: true, usuario: null, aviso: null, googleClientId: null });

  const [recienIngreso, setRecienIngreso] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const abrir = useCallback(() => setAbierto(true), []);
  const conSesion = estado.usuario !== null;
  useEffect(() => { if (!conSesion) setAbierto(false); }, [conSesion]);

  const leer = useCallback(async (automatica = false) => {
    const { usuario, aviso, opciones } = await api<RespuestaSesion>('/sesion', { automatica }).then((sesion) => {
      if (sesion.usuario) void respaldarSesion(sesion);
      return sesion;
    }).catch(async (error: unknown) => {
      // Sin internet se sigue con la sesión que ya estaba abierta en este equipo
      const guardada = error instanceof ErrorApi && error.estado === 0 ? await recuperarSesion<RespuestaSesion>() : null;
      if (!guardada) throw error;
      return guardada;
    });
    fijarCuenta(usuario?.cuenta ?? null);
    if (!usuario) void olvidarLecturas();
    setEstado({ cargando: false, usuario, aviso, googleClientId: opciones.googleClientId });
  }, []);

  useEffect(() => {
    leer().catch((error: unknown) => setEstado((antes) => ({ ...antes, cargando: false, aviso: mensajeDe(error) })));
    const cerrada = (event: Event) => { void olvidarLecturas(); setEstado((antes) => ({ ...antes, usuario: null, aviso: (event as CustomEvent<string>).detail })); };
    window.addEventListener(SESION_CERRADA, cerrada);
    return () => window.removeEventListener(SESION_CERRADA, cerrada);
  }, [leer]);

  const sesion = useMemo<Sesion>(() => ({
    ...estado, recienIngreso, abierto, abrir,
    entrar: async (credencial, equipo, reemplazar) => {
      await api('/sesion', { metodo: 'POST', cuerpo: { ...credencial, reemplazar, equipo } });
      setRecienIngreso(true);
      await leer();
    },
    puede: (permiso) => estado.usuario?.permisos?.includes(permiso) ?? false,
    // Ya no es un ingreso: no hay que volver a saludar
    releer: async () => { setRecienIngreso(false); await leer(true); },
    salir: async () => {
      await api('/sesion/salir', { metodo: 'POST' }).catch(() => undefined);
      await olvidarLecturas();
      olvidarBorradores();
      setEstado((antes) => ({ ...antes, usuario: null, aviso: null }));
    },
  }), [estado, recienIngreso, abierto, abrir, leer]);
  return <Contexto.Provider value={sesion}>{children}</Contexto.Provider>;
}

export function useSesion(): Sesion {
  const sesion = useContext(Contexto);
  if (!sesion) throw new Error('Falta SesionProvider.');
  return sesion;
}
