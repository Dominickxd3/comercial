import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';

import { nombreCorto } from '../../../compartido/formato/nombre';
import { cuenta } from '../../../compartido/formato/fechas';
import { Buscar } from '../../../compartido/plantilla/Buscar';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { iniciales } from '../../../compartido/plantilla/menu';
import { TarjetasFiltro } from '../../../compartido/plantilla/TarjetasFiltro';
import { buscarVendedores, nombresCarteras } from '../../cartera/utilidades/carteras';
import { MenuPersona } from '../componentes/MenuPersona';
import { PanelVendedor } from '../componentes/PanelVendedor';
import { useAccesos } from '../hooks/useAccesos';
import { useVendedores } from '../hooks/useVendedores';
import './administracion.scss';

/** Una fila por vendedor, con sus carteras a la vista. */
export function EquipoPage() {
  const navegar = useNavigate();
  const { lista, error, recargar } = useVendedores();
  const accesos = useAccesos(recargar);
  const [texto, setTexto] = useState('');
  const [acceso, setAcceso] = useState('');
  const [abierto, setAbierto] = useState<string | null>(null);
  if (!lista) return error ? <ErrorCarga texto={error} reintentar={recargar} /> : <Cargando />;
  const visibles = buscarVendedores(lista, texto).filter((vendedor) => !acceso || vendedor.acceso === (acceso === 'con'));
  const carteras = new Set(lista.flatMap((vendedor) => vendedor.carteras)).size;
  const conAcceso = lista.filter((vendedor) => vendedor.acceso).length;
  const elegido = lista.find((vendedor) => vendedor.cuenta === abierto);

  return (
    <div className="modulo">
      <header className="modulo__titulo"><div><h1>Equipo comercial</h1><p>Vendedores, sus carteras y su acceso al portal</p></div>
        <Button severity="secondary" icon="pi pi-briefcase" label={`Ver ${cuenta(carteras, 'cartera', 'carteras')}`} onClick={() => navegar('/carteras')} /></header>
      <TarjetasFiltro nombre="Acceso al portal" valor={acceso} alElegir={setAcceso} opciones={[
        { valor: '', texto: 'Todo el equipo', icono: 'pi-users', total: lista.length }, { valor: 'con', texto: 'Con acceso', icono: 'pi-check', total: conAcceso },
        { valor: 'sin', texto: 'Sin acceso', icono: 'pi-lock', total: lista.length - conAcceso },
      ]} />
      <div className="modulo__barra">
        <Buscar valor={texto} alBuscar={setTexto} texto="Buscar vendedor o cartera" />
      </div>
      {visibles.length === 0 ? <Vacio icono="pi-users" titulo="Ningún vendedor coincide"><p>Prueba con otro nombre o cartera.</p></Vacio> : (
        <table className="rejilla equipo">
          <thead><tr><th>Vendedor</th><th className="rejilla__numero">Clientes</th><th>Carteras</th><th>Acceso al portal</th><th><span className="sr-only">Opciones</span></th></tr></thead>
          <tbody>
            {visibles.map((vendedor) => {
              const persona = accesos.personas?.find((una) => una.cuenta === vendedor.cuenta);
              const carterasSuyas = nombresCarteras(vendedor.suyas, texto);
              return (
                <tr key={vendedor.cuenta} className="rejilla__abre" onClick={() => setAbierto(vendedor.cuenta)}>
                  <td className="rejilla__principal"><div className="equipo__quien"><span className="siglas" aria-hidden="true">{iniciales(vendedor.nombre)}</span>
                    <span className="rejilla__dos"><button type="button" className="equipo__nombre" title={vendedor.nombre}>{nombreCorto(vendedor.nombre)}</button><small>{vendedor.cargo ?? vendedor.cuenta}</small></span></div></td>
                  <td className="rejilla__numero" data-titulo="Clientes"><b>{vendedor.clientes.toLocaleString('es-PE')}</b></td>
                  <td data-titulo="Carteras"><div className="equipo__carteras" title={carterasSuyas}><b>{vendedor.suyas.length}</b><span>{carterasSuyas || 'Sin carteras'}</span></div></td>
                  <td data-titulo="Acceso al portal"><span className={`marca marca--${vendedor.acceso ? 'listo' : 'pendiente'}`}><i className={`pi ${vendedor.acceso ? 'pi-check' : 'pi-lock'}`} aria-hidden="true" /> {vendedor.acceso ? 'Con acceso' : 'Sin acceso'}</span></td>
                  <td className="rejilla__abrir" onClick={(event) => event.stopPropagation()}><MenuPersona nombre={vendedor.nombre} opciones={persona ? accesos.opciones(persona) : [{ label: 'Dar acceso', icon: 'pi pi-plus', command: () => accesos.darAcceso(vendedor.cuenta) }]} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {elegido && <PanelVendedor vendedor={elegido} accesos={accesos} alCerrar={() => setAbierto(null)} />}
      {accesos.ventanas}
    </div>
  );
}
