import { useMemo, useState } from 'react';

import { nombreCorto } from '../../../compartido/formato/nombre';
import { cuenta } from '../../../compartido/formato/fechas';
import { Buscar } from '../../../compartido/plantilla/Buscar';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { contiene } from '../../cartera/utilidades/carteras';
import { PanelVendedor } from '../componentes/PanelVendedor';
import { useAccesos } from '../hooks/useAccesos';
import { useVendedores } from '../hooks/useVendedores';
import { avanceDe, avanceGeneral, type EstadoAvance } from '../utilidades/avance';
import './administracion.scss';

const ESTADOS: { value: EstadoAvance | ''; label: string }[] = [{ value: '', label: 'Todos los estados' }, { value: 'AL_DIA', label: 'Al día' }, { value: 'EN_PROCESO', label: 'En proceso' }, { value: 'SIN_EMPEZAR', label: 'Sin empezar' }, { value: 'SIN_ACCESO', label: 'Sin acceso' }];

export function AvancePage() {
  const { lista, error, recargar } = useVendedores();
  const accesos = useAccesos(recargar);
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState<EstadoAvance | ''>('');
  const [abierto, setAbierto] = useState<string | null>(null);
  const carteras = accesos.carteras;
  const filas = useMemo(() => (lista && carteras ? avanceDe(lista, carteras) : null), [lista, carteras]);
  if (!lista || !filas || !carteras) return error ?? accesos.error ? <ErrorCarga texto={(error ?? accesos.error)!} reintentar={() => { recargar(); accesos.recargar(); }} /> : <Cargando />;
  const conAcceso = lista.filter(({ acceso }) => acceso).length;
  const visibles = filas.filter((fila) => (!estado || fila.estado === estado) && contiene(`${fila.nombre} ${fila.cuenta}`, texto));
  const elegido = lista.find((vendedor) => vendedor.cuenta === abierto);

  return (
    <div className="modulo">
      <header className="modulo__titulo"><div><h1>Avance comercial</h1><p>Avanza el cliente que ya tiene su dirección confirmada en el mapa y su foto. Una cartera compartida cuenta para todos los que la tienen.</p></div></header>
      <div className="indicadores">
        <div className="indicador"><span>Vendedores</span><strong>{lista.length}</strong></div>
        <div className="indicador"><span>Con acceso</span><strong>{conAcceso}</strong></div>
        <div className="indicador"><span>Sin acceso</span><strong>{lista.length - conAcceso}</strong></div>
        <div className="indicador"><span>Avance general</span><strong>{avanceGeneral(lista, carteras)} %</strong></div>
      </div>
      <div className="modulo__barra">
        <Buscar valor={texto} alBuscar={setTexto} texto="Buscar vendedor…" />
        <Elegir value={estado} nombre="Estado" onChange={(value) => setEstado(value as EstadoAvance | '')} options={ESTADOS} />
      </div>
      {visibles.length === 0 ? <Vacio icono="pi-chart-bar" titulo="Ningún vendedor coincide" /> : (
        <table className="rejilla">
          <thead><tr><th>Vendedor</th><th className="rejilla__numero">Cartera</th><th>Avance</th><th>Acceso</th><th><span className="sr-only">Abrir</span></th></tr></thead>
          <tbody>
            {visibles.map((fila) => (
              <tr key={fila.cuenta} className="rejilla__abre" onClick={() => setAbierto(fila.cuenta)}>
                <td className="rejilla__principal"><span className="rejilla__dos"><strong title={fila.nombre}>{nombreCorto(fila.nombre)}</strong><small>{fila.cargo ?? fila.cuenta}{fila.registrados > 0 && ` · terminó ${cuenta(fila.registrados, 'cliente', 'clientes')}`}</small></span></td>
                <td data-titulo="Cartera" className="rejilla__numero" title={cuenta(fila.carteras, 'cartera', 'carteras')}>{cuenta(fila.clientes, 'cliente', 'clientes')}</td>
                <td data-titulo="Avance"><span className="barra-avance" title={`${fila.cumplen} de ${fila.clientes}`}><span>{fila.porcentaje} %</span><progress max={100} value={fila.porcentaje} aria-label={`Avance de ${fila.nombre}`} /></span></td>
                <td data-titulo="Acceso"><span className={`marca marca--${fila.acceso ? 'listo' : 'pendiente'}`}><i className={`pi ${fila.acceso ? 'pi-check' : 'pi-lock'}`} aria-hidden="true" /> {fila.acceso ? 'Con acceso' : 'Sin acceso'}</span></td>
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
