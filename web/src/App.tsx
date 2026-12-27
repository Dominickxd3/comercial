import { lazy, Suspense, useEffect, useState } from 'react';
import { createBrowserRouter, Navigate, type RouteObject, RouterProvider } from 'react-router-dom';

import { AvisosProvider } from './compartido/avisos/AvisosContext';
import { Cargando, ErrorCarga } from './compartido/plantilla/Estados';
import { armarMenu, type MenuExtra } from './compartido/plantilla/menu';
import { Plantilla } from './compartido/plantilla/Plantilla';
import { PantallaCarga } from './modulos/acceso/componentes/PantallaCarga';
import { type Rol, SesionProvider, type Usuario, useSesion } from './modulos/acceso/contexto/SesionContext';
import { IngresoPage } from './modulos/acceso/paginas/IngresoPage';
import { primerNombre } from './modulos/acceso/utilidades/nombre';
import { InicioPage } from './modulos/inicio/paginas/InicioPage';
import { SinConexionProvider } from './modulos/sinConexion/contexto/SinConexionContext';

/** El inicio abre primero; lo demás se descarga justo después, sin esperar a que se pida, y queda para usarlo sin conexión. */
const PANTALLAS = {
  carteras: () => import('./modulos/cartera/paginas/CarterasPage'), cliente: () => import('./modulos/cartera/paginas/ClientePage'),
  clientes: () => import('./modulos/cartera/paginas/ClientesPage'), mapa: () => import('./modulos/cartera/paginas/MapaPage'),
};
const CarterasPage = lazy(() => PANTALLAS.carteras().then((uno) => ({ default: uno.CarterasPage })));
const ClientePage = lazy(() => PANTALLAS.cliente().then((uno) => ({ default: uno.ClientePage })));
const ClientesPage = lazy(() => PANTALLAS.clientes().then((uno) => ({ default: uno.ClientesPage })));
const MapaPage = lazy(() => PANTALLAS.mapa().then((uno) => ({ default: uno.MapaPage })));
const ADELANTO_MS = 800;

export interface Modulo { rutas: RouteObject[]; menu: MenuExtra }
const MAPA: Modulo = { rutas: [{ path: '/mapa', element: <MapaPage /> }], menu: { trabajo: [{ a: '/mapa', icono: 'pi-map', texto: 'Mapa' }] } };

/**
 * Las pantallas se descargan solo para quien tiene permiso: un vendedor nunca recibe las de administración ni sus direcciones, y
 * escribir una lo lleva al inicio, igual que cualquier otra que no exista. La protección de los datos no es esta: es la API.
 */
async function modulosDe(rol: Rol, permisos: string[]): Promise<Modulo[]> {
  const [administracion, revision, reportes] = await Promise.all([
    rol === 'ADMIN' ? import('./modulos/administracion/rutas') : null, permisos.includes('REVISION') ? import('./modulos/revision/rutas') : null, permisos.includes('REPORTES') ? import('./modulos/reportes/rutas') : null]);
  return [administracion?.default, permisos.includes('MAPA') ? MAPA : null, revision?.default, reportes?.default].filter((modulo) => modulo != null);
}

function PantallaFallida() {
  return <ErrorCarga texto="Esta pantalla no se pudo abrir. Vuelve a intentarlo; si sigue igual, avisa a Sistemas." reintentar={() => window.location.reload()} />;
}

/** Solo al ingresar: el saludo no llega a parpadear. Con la sesión ya abierta se entra apenas está listo. */
const SALUDO_MS = 350;

type Router = ReturnType<typeof createBrowserRouter>;
function crearRouter(modulos: Modulo[]): Router {
  return createBrowserRouter([{
    element: <Plantilla secciones={armarMenu(modulos.map(({ menu }) => menu))} />,
    errorElement: <PantallaFallida />,
    // Si falla una pantalla, el menú sigue ahí para ir a otra
    children: [{
      errorElement: <PantallaFallida />,
      children: [
        ...modulos.flatMap(({ rutas }) => rutas),
        { path: '/', element: <InicioPage /> },
        { path: '/carteras', element: <CarterasPage /> },
        { path: '/clientes', element: <ClientesPage /> },
        { path: '/clientes/:cliente', element: <ClientePage /> },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    }],
  }]);
}

function Pantallas({ usuario: { rol, permisos } }: { usuario: Usuario }) {
  const suyos = permisos.join();
  const { abrir, recienIngreso } = useSesion();
  const [router, setRouter] = useState<Router | null>(null);
  const [falla, setFalla] = useState(false);
  const [vuelta, setVuelta] = useState(0);
  useEffect(() => {
    let vigente = true;
    let creado: Router | null = null;
    modulosDe(rol, suyos.split(',')).then((modulos) => { if (vigente) setRouter(creado = crearRouter(modulos)); }).catch(() => { if (vigente) setFalla(true); });
    return () => { vigente = false; creado?.dispose(); };
  }, [rol, suyos, vuelta]);
  const listo = falla || router !== null;
  const [inicio] = useState(Date.now);
  useEffect(() => {
    if (!listo) return undefined;
    const reloj = window.setTimeout(abrir, falla || !recienIngreso ? 0 : Math.max(0, inicio + SALUDO_MS - Date.now()));
    return () => window.clearTimeout(reloj);
  }, [listo, falla, inicio, abrir, recienIngreso]);
  useEffect(() => {
    if (!router) return undefined;
    // Si falla no importa: se vuelve a pedir al abrir la pantalla
    const reloj = window.setTimeout(() => { for (const traer of Object.values(PANTALLAS)) traer().catch(() => undefined); }, ADELANTO_MS);
    return () => window.clearTimeout(reloj);
  }, [router]);
  if (falla) return <ErrorCarga texto="No se pudo abrir el portal. Revisa tu conexión." reintentar={() => { setFalla(false); setVuelta(vuelta + 1); }} />;
  return router ? <Suspense fallback={<Cargando />}><RouterProvider router={router} /></Suspense> : <Cargando texto="Abriendo el portal…" />;
}

function Portal() {
  const { cargando, usuario, abierto } = useSesion();
  return (
    <>
      {!cargando && !usuario && <IngresoPage />}
      {usuario && <SinConexionProvider key={usuario.cuenta} cuenta={usuario.cuenta} rol={usuario.rol}><Pantallas usuario={usuario} /></SinConexionProvider>}
      <PantallaCarga visible={cargando || (usuario !== null && !abierto)} nombre={usuario ? primerNombre(usuario.nombre) : ''} />
    </>
  );
}

export default function App() {
  return <AvisosProvider><SesionProvider><Portal /></SesionProvider></AvisosProvider>;
}
