import { useState } from 'react';

import { nombreCorto } from '../../../compartido/formato/nombre';
import { fechaHora } from '../../../compartido/formato/fechas';
import { type Actividad, describir, sinUbicacion } from '../utilidades/eventos';
import { DetalleActividad } from './DetalleActividad';
import './auditoria.scss';

/** Lista de eventos; al tocar uno se abre su detalle. */
export function TablaActividad({ filas, alFiltrarCliente }: { filas: Actividad[]; alFiltrarCliente: (id: number) => void }) {
  const [abierta, setAbierta] = useState<Actividad | null>(null);
  return (
    <>
      <table className="rejilla">
        <thead><tr><th>Hora</th><th>Usuario</th><th>Evento</th><th>Ubicación</th><th><span className="sr-only">Detalle</span></th></tr></thead>
        <tbody>
          {filas.map((fila) => {
            const { texto, tono } = describir(fila);
            const motivo = sinUbicacion(fila);
            return (
              <tr key={fila.id} className="rejilla__abre fila-nueva" aria-selected={abierta?.id === fila.id} onClick={() => setAbierta(fila)}>
                <td data-titulo="Hora" className="actividad__hora">{fechaHora(fila.fecha)}</td>
                <td className="rejilla__principal"><span className="rejilla__dos"><strong title={fila.persona ?? undefined}>{nombreCorto(fila.persona ?? fila.cuenta ?? 'Desconocido')}</strong><small>{fila.cliente ?? fila.detalle ?? fila.cuenta}</small></span></td>
                <td data-titulo="Evento"><span className={`marca marca--${tono}`}>{texto}</span></td>
                <td data-titulo="Ubicación">{!motivo ? <span className="actividad__gps"><i className="pi pi-map-marker" aria-hidden="true" /> GPS registrado</span> : <span className="actividad__sin">{fila.gps || fila.evento.startsWith('INGRESO') ? 'No compartida' : '—'}</span>}</td>
                <td className="rejilla__abrir"><button type="button" aria-label={`Ver el detalle: ${texto}, ${fila.persona ?? fila.cuenta ?? ''}`}><i className="pi pi-chevron-right" aria-hidden="true" /></button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {abierta && <DetalleActividad actividad={abierta} alCerrar={() => setAbierta(null)} alFiltrarCliente={(id) => { setAbierta(null); alFiltrarCliente(id); }} />}
    </>
  );
}
