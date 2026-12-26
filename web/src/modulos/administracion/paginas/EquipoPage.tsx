import { useState } from 'react';
import { Link } from 'react-router-dom';

import { cuenta } from '../../../compartido/formato/fechas';
import { Buscar } from '../../../compartido/plantilla/Buscar';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { Cargando, ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { iniciales } from '../../../compartido/plantilla/menu';
import { buscarVendedores } from '../../cartera/utilidades/carteras';
import { MenuPersona } from '../componentes/MenuPersona';
import { PanelVendedor } from '../componentes/PanelVendedor';
import { useAccesos } from '../hooks/useAccesos';
import { useVendedores } from '../hooks/useVendedores';
import './administracion.scss';

/** Inicio del administrador: una tarjeta por vendedor. */
export function EquipoPage() {
  const { lista, error, recargar } = useVendedores();
  const accesos = useAccesos(recargar);
  const [texto, setTexto] = useState('');
  const [acceso, setAcceso] = useState('');
  const [abierto, setAbierto] = useState<string | null>(null);
  if (!lista) return error ? <ErrorCarga texto={error} reintentar={recargar} /> : <Cargando />;
  const visibles = buscarVendedores(lista, texto).filter((vendedor) => !acceso || vendedor.acceso === (acceso === 'con'));
  const carteras = new Set(lista.flatMap((vendedor) => vendedor.carteras)).size;
  const elegido = lista.find((vendedor) => vendedor.cuenta === abierto);

  return (
    <div className="modulo">
      <header className="modulo__titulo"><div><h1>Equipo comercial</h1><p>{cuenta(lista.length, 'vendedor', 'vendedores')} · <Link to="/carteras" className="tabla__enlace">{cuenta(carteras, 'cartera', 'carteras')}</Link></p></div></header>
      <div className="modulo__barra">
        <Buscar valor={texto} alBuscar={setTexto} texto="Buscar vendedor o cartera" />
        <Elegir value={acceso} nombre="Acceso al portal" onChange={(value) => setAcceso(value)} options={[{ value: '', label: 'Todo el equipo' }, { value: 'con', label: 'Con acceso' }, { value: 'sin', label: 'Sin acceso' }]} />
      </div>
      {visibles.length === 0 ? <Vacio icono="pi-users" titulo="Ningún vendedor coincide"><p>Prueba con otro nombre o cartera.</p></Vacio> : (
        <ul className="equipo">
          {visibles.map((vendedor) => {
            const persona = accesos.personas?.find((una) => una.cuenta === vendedor.cuenta);
            return (
              <li key={vendedor.cuenta} className="tarjeta" onClick={() => setAbierto(vendedor.cuenta)}>
                <div className="tarjeta__alto"><span className="siglas" aria-hidden="true">{iniciales(vendedor.nombre)}</span>
                  <MenuPersona nombre={vendedor.nombre} opciones={persona ? accesos.opciones(persona) : [{ label: 'Dar acceso', icon: 'pi pi-plus', command: () => accesos.darAcceso(vendedor.cuenta) }]} /></div>
                <button type="button" className="tarjeta__nombre" title={vendedor.nombre}>{vendedor.nombre}</button>
                <small>{vendedor.cargo ?? vendedor.cuenta}</small>
                <dl><div><dt>Clientes</dt><dd>{vendedor.clientes.toLocaleString('es-PE')}</dd></div><div><dt>Carteras</dt><dd>{vendedor.suyas.length}</dd></div></dl>
                <div className="tarjeta__pie"><span className={`marca marca--${vendedor.acceso ? 'listo' : 'pendiente'}`}><i className={`pi ${vendedor.acceso ? 'pi-check' : 'pi-lock'}`} aria-hidden="true" /> {vendedor.acceso ? 'Con acceso' : 'Sin acceso'}</span><i className="pi pi-arrow-up-right" aria-hidden="true" /></div>
              </li>
            );
          })}
        </ul>
      )}
      {elegido && <PanelVendedor vendedor={elegido} accesos={accesos} alCerrar={() => setAbierto(null)} />}
      {accesos.ventanas}
    </div>
  );
}
