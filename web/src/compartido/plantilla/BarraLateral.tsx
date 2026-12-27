import { type MouseEvent, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { Campana } from '../../modulos/tiempoReal/componentes/Campana';
import { estaEn, type Opcion, type Seccion } from './menu';

interface Props {
  secciones: Seccion[];
  contraida: boolean;
  alternar: () => void;
  nombre: string;
  rol: string;
  siglas: string;
  abrirCuenta: (event: MouseEvent<HTMLButtonElement>) => void;
}

/** Una opción del menú. Si tiene otras debajo, la flecha las despliega; al entrar a una de ellas queda abierta. */
function OpcionMenu({ opcion: { a, icono, texto, hijas }, contraida }: { opcion: Opcion; contraida: boolean }) {
  const { pathname } = useLocation();
  const dentro = hijas?.some((hija) => estaEn(pathname, hija.a)) ?? false;
  const [elegida, setElegida] = useState<boolean | null>(null);
  // Con el menú contraído no cabe la flecha: se ven todas
  const abierta = contraida || (elegida ?? dentro);
  const activa = estaEn(pathname, a);
  const enlace = (
    <Link to={a} className={activa ? 'active' : undefined} aria-current={activa ? 'page' : undefined} title={contraida ? texto : undefined}>
      <i className={`pi ${icono}`} aria-hidden="true" /><span className="lateral__texto">{texto}</span>
    </Link>
  );
  if (!hijas?.length) return enlace;
  return (
    <div className="lateral__grupo">
      <div className="lateral__lider">
        {enlace}
        <button type="button" className="lateral__desplegar" aria-expanded={abierta} aria-label={`${abierta ? 'Ocultar' : 'Ver'} más de ${texto}`} onClick={() => setElegida(!abierta)}><i className="pi pi-chevron-down" aria-hidden="true" /></button>
      </div>
      {abierta && <div className="lateral__hijas">{hijas.map((hija) => <OpcionMenu key={hija.a} opcion={hija} contraida={contraida} />)}</div>}
    </div>
  );
}

export function BarraLateral({ secciones, contraida, alternar, nombre, rol, siglas, abrirCuenta }: Props) {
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
            {opciones.map((opcion) => <OpcionMenu key={opcion.a} opcion={opcion} contraida={contraida} />)}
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
