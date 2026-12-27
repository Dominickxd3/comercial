import { Suspense, useRef, useState } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { Dialog } from 'primereact/dialog';
import { Menu } from 'primereact/menu';
import { Sidebar } from 'primereact/sidebar';

import { nombreCorto } from '../formato/nombre';
import { useSesion } from '../../modulos/acceso/contexto/SesionContext';
import { useSinConexion } from '../../modulos/sinConexion/contexto/SinConexionContext';
import { BarraConexion } from '../../modulos/sinConexion/componentes/BarraConexion';
import { Campana } from '../../modulos/tiempoReal/componentes/Campana';
import { TiempoRealProvider } from '../../modulos/tiempoReal/contexto/TiempoRealContext';
import { useAvisos } from '../avisos/AvisosContext';
import { fechaHora } from '../formato/fechas';
import { BarraLateral } from './BarraLateral';
import { Cargando } from './Estados';
import { aplanar, estaEn, iniciales, type Seccion } from './menu';
import './plantilla.scss';

const ROL = { VENDEDOR: 'Vendedor', SUPERVISOR: 'Supervisor', DISTRIBUCION: 'Distribución', ADMIN: 'Administrador' };
const EN_CELULAR = 4;
const CLAVE_MENU = 'gp-comercial:menu-contraido';

/** Sin preferencia guardada, en pantallas medianas empieza contraída. */
function contraidaAlInicio(): boolean {
  try {
    const guardado = localStorage.getItem(CLAVE_MENU);
    if (guardado) return guardado === '1';
  } catch { /* el navegador no permite guardar */ }
  return window.innerWidth < 1100;
}

export function Plantilla({ secciones }: { secciones: Seccion[] }) {
  const { usuario, salir } = useSesion();
  const { pendientes } = useSinConexion();
  const { preguntar } = useAvisos();
  const { pathname } = useLocation();
  const menu = useRef<Menu>(null);
  const [contraida, setContraida] = useState(contraidaAlInicio);
  const [perfil, setPerfil] = useState(false);
  const [mas, setMas] = useState(false);
  const opciones = aplanar(secciones);
  // Más de cuatro no entran al alcance del pulgar: el resto va en «Más»
  const abajo = opciones.length > EN_CELULAR ? opciones.slice(0, EN_CELULAR - 1) : opciones;
  const resto = opciones.slice(abajo.length);
  const nombre = nombreCorto(usuario?.nombre ?? '');
  const rol = usuario ? ROL[usuario.rol] : '';
  const siglas = iniciales(nombre);

  const cerrar = async () => {
    const porSubir = pendientes.length;
    const acepta = await preguntar(porSubir > 0
      ? { titulo: 'Hay registros sin subir', texto: `Quedan ${porSubir} en este equipo. No se pierden, pero se subirán recién cuando vuelvas a ingresar aquí con tu cuenta.`, accion: 'Cerrar sesión', peligro: true }
      : { titulo: '¿Cerrar sesión?', texto: 'Para volver a entrar tendrás que ingresar con tu cuenta.', accion: 'Cerrar sesión', peligro: true });
    if (acepta) await salir();
  };
  const alternar = () => {
    setContraida(!contraida);
    try { localStorage.setItem(CLAVE_MENU, contraida ? '0' : '1'); } catch { /* solo dura esta visita */ }
  };

  return (
    <TiempoRealProvider cuenta={usuario?.cuenta ?? ''}>
    <div className="portal">
      <BarraLateral secciones={secciones} contraida={contraida} alternar={alternar} nombre={nombre} rol={rol} siglas={siglas}
        abrirCuenta={(event) => menu.current?.toggle(event)} />
      <div className="portal__cuerpo">
        <header className="portal__barra">
          <Link to="/" className="portal__marca"><img src="/logo_gp_240.png" alt="" width={32} height={32} /><span>GP <strong>Comercial</strong></span></Link>
          <div className="portal__acciones"><Campana className="portal__campana" />
          <button type="button" className="portal__cuenta" aria-label="Mi cuenta" aria-haspopup="menu" onClick={(event) => menu.current?.toggle(event)}>
            <span className="siglas" aria-hidden="true">{siglas}</span>
          </button></div>
        </header>
        <BarraConexion />
        <main className="portal__contenido"><Suspense fallback={<Cargando />}><Outlet /></Suspense></main>
        <nav className="portal__inferior" aria-label="Principal">
          {abajo.map(({ a, icono, texto }) => (
            <Link key={a} to={a} className={estaEn(pathname, a) ? 'active' : undefined} aria-current={estaEn(pathname, a) ? 'page' : undefined}><i className={`pi ${icono}`} aria-hidden="true" /><span>{texto}</span></Link>
          ))}
          {resto.length > 0 && <button type="button" className={resto.some(({ a }) => estaEn(pathname, a)) ? 'active' : undefined} aria-haspopup="dialog" onClick={() => setMas(true)}><i className="pi pi-bars" aria-hidden="true" /><span>Más</span></button>}
        </nav>
      </div>
      <Sidebar visible={mas} position="bottom" onHide={() => setMas(false)} header={<strong>Más opciones</strong>} className="portal__mas">
        {resto.map(({ a, icono, texto }) => <Link key={a} to={a} className={estaEn(pathname, a) ? 'active' : undefined} onClick={() => setMas(false)}><i className={`pi ${icono}`} aria-hidden="true" /> {texto}</Link>)}
      </Sidebar>
      <Menu ref={menu} popup className={`menu-cuenta ${contraida ? 'menu-cuenta--contraida' : ''}`} model={[
        { label: 'Mi perfil', icon: 'pi pi-user', command: () => setPerfil(true) },
        { separator: true },
        { label: 'Cerrar sesión', icon: 'pi pi-sign-out', className: 'menu-cuenta__salir', command: () => void cerrar() },
      ]} />
      <Dialog header="Mi perfil" visible={perfil} onHide={() => setPerfil(false)} className="ventana" draggable={false} resizable={false} dismissableMask>
        <dl className="perfil">
          <div><dt>Nombre</dt><dd>{nombre}</dd></div>
          <div><dt>Usuario</dt><dd>{usuario?.cuenta}</dd></div>
          <div><dt>Rol</dt><dd>{rol}</dd></div>
          <div><dt>Ingreso anterior</dt><dd>{usuario?.ultimoIngreso ? fechaHora(usuario.ultimoIngreso) : 'Este es el primero'}</dd></div>
        </dl>
      </Dialog>
      <ScrollRestoration />
    </div>
    </TiempoRealProvider>
  );
}
