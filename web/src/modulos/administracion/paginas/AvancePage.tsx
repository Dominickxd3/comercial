import { useMemo, useState } from 'react';

import { nombreCorto } from '../../../compartido/formato/nombre';
import { cuenta } from '../../../compartido/formato/fechas';
import { porcentajeExacto } from '../../../compartido/formato/porcentaje';
import { CampoLista } from '../../../compartido/formulario/CampoLista';
import { Buscar } from '../../../compartido/plantilla/Buscar';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { contiene } from '../../cartera/utilidades/carteras';
import { PanelVendedor } from '../componentes/PanelVendedor';
import { useAccesos } from '../hooks/useAccesos';
import { useVendedores } from '../hooks/useVendedores';
import { avanceDe, avanceGeneral, type EstadoAvance } from '../utilidades/avance';
import './administracion.scss';

const ESTADO: Record<EstadoAvance, [string, string, string]> = {
  AL_DIA: ['Al día', 'listo', 'pi-check'], EN_PROCESO: ['En proceso', '', 'pi-sync'], SIN_EMPEZAR: ['Sin empezar', '', 'pi-minus'], SIN_ACCESO: ['Sin acceso', 'pendiente', 'pi-lock'],
};
const ESTADOS = Object.keys(ESTADO) as EstadoAvance[];

function Medidor({ cumplen, clientes }: { cumplen: number; clientes: number }) {
  return <span className="medidor"><progress max={clientes || 1} value={cumplen} aria-hidden="true" /><b>{porcentajeExacto(cumplen, clientes)}</b></span>;
}

export function AvancePage() {
  const { lista, error, recargar } = useVendedores();
  const accesos = useAccesos(recargar);
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState<EstadoAvance | ''>('');
  const [abierto, setAbierto] = useState<string | null>(null);
  const carteras = accesos.carteras;
  const filas = useMemo(() => (lista && carteras ? avanceDe(lista, carteras) : null), [lista, carteras]);
  if (!lista || !filas || !carteras) return error ?? accesos.error ? <ErrorCarga texto={(error ?? accesos.error)!} reintentar={() => { recargar(); accesos.recargar(); }} /> : <Cargando />;
  const general = avanceGeneral(lista, carteras);
  const visibles = filas.filter((fila) => (!estado || fila.estado === estado) && contiene(`${fila.nombre} ${fila.cuenta}`, texto));
  const opciones = [{ value: '', label: `Todos los estados (${filas.length})` }, ...ESTADOS.map((uno) => ({ value: uno, label: `${ESTADO[uno][0]} (${filas.filter((fila) => fila.estado === uno).length})` }))];
  const elegido = lista.find((vendedor) => vendedor.cuenta === abierto);

  return (
    <div className="modulo">
      <header className="modulo__titulo"><div><h1>Avance comercial</h1><p>Clientes con dirección confirmada y foto</p></div></header>
      <div className="avance-equipo"><span className="rejilla__dos"><strong>Todo el equipo</strong><small>{general.cumplen.toLocaleString('es-PE')} de {cuenta(general.clientes, 'cliente', 'clientes')}</small></span><Medidor {...general} /></div>
      <div className="modulo__barra">
        <Buscar valor={texto} alBuscar={setTexto} texto="Buscar vendedor…" />
        <CampoLista id="avance-estado" nombre="Filtrar por estado" value={estado} opciones={opciones} onChange={(valor) => setEstado(valor as EstadoAvance | '')} />
      </div>
      {visibles.length === 0 ? <Vacio icono="pi-chart-bar" titulo="Ningún vendedor coincide" /> : (
        <table className="rejilla tabla-avance">
          <thead><tr><th>Vendedor</th><th>Clientes listos</th><th>Avance</th><th>Estado</th><th><span className="sr-only">Abrir</span></th></tr></thead>
          <tbody>
            {visibles.map((fila) => (
              <tr key={fila.cuenta} className="rejilla__abre" onClick={() => setAbierto(fila.cuenta)}>
                <td className="rejilla__principal"><span className="rejilla__dos"><strong title={fila.nombre}>{nombreCorto(fila.nombre)}</strong><small>{fila.cargo ?? fila.cuenta}</small></span></td>
                <td data-titulo="Clientes listos"><span><b>{fila.cumplen.toLocaleString('es-PE')}</b> de {fila.clientes.toLocaleString('es-PE')}</span></td>
                <td data-titulo="Avance"><Medidor cumplen={fila.cumplen} clientes={fila.clientes} /></td>
                <td data-titulo="Estado"><span className={`marca marca--${ESTADO[fila.estado][1]}`}><i className={`pi ${ESTADO[fila.estado][2]}`} aria-hidden="true" /> {ESTADO[fila.estado][0]}</span></td>
                <td className="rejilla__abrir"><button type="button" aria-label={`Abrir a ${fila.nombre}`}><i className="pi pi-chevron-right" aria-hidden="true" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {elegido && <PanelVendedor vendedor={elegido} accesos={accesos} alCerrar={() => setAbierto(null)} />}
      {accesos.ventanas}
    </div>
  );
}
