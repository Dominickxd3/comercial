import { useState } from 'react';

import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { Cargando, ErrorCarga } from '../../../compartido/plantilla/Estados';

interface Ejecucion { id: number; inicio: string; fin: string | null; estado: 'EN_CURSO' | 'CORRECTA' | 'ERROR'; leidos: number | null; nuevos: number | null; modificados: number | null; retirados: number | null; reasignados: number; error: string | null }
interface Estado {
  dias: number; ultima: Ejecucion | null; correcta: { fecha: string; leidos: number; minutos: number } | null; semana: { ejecuciones: number; errores: number };
  clientes: { activos: number; inactivos: number }; ejecuciones: Ejecucion[]; cambios: Partial<Record<string, number>>;
}
interface CambioErp { id: string; fecha: string; tipo: string; clienteId: number; cliente: string; activo: boolean; antes: string | null; despues: string | null }

/** Corre cada 5 minutos: con 20 sin una copia correcta, algo pasa. */
const ATRASO_MIN = 20;
const TIPOS: [string, string, string][] = [['NUEVO', 'Clientes nuevos', 'nuevo'], ['CARTERA', 'Reasignados', 'revision'], ['RETIRADO', 'Inactivados', 'pendiente'], ['REACTIVADO', 'Reactivados', 'listo']];
const MARCA: Record<string, [string, string]> = {
  NUEVO: ['Nuevo', 'nuevo'], CARTERA: ['Reasignado', 'revision'], RETIRADO: ['Inactivado', 'pendiente'], REACTIVADO: ['Reactivado', 'listo'], NOMBRE: ['Cambió de nombre', ''],
  SUPERVISOR: ['Cambió de supervisor', ''], CLASIFICACION: ['Cambió de clasificación', ''], DIRECCION: ['Cambió de dirección', ''], CONTACTO: ['Cambió de contacto', ''],
};
const n = (valor: number | null | undefined): string => (valor ?? 0).toLocaleString('es-PE');

export function SincronizacionPage() {
  const [tipo, setTipo] = useState('');
  const { datos, error, recargar } = useDatos<Estado>('/administracion/sincronizacion');
  const cambios = useDatos<{ cambios: CambioErp[] }>(`/administracion/sincronizacion/cambios?tipo=${tipo}`).datos?.cambios;
  if (!datos) return error ? <ErrorCarga texto={error} reintentar={recargar} /> : <Cargando />;
  const { ultima, correcta, semana, clientes } = datos;
  const situacion = ultima?.estado === 'ERROR' ? { tono: 'error', texto: 'La última copia falló' } : !correcta || correcta.minutos > ATRASO_MIN ? { tono: 'pendiente', texto: 'Atrasada' } : { tono: 'listo', texto: 'Al día' };

  return (
    <div className="modulo">
      <header className="modulo__titulo">
        <div><h1>Sincronización con el ERP</h1><p>Última copia correcta: {correcta ? `${fechaHora(correcta.fecha)} · ${cuenta(correcta.leidos, 'cliente leído', 'clientes leídos')}` : 'ninguna todavía'}. El portal solo lee el ERP, nunca lo modifica.</p></div>
        <span className={`marca marca--${situacion.tono}`} role="status">{situacion.texto}</span>
      </header>
      {ultima?.estado === 'ERROR' && <p className="aviso-error" role="alert"><strong>{fechaHora(ultima.inicio)}:</strong> {ultima.error ?? 'Sin detalle.'}</p>}
      <div className="indicadores">
        <div className="indicador"><span>Clientes activos</span><strong>{n(clientes.activos)}</strong><small>{cuenta(clientes.inactivos, 'inactivo', 'inactivos')}</small></div>
        {TIPOS.map(([id, texto]) => <button key={id} type="button" className="indicador" aria-pressed={tipo === id} onClick={() => setTipo(tipo === id ? '' : id)}><span>{texto}</span><strong>{n(datos.cambios[id])}</strong><small>en {datos.dias} días</small></button>)}
        <div className="indicador"><span>Errores</span><strong>{n(semana.errores)}</strong><small>de {cuenta(semana.ejecuciones, 'ejecución', 'ejecuciones')}</small></div>
      </div>
      <section className="seccion">
        <h2>Últimos cambios{tipo && `: ${TIPOS.find(([id]) => id === tipo)?.[1].toLowerCase()}`}</h2>
        {!cambios ? <Cargando /> : cambios.length === 0 ? <p className="modulo__nota">Todavía no hay cambios de este tipo.</p> : (
          <table className="rejilla">
            <thead><tr><th>Cliente</th><th>Cambio</th><th>Antes</th><th>Ahora</th><th>Fecha</th></tr></thead>
            <tbody>{cambios.map((cambio) => {
              const [texto, tono] = MARCA[cambio.tipo] ?? [cambio.tipo, ''];
              return (
                <tr key={cambio.id}>
                  <td className="rejilla__principal"><span className="rejilla__dos"><strong>{cambio.cliente}</strong><small>{String(cambio.clienteId).padStart(6, '0')}</small></span></td>
                  <td data-titulo="Cambio"><span className={`marca marca--${tono}`}>{texto}</span></td>
                  <td data-titulo="Antes">{cambio.antes ?? '—'}</td><td data-titulo="Ahora">{cambio.despues ?? '—'}</td><td data-titulo="Fecha">{fechaHora(cambio.fecha)}</td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
      </section>
      <section className="seccion">
        <h2>Ejecuciones con cambios o errores</h2>
        {datos.ejecuciones.length === 0 ? <p className="modulo__nota">Ninguna trajo cambios.</p> : (
          <table className="rejilla">
            <thead><tr><th>Inicio</th><th>Resultado</th>{['Nuevos', 'Modificados', 'Reasignados', 'Inactivados'].map((texto) => <th key={texto} className="rejilla__numero">{texto}</th>)}</tr></thead>
            <tbody>{datos.ejecuciones.map((una) => (
              <tr key={una.id}>
                <td className="rejilla__principal"><strong>{fechaHora(una.inicio)}</strong></td>
                <td data-titulo="Resultado"><span className={`marca marca--${una.estado === 'ERROR' ? 'error' : 'listo'}`} title={una.error ?? undefined}>{una.estado === 'ERROR' ? 'Error' : una.estado === 'EN_CURSO' ? 'En curso' : 'Correcta'}</span></td>
                <td data-titulo="Nuevos" className="rejilla__numero">{n(una.nuevos)}</td><td data-titulo="Modificados" className="rejilla__numero">{n(una.modificados)}</td>
                <td data-titulo="Reasignados" className="rejilla__numero">{n(una.reasignados)}</td><td data-titulo="Inactivados" className="rejilla__numero">{n(una.retirados)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}
