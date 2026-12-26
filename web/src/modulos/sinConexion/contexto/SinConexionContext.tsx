import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { api, CONEXION, REFRESCAR } from '../../../compartido/api/api';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import { cuenta as contar } from '../../../compartido/formato/fechas';
import type { Paquete } from '../../../compartido/sinConexion/paquete';
import { respaldarPaquete } from '../../../compartido/sinConexion/respaldo';
import type { Contacto, Foto, Punto } from '../../cartera/tipos/cliente';
import type { Rol } from '../../acceso/contexto/SesionContext';
import { COLA_CAMBIO, type Pendiente, pendientesDe } from '../servicios/cola';
import { sincronizar } from '../servicios/sincronizar';
import { conPendientes } from '../utilidades/combinar';

const COMPROBAR_MS = 10_000;
const REINTENTAR_MS = 60_000;
const PAQUETE_MS = 60 * 60_000;

interface SinConexion { conectado: boolean; subiendo: boolean; pendientes: Pendiente[]; subir: () => void }
const Contexto = createContext<SinConexion | null>(null);

/** Sabe si hay conexión, guarda la cartera para verla sin internet y sube solo lo que quedó en el equipo. */
export function SinConexionProvider({ cuenta, rol, children }: { cuenta: string; rol: Rol; children: ReactNode }) {
  const { exito } = useAvisos();
  const [conectado, setConectado] = useState(navigator.onLine);
  const [subiendo, setSubiendo] = useState(false);
  const [pendientes, setPendientes] = useState<Pendiente[]>([]);
  const ocupado = useRef(false);

  const subir = useCallback(() => {
    if (ocupado.current) return;
    ocupado.current = true;
    setSubiendo(true);
    void sincronizar(cuenta).then((subidos) => {
      if (subidos === 0) return;
      exito(`Se ${subidos === 1 ? 'subió' : 'subieron'} ${contar(subidos, 'registro guardado', 'registros guardados')} en este equipo`);
      window.dispatchEvent(new CustomEvent(REFRESCAR, { detail: 'todo' }));
    }).catch(() => undefined).finally(() => { ocupado.current = false; setSubiendo(false); });
  }, [cuenta, exito]);

  useEffect(() => {
    const leer = () => { void pendientesDe(cuenta).then(setPendientes); };
    leer();
    window.addEventListener(COLA_CAMBIO, leer);
    return () => window.removeEventListener(COLA_CAMBIO, leer);
  }, [cuenta]);

  useEffect(() => {
    const segunApi = (event: Event) => setConectado((event as CustomEvent<boolean>).detail);
    const comprobar = () => { void api('/salud', { automatica: true }).catch(() => undefined); };
    const perdida = () => setConectado(false);
    window.addEventListener(CONEXION, segunApi);
    window.addEventListener('online', comprobar);
    window.addEventListener('offline', perdida);
    return () => { window.removeEventListener(CONEXION, segunApi); window.removeEventListener('online', comprobar); window.removeEventListener('offline', perdida); };
  }, []);
  useEffect(() => {
    if (conectado) return;
    const reloj = window.setInterval(() => { void api('/salud', { automatica: true }).catch(() => undefined); }, COMPROBAR_MS);
    return () => window.clearInterval(reloj);
  }, [conectado]);

  const esperando = pendientes.some(({ error }) => error === null);
  useEffect(() => {
    if (!conectado || !esperando) return;
    subir();
    const reloj = window.setInterval(subir, REINTENTAR_MS);
    return () => window.clearInterval(reloj);
  }, [conectado, esperando, subir]);

  // La cartera se descarga antes de salir a la calle, no cuando ya no hay señal
  useEffect(() => {
    if (!conectado || (rol !== 'VENDEDOR' && rol !== 'SUPERVISOR')) return;
    const descargar = () => { void api<Paquete>('/sin-conexion', { automatica: true }).then(respaldarPaquete).catch(() => undefined); };
    descargar();
    const reloj = window.setInterval(descargar, PAQUETE_MS);
    return () => window.clearInterval(reloj);
  }, [conectado, rol]);

  const valor = useMemo(() => ({ conectado, subiendo, pendientes, subir }), [conectado, subiendo, pendientes, subir]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSinConexion(): SinConexion {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('Falta SinConexionProvider.');
  return valor;
}

/** Suma a la ficha de un cliente lo que está en este equipo sin subir. */
export function usePendientesDe(ruta: string) {
  const { pendientes } = useSinConexion();
  const suyos = useMemo(() => pendientes.filter((pendiente) => pendiente.ruta === ruta), [pendientes, ruta]);
  const direcciones = useRef(new Map<number, string>());
  useEffect(() => {
    const creadas = direcciones.current;
    return () => { creadas.forEach((url) => URL.revokeObjectURL(url)); creadas.clear(); };
  }, [ruta]);
  return useCallback((ficha: { puntos: Punto[]; contactos: Contacto[]; fotos: Foto[] }) => conPendientes(ficha, suyos, (pendiente) => {
    const previa = direcciones.current.get(pendiente.id);
    if (previa || pendiente.tipo !== 'FOTO') return previa ?? '';
    const nueva = URL.createObjectURL(pendiente.imagen);
    direcciones.current.set(pendiente.id, nueva);
    return nueva;
  }), [suyos]);
}
