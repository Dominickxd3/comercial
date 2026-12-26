import { useState } from 'react';
import { Link } from 'react-router-dom';
import { InputText } from 'primereact/inputtext';
import { Skeleton } from 'primereact/skeleton';

import { escribir } from '../../../compartido/formulario/escribir';
import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta } from '../../../compartido/formato/fechas';
import { ErrorCarga, Vacio } from '../../../compartido/plantilla/Estados';
import { useSesion } from '../../acceso/contexto/SesionContext';
import { FilaCartera } from '../componentes/FilaCartera';
import type { Cartera } from '../tipos/cliente';
import { buscarCarteras } from '../utilidades/carteras';
import './clientes.scss';

export function CarterasPage() {
  const rol = useSesion().usuario?.rol;
  const [texto, setTexto] = useState('');
  const { datos, error, cargando, recargar } = useDatos<{ carteras: Cartera[] }>('/carteras');
  const carteras = datos?.carteras ?? [];
  const visibles = buscarCarteras(carteras, texto);
  const suma = (campo: 'clientes' | 'completos' | 'nuevos') => carteras.reduce((total, cartera) => total + cartera[campo], 0);
  const [clientes, completos] = [suma('clientes'), suma('completos')];

  return (
    <div className="clientes">
      <header className="clientes__titulo">
        <div>
          {rol === 'ADMIN' && <Link to="/equipo" className="clientes__volver"><i className="pi pi-arrow-left" aria-hidden="true" /> Equipo comercial</Link>}
          <h1>{rol === 'VENDEDOR' ? 'Mis carteras' : 'Carteras'}</h1>
          {datos && carteras.length > 0 && (
            <p>{cuenta(carteras.filter(({ nombre }) => nombre).length, 'cartera', 'carteras')} · <Link to="/clientes" className="clientes__enlace">Ver {cuenta(clientes, 'cliente', 'clientes')}</Link></p>
          )}
        </div>
      </header>
      {carteras.length > 0 && (
        <div className="indicadores">
          {([['Clientes', clientes, 'todos'], ['Completos', completos, 'completos'], ['Por completar', clientes - completos, 'pendientes'], ['Nuevos', suma('nuevos'), 'nuevos']] as const).map(([nombre, valor, filtro]) => (
            <Link key={filtro} to="/clientes" state={{ filtros: { filtro } }} className="indicador"><span>{nombre}</span><strong>{valor.toLocaleString('es-PE')}</strong></Link>
          ))}
        </div>
      )}
      {carteras.length > 8 && (
        <div className="clientes__buscar">
          <i className="pi pi-search" aria-hidden="true" />
          <InputText type="search" value={texto} {...escribir('texto', setTexto)} placeholder="Buscar cartera por nombre o código" aria-label="Buscar cartera" maxLength={100} />
        </div>
      )}
      {error && !datos && <ErrorCarga texto={error} reintentar={recargar} />}
      {cargando && <div className="clientes__lista" role="status" aria-label="Cargando carteras">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} height="68px" />)}</div>}
      {datos && carteras.length === 0 && <Vacio icono="pi-briefcase" titulo="Todavía no tienes carteras"><p>Pide a un administrador que te asigne tu cartera.</p></Vacio>}
      {carteras.length > 0 && visibles.length === 0 && <Vacio icono="pi-briefcase" titulo="Ninguna cartera coincide"><p>Prueba con otro nombre o código.</p></Vacio>}
      <ul className="clientes__lista clientes__lista--carteras">{visibles.map((cartera) => <FilaCartera key={cartera.codigo} cartera={cartera} />)}</ul>
    </div>
  );
}
