import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Toast } from 'primereact/toast';

import { api, REFRESCAR, SESION_CERRADA } from '../../../compartido/api/api';
import { prepararSonido, sonar } from '../utilidades/sonido';
import './tiempo-real.scss';

export interface Novedad { id: string; fecha: string; nivel: 'info' | 'success' | 'warn' | 'error'; titulo: string; texto: string; clienteId: number | null; propia: boolean; alerta: boolean }
export interface Presente { nombre: string; rol: string; desde: string }
type Mensaje = { tipo: 'novedades'; novedades: Novedad[] } | { tipo: 'presentes'; personas: Presente[] };

const SESION_TERMINADA = 4001;
const MAXIMO = 30;
const ESPERA_MAX_MS = 30_000;

interface TiempoReal { enVivo: boolean; novedades: Novedad[]; sinVer: number;
  /** Clientes que empezó a registrar y no terminó. */
  incompletos: number; presentes: Presente[]; marcarVistas: () => void }
const Contexto = createContext<TiempoReal | null>(null);

const unir = (nuevas: Novedad[], antes: Novedad[]): Novedad[] =>
  [...new Map([...nuevas, ...antes].map((novedad) => [novedad.id, novedad])).values()].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, MAXIMO);

/** Conexión WebSocket con el servidor: refresca la pantalla, muestra el aviso y suena. Si se cae, vuelve a conectar sola. */
export function TiempoRealProvider({ cuenta, children }: { cuenta: string; children: ReactNode }) {
  const navegar = useNavigate();
  const toast = useRef<Toast>(null);
  const clave = `gpc.visto.${cuenta}`;
  const [enVivo, setEnVivo] = useState(false);
  const [novedades, setNovedades] = useState<Novedad[]>([]);
  const [incompletos, setIncompletos] = useState(0);
  const [presentes, setPresentes] = useState<Presente[]>([]);
  const [visto, setVisto] = useState(() => { try { return localStorage.getItem(clave) ?? ''; } catch { return ''; } });
  const ir = useRef(navegar);
  ir.current = navegar;

  const anunciar = useCallback((lista: Novedad[]) => {
    const alertas = lista.filter(({ propia, alerta }) => !propia && alerta);
    if (alertas.length === 0) return;
    sonar(alertas.some(({ nivel }) => nivel === 'warn' || nivel === 'error'));
    // Muchos a la vez se resumen: tapar la pantalla no ayuda a nadie
    if (alertas.length > 3) { toast.current?.show({ severity: 'info', summary: `${alertas.length} novedades`, detail: 'Míralas en Notificaciones.', life: 6_000 }); return; }
    for (const { nivel, titulo, texto, clienteId } of alertas) {
      toast.current?.show({ severity: nivel, life: nivel === 'warn' || nivel === 'error' ? 10_000 : 6_000, summary: titulo, detail: clienteId === null ? texto
        : <>{texto}<button type="button" className="toast-ver" onClick={() => { toast.current?.clear(); ir.current(`/clientes/${clienteId}`); }}>Ver cliente</button></> });
    }
  }, []);

  useEffect(prepararSonido, []);
  useEffect(() => {
    let vigente = true;
    let socket: WebSocket | null = null;
    let reloj = 0;
    let espera = 1_000;
    let primera = true;

    const recientes = async () => {
      const { novedades: lista, incompletos: faltan } = await api<{ novedades: Novedad[]; incompletos: number }>('/novedades', { automatica: true });
      if (!vigente) return;
      setIncompletos(faltan);
      setNovedades((antes) => unir(lista.filter(({ propia }) => !propia), antes));
    };
    const conectar = () => {
      let abierto = false;
      socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/tiempo-real`);
      socket.onopen = () => {
        abierto = true;
        espera = 1_000;
        setEnVivo(true);
        void recientes().catch(() => undefined);
        // Lo que cambió mientras no había conexión
        if (!primera) window.dispatchEvent(new CustomEvent(REFRESCAR, { detail: 'todo' }));
        primera = false;
      };
      socket.onmessage = ({ data }) => {
        const mensaje = JSON.parse(String(data)) as Mensaje;
        if (mensaje.tipo === 'presentes') { setPresentes(mensaje.personas); return; }
        setNovedades((antes) => unir(mensaje.novedades.filter(({ propia }) => !propia), antes));
        anunciar(mensaje.novedades);
        window.dispatchEvent(new CustomEvent(REFRESCAR, { detail: mensaje.novedades.some(({ clienteId }) => clienteId !== null) ? 'todo' : 'accesos' }));
      };
      socket.onclose = ({ code }) => {
        if (!vigente) return;
        setEnVivo(false);
        setPresentes([]);
        void (async () => {
          if (code === SESION_TERMINADA || !abierto) {
            // Terminó la sesión, o el servidor no aceptó la conexión: se pregunta cuál de las dos
            const sesion = await api<{ usuario: unknown; aviso: string | null }>('/sesion', { automatica: true }).catch(() => null);
            if (!vigente) return;
            if (sesion && !sesion.usuario) { window.dispatchEvent(new CustomEvent(SESION_CERRADA, { detail: sesion.aviso ?? 'Inicia sesión para continuar.' })); return; }
            if (sesion) await recientes().catch(() => undefined);
          }
          if (!vigente) return;
          reloj = window.setTimeout(conectar, espera + Math.random() * 500);
          espera = Math.min(espera * 2, ESPERA_MAX_MS);
        })();
      };
    };
    // Un instante después: en desarrollo React monta dos veces y abriría dos conexiones
    reloj = window.setTimeout(conectar, 50);
    const alVolver = () => {
      if (socket?.readyState !== WebSocket.CLOSED) return;
      window.clearTimeout(reloj);
      espera = 1_000;
      conectar();
    };
    window.addEventListener('online', alVolver);
    return () => { vigente = false; window.clearTimeout(reloj); window.removeEventListener('online', alVolver); socket?.close(); };
  }, [cuenta, anunciar]);

  const marcarVistas = useCallback(() => {
    const ahora = new Date().toISOString();
    setVisto(ahora);
    try { localStorage.setItem(clave, ahora); } catch { /* solo dura esta visita */ }
  }, [clave]);
  const valor = useMemo(() => ({ enVivo, novedades, incompletos, presentes, marcarVistas, sinVer: novedades.filter(({ fecha }) => fecha > visto).length }), [enVivo, novedades, incompletos, presentes, marcarVistas, visto]);
  return <Contexto.Provider value={valor}><Toast ref={toast} position="top-right" className="toast-novedades" />{children}</Contexto.Provider>;
}

export function useTiempoReal(): TiempoReal {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('Falta TiempoRealProvider.');
  return valor;
}
