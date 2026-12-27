import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { nombreCorto } from '../../../compartido/formato/nombre';
import { useDatos } from '../../../compartido/api/useDatos';
import { nivelEspera, tiempoEspera } from '../../../compartido/formato/espera';
import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { useCelular } from '../../../compartido/navegacion/useCelular';
import { consulta, useFiltros } from '../../../compartido/navegacion/useFiltros';
import { Buscar } from '../../../compartido/plantilla/Buscar';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { Paginas } from '../../../compartido/plantilla/Paginas';
import { PanelCliente } from '../../cartera/componentes/PanelCliente';
import type { Cartera } from '../../cartera/tipos/cliente';

type Situacion = 'PENDIENTE' | 'CORREGIDO' | 'OBSERVADO' | 'APROBADO';
interface Fila { id: number; clienteId: number; cliente: string; cartera: string | null; punto: string; direccion: string; distrito: string | null; observacion: string | null; modificado: string; esperaDesde: string; persona: string; fotos: number }
const SITUACIONES: { id: Situacion; texto: string; vacio: string }[] = [
  { id: 'PENDIENTE', texto: 'Pendientes de revisión', vacio: 'No hay nada por revisar.' }, { id: 'CORREGIDO', texto: 'Corregidos', vacio: 'Nadie corrigió observaciones todavía.' },
  { id: 'OBSERVADO', texto: 'Observados', vacio: 'No hay observaciones abiertas.' }, { id: 'APROBADO', texto: 'Aprobados', vacio: 'Todavía no se aprobó ninguno.' },
];
const INICIAL = { situacion: 'PENDIENTE' as Situacion, buscar: '', cartera: '', pagina: 1 };

export function BandejaPage() {
  const navegar = useNavigate();
  const celular = useCelular();
  const [filtros, cambiar] = useFiltros(INICIAL);
  const [abierto, setAbierto] = useState<number | null>(null);
  const carteras = useDatos<{ carteras: Cartera[] }>('/carteras').datos?.carteras ?? [];
  const { datos, error, cargando, recargar } = useDatos<{ conteos: Record<Situacion, number>; total: number; filas: Fila[] }>(`/revision?${consulta(filtros)}`);
  const espera = filtros.situacion === 'PENDIENTE' || filtros.situacion === 'CORREGIDO';
  const abrir = (id: number) => (celular ? navegar(`/clientes/${id}`) : setAbierto(id));

  return (
    <div className="modulo">
      <header className="modulo__titulo"><div><h1>Bandeja de revisión</h1><p>Direcciones que confirmó tu equipo. Ábrelas para aprobarlas o pedir una corrección.</p></div></header>
      <div className="modulo__barra">
        <Buscar valor={filtros.buscar} texto="Buscar cliente, RUC, DNI o vendedor" alBuscar={(buscar) => cambiar({ buscar, pagina: 1 })} />
        <Elegir value={filtros.situacion} nombre="Situación" onChange={(value) => { const una = SITUACIONES.find(({ id }) => id === value); if (una) cambiar({ situacion: una.id, pagina: 1 }); }}
          options={SITUACIONES.map(({ id, texto }) => ({ value: id, label: datos ? `${texto} (${datos.conteos[id].toLocaleString('es-PE')})` : texto }))} />
        {carteras.length > 1 && <Elegir value={filtros.cartera} nombre="Cartera" onChange={(value) => cambiar({ cartera: value, pagina: 1 })}
          options={[{ value: '', label: 'Todas las carteras' }, ...carteras.filter(({ nombre }) => nombre).map(({ codigo, nombre }) => ({ value: codigo, label: nombre }))]} />}
      </div>
      {error && !datos && <ErrorCarga texto={error} reintentar={recargar} />}
      {cargando && <Cargando />}
      {datos && (datos.filas.length === 0 ? <Vacio icono="pi-inbox" titulo={filtros.buscar || filtros.cartera ? 'Ninguno coincide' : SITUACIONES.find(({ id }) => id === filtros.situacion)!.vacio} /> : (
        <>
          <table className="rejilla">
            <thead><tr><th>Cliente</th><th>Dirección</th><th>Registrado por</th><th>Fotos</th><th>{espera ? 'En espera' : 'Fecha'}</th><th><span className="sr-only">Abrir</span></th></tr></thead>
            <tbody>
              {datos.filas.map((fila) => (
                <tr key={fila.id} className="rejilla__abre fila-nueva" aria-selected={abierto === fila.clienteId} onClick={() => abrir(fila.clienteId)}>
                  <td className="rejilla__principal"><span className="rejilla__dos"><strong>{fila.cliente}</strong><small>{[fila.cartera].filter(Boolean).join(' · ')}</small></span></td>
                  <td data-titulo="Dirección"><span className="rejilla__dos"><span>{[fila.direccion, fila.distrito].filter(Boolean).join(', ')}</span>{fila.observacion && filtros.situacion !== 'APROBADO' && <small>Observación: {fila.observacion}</small>}</span></td>
                  <td data-titulo="Registrado por">{nombreCorto(fila.persona)}</td>
                  <td data-titulo="Fotos">{fila.fotos === 0 ? <span className="marca marca--pendiente">Sin fotos</span> : cuenta(fila.fotos, 'foto', 'fotos')}</td>
                  {espera ? <td data-titulo="En espera"><span className="rejilla__dos"><span className={nivelEspera(fila.esperaDesde) > 0 ? 'espera espera--tarde' : 'espera'}><i className="pi pi-clock" aria-hidden="true" /> {tiempoEspera(fila.esperaDesde)}</span><small>Desde {fechaHora(fila.esperaDesde)}</small></span></td>
                    : <td data-titulo="Fecha">{fechaHora(fila.modificado)}</td>}
                  <td className="rejilla__abrir"><button type="button" aria-label={`Revisar ${fila.cliente}`}><i className="pi pi-chevron-right" aria-hidden="true" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Paginas pagina={filtros.pagina} porPagina={25} total={datos.total} alCambiar={(pagina) => cambiar({ pagina })} />
        </>
      ))}
      {abierto !== null && <PanelCliente id={abierto} alCerrar={() => setAbierto(null)} alCambiar={recargar} />}
    </div>
  );
}
