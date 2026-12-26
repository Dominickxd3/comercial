import type { MouseEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { Campana } from '../../modulos/tiempoReal/componentes/Campana';
import { estaEn, type Seccion } from './menu';

interface Props {
  secciones: Seccion[];
  contraida: boolean;
  alternar: () => void;
  nombre: string;
  rol: string;
  siglas: string;
  abrirCuenta: (event: MouseEvent<HTMLButtonElement>) => void;
}

export function BarraLateral({ secciones, contraida, alternar, nombre, rol, siglas, abrirCuenta }: Props) {
  const { pathname } = useLocation();
  const accion = contraida ? 'Abrir el menú' : 'Contraer el menú';
  return (
    <aside className={`lateral ${contraida ? 'lateral--contraida' : ''}`}>
      <div className="lateral__cabecera">
        <button type="button" className="lateral__marca" aria-label={accion} title={accion} aria-expanded={!contraida} onClick={alternar}>
          <img src="/logo_gp_240.png" alt="" width={44} height={44} />
          <span className="lateral__texto"><strong>GP Comercial</strong><small>Grupo Pecuario</small></span>
        </button>
      </div>
      <nav className="lateral__menu" aria-label="Principal">
        {secciones.map(({ titulo, opciones }) => (
          <div key={titulo} className="lateral__seccion">
            <p>{titulo}</p>
            {opciones.map(({ a, icono, texto }) => (
              <Link key={a} to={a} className={estaEn(pathname, a) ? 'active' : undefined} aria-current={estaEn(pathname, a) ? 'page' : undefined} title={contraida ? texto : undefined}>
                <i className={`pi ${icono}`} aria-hidden="true" /><span className="lateral__texto">{texto}</span>
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="lateral__pie">
      <button type="button" className="lateral__cuenta" aria-haspopup="menu" title={contraida ? nombre : undefined} onClick={abrirCuenta}>
        <span className="siglas" aria-hidden="true">{siglas}</span>
        <span className="lateral__texto"><strong title={nombre}>{nombre}</strong><small>{rol}</small></span>
        <i className="pi pi-chevron-right lateral__flechas" aria-hidden="true" />
      </button>
      <Campana className="lateral__campana" />
      </div>
    </aside>
  );
}
