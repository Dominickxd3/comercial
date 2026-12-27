import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { api, REFRESCAR, SESION_CERRADA } from '../../../compartido/api/api';
import { useDatos } from '../../../compartido/api/useDatos';
import { useAvisos } from '../../../compartido/avisos/AvisosContext';
import type { Aviso } from '../../../compartido/avisos/TarjetaAvisos';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { cuenta as contar, fechaHora } from '../../../compartido/formato/fechas';
import { tiempoEspera } from '../../../compartido/formato/espera';
import { useSesion } from '../../acceso/contexto/SesionContext';
import { primerNombre } from '../../acceso/utilidades/nombre';
import { aceptar, pedirSolicitudes, type Solicitud } from '../../administracion/servicios/solicitudes';
import { useConsumoMapas } from '../hooks/useConsumoMapas';
import { type Espera, useEspera } from '../hooks/useEspera';
import { destinoDe } from '../utilidades/destino';
import { textoConsumo } from '../utilidades/consumo';
import { iconoDe } from '../utilidades/icono';
import './tiempo-real.scss';

export interface Novedad { id: string; fecha: string; nivel: 'info' | 'success' | 'warn' | 'error'; titulo: string; texto: string; clienteId: number | null; accion: string; persona: string | null; propia: boolean; alerta: boolean }
export interface Presente { nombre: string; rol: string; desde: string }
type Mensaje = { tipo: 'novedades'; novedades: Novedad[]; /** Qué volver a pedir; null = no ve los cambios en vivo. */ refrescar: 'todo' | 'accesos' | null } | { tipo: 'presentes'; personas: Presente[] } | { tipo: 'refrescar' } | { tipo: 'permisos' };

/** Pide a la campana visible que muestre las notificaciones. */
export const ABRIR_CAMPANA = 'gpc:abrir-campana';
const VER_TODAS = { texto: 'Ver notificaciones', alTocar: () => { window.dispatchEvent(new Event(ABRIR_CAMPANA)); } };
const SESION_TERMINADA = 4001;
const MAXIMO = 30;
/** Más novedades a la vez se resumen: tapar la pantalla no ayuda a nadie. */
const MAX_SEPARADAS = 3;
const ESPERA_MAX_MS = 30_000;

interface TiempoReal { enVivo: boolean; novedades: Novedad[]; sinVer: number;
  /** Clientes que empezó a registrar y no terminó. */
  incompletos: number;
  /** Personas que esperan acceso; solo las ve el administrador. */
  solicitudes: number;
  /** Clientes por aprobar; null = ninguno, o no le toca aprobar. `tarde`: el más antiguo ya pasó de una hora. */
  espera: Espera | null; tarde: boolean; ahora: number;
  /** Aviso del cupo de Google Maps; solo lo ve el administrador. */
  mapas: ReturnType<typeof textoConsumo>; presentes: Presente[]; marcarVistas: () => void }
const Contexto = createContext<TiempoReal | null>(null);

const unir = (nuevas: Novedad[], antes: Novedad[]): Novedad[] =>
  [...new Map([...nuevas, ...antes].map((novedad) => [novedad.id, novedad])).values()].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, MAXIMO);

/** Conexión WebSocket con el servidor: refresca la pantalla, muestra el aviso y suena. Si se cae, vuelve a conectar sola. */
export function TiempoRealProvider({ cuenta, children }: { cuenta: string; children: ReactNode }) {
  const navegar = useNavigate();
  const { novedad, exito, error: mostrarError } = useAvisos();
  const clave = `gpc.visto.${cuenta}`;
  const [enVivo, setEnVivo] = useState(false);
  const [novedades, setNovedades] = useState<Novedad[]>([]);
  const [incompletos, setIncompletos] = useState(0);
  const [presentes, setPresentes] = useState<Presente[]>([]);
  const [visto, setVisto] = useState(() => { try { return localStorage.getItem(clave) ?? ''; } catch { return ''; } });
  const { usuario, recienIngreso, abierto, releer, puede } = useSesion();
  const esAdmin = usuario?.rol === 'ADMIN';
  const alCambiarPermisos = useRef(releer);
  alCambiarPermisos.current = releer;
  const solicitudes = useDatos<{ solicitudes: Solicitud[] }>(usuario?.rol === 'ADMIN' ? '/administracion/solicitudes' : null).datos?.solicitudes.length ?? 0;
  // Ya se sabe si hay novedades, o que no se pudo saber
  const [consultado, setConsultado] = useState(false);
  const saludado = useRef(false);
  const nuevas = novedades.filter(({ fecha }) => fecha > visto).length;
  const ir = useRef(navegar);
  ir.current = navegar;
  const porAprobar = useEspera(cuenta, abierto && puede('REVISION'), ({ clientes, desde }) => {
    if (!puede('AVISOS') || !desde) return;
    novedad({ nivel: 'warn', icono: 'pi-clock', titulo: clientes === 1 ? '1 cliente espera aprobación' : `${contar(clientes, 'cliente', 'clientes')} esperan aprobación`, texto: `${clientes === 1 ? 'Lleva' : 'El más antiguo lleva'} ${tiempoEspera(desde)}`,
      accion: { texto: 'Ir a Revisión', alTocar: () => ir.current('/revision') } });
  });
  const { espera, tarde, ahora } = porAprobar;
  const cupo = useConsumoMapas(cuenta, abierto && usuario?.rol === 'ADMIN', (consumo) => {
    const aviso = textoConsumo(consumo);
    if (!aviso) return;
    novedad({ nivel: aviso.agotado ? 'error' : 'warn', icono: 'pi-map', titulo: aviso.titulo, texto: aviso.texto, accion: { texto: 'Ver consumo', alTocar: () => ir.current('/consumo-mapas') } });
  });
  const { mapas } = cupo;
  const sinVer = nuevas + (porAprobar.sinVer ? 1 : 0) + (cupo.sinVer ? 1 : 0);
  const marcarVista = () => { porAprobar.marcarVista(); cupo.marcarVista(); };
  const alMarcar = useRef(marcarVista);
  alMarcar.current = marcarVista;

  const darAcceso = useCallback(async (cuenta: string) => {
    try {
      const una = (await pedirSolicitudes()).find((solicitud) => solicitud.cuenta === cuenta);
      if (!una) { exito('Esa solicitud ya fue atendida'); return; }
      // Falta elegir sus carteras o confirmar quién es
      if (!una.directa) { ir.current('/usuarios'); return; }
      await aceptar(una);
      exito(`${nombreCorto(una.nombre)} ya puede ingresar como vendedor`);
    } catch (reason) { mostrarError(reason); }
  }, [exito, mostrarError]);
  const avisoDe = useCallback((una: Novedad): Aviso => {
    const { a, filtros, texto } = destinoDe(una, esAdmin);
    // En Usuarios y accesos ya están sus botones: ahí el aviso solo informa
    const pide = una.accion === 'ACCESO_SOLICITADO' && window.location.pathname !== '/usuarios' ? una.persona : null;
    return { decidir: pide ? { texto: 'Dar acceso', alTocar: () => void darAcceso(pide) } : undefined, nivel: una.nivel, titulo: una.titulo, texto: una.texto, icono: iconoDe(una), accion: { texto, alTocar: () => ir.current(a, { state: filtros && { filtros } }) } };
  }, [darAcceso, esAdmin]);
  const anunciar = useCallback((lista: Novedad[]) => {
    const alertas = lista.filter(({ propia, alerta }) => !propia && alerta);
    if (alertas.length === 0) return;
    if (alertas.length > MAX_SEPARADAS) novedad({ nivel: 'info', icono: 'pi-bell', titulo: `${alertas.length} novedades recibidas`, accion: VER_TODAS });
    else novedad(...alertas.map(avisoDe));
  }, [novedad, avisoDe]);

  // Al entrar: saludo y lo último que pasó mientras no estaba. Al volver con la sesión abierta, solo si hay algo sin ver
  useEffect(() => {
    if (!abierto || !consultado || saludado.current) return;
    saludado.current = true;
    if (!recienIngreso && nuevas === 0) return;
    const pendientes = novedades.filter(({ fecha, alerta }) => alerta && fecha > visto).slice(0, MAX_SEPARADAS);
    const faltan = nuevas > pendientes.length;
    const cuantas = `Tienes ${contar(nuevas, 'novedad sin ver', 'novedades sin ver')}`;
    const accion = faltan ? VER_TODAS : undefined;
    const anterior = usuario?.ultimoIngreso ? `Ingreso anterior: ${fechaHora(usuario.ultimoIngreso)}` : 'Este es tu primer ingreso';
    novedad(
      ...(recienIngreso ? [{ nivel: 'success' as const, titulo: `Hola, ${primerNombre(usuario?.nombre ?? '')}`, texto: faltan ? `${anterior} · ${cuantas}` : anterior, accion }]
        : faltan ? [{ nivel: 'info' as const, icono: 'pi-bell', titulo: cuantas, accion }] : []),
      ...pendientes.map(avisoDe),
    );
  }, [abierto, consultado, recienIngreso, nuevas, novedades, visto, usuario, novedad, avisoDe]);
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
        void recientes().catch(() => undefined).finally(() => { if (vigente) setConsultado(true); });
        // Lo que cambió mientras no había conexión
        if (!primera) window.dispatchEvent(new CustomEvent(REFRESCAR, { detail: 'todo' }));
        primera = false;
      };
      socket.onmessage = ({ data }) => {
        const mensaje = JSON.parse(String(data)) as Mensaje;
        if (mensaje.tipo === 'presentes') { setPresentes(mensaje.personas); return; }
        if (mensaje.tipo === 'permisos') { void alCambiarPermisos.current().then(() => exito('Un administrador cambió tus permisos')).catch(() => undefined); return; }
        if (mensaje.tipo === 'refrescar') { window.dispatchEvent(new CustomEvent(REFRESCAR, { detail: 'todo' })); return; }
        setNovedades((antes) => unir(mensaje.novedades.filter(({ propia }) => !propia), antes));
        anunciar(mensaje.novedades);
        if (mensaje.refrescar) window.dispatchEvent(new CustomEvent(REFRESCAR, { detail: mensaje.refrescar }));
      };
      socket.onclose = ({ code }) => {
        if (!vigente) return;
        setEnVivo(false);
        setPresentes([]);
        if (!abierto) setConsultado(true);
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
  }, [cuenta, anunciar, exito]);

  const marcarVistas = useCallback(() => {
    const ahora = new Date().toISOString();
    alMarcar.current();
    setVisto(ahora);
    try { localStorage.setItem(clave, ahora); } catch { /* solo dura esta visita */ }
  }, [clave]);
  const valor = useMemo(() => ({ enVivo, novedades, incompletos, solicitudes, espera, tarde, ahora, mapas, presentes, marcarVistas, sinVer }), [enVivo, novedades, incompletos, solicitudes, espera, tarde, ahora, mapas, presentes, marcarVistas, sinVer]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useTiempoReal(): TiempoReal {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('Falta TiempoRealProvider.');
  return valor;
}
