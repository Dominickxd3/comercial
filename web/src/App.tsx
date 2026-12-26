import { Suspense, useEffect, useState } from 'react';
import { createBrowserRouter, Navigate, type RouteObject, RouterProvider } from 'react-router-dom';

import { AvisosProvider } from './compartido/avisos/AvisosContext';
import { Cargando, ErrorCarga } from './compartido/plantilla/Estados';
import { armarMenu, type MenuExtra } from './compartido/plantilla/menu';
import { Plantilla } from './compartido/plantilla/Plantilla';
import { PantallaCarga } from './modulos/acceso/componentes/PantallaCarga';
import { type Rol, SesionProvider, useSesion } from './modulos/acceso/contexto/SesionContext';
import { IngresoPage } from './modulos/acceso/paginas/IngresoPage';
import { primerNombre } from './modulos/acceso/utilidades/nombre';
import { CarterasPage } from './modulos/cartera/paginas/CarterasPage';
import { ClientePage } from './modulos/cartera/paginas/ClientePage';
import { ClientesPage } from './modulos/cartera/paginas/ClientesPage';
import { MapaPage } from './modulos/cartera/paginas/MapaPage';
import { InicioPage } from './modulos/inicio/paginas/InicioPage';
import { SinConexionProvider } from './modulos/sinConexion/contexto/SinConexionContext';

export interface Modulo { rutas: RouteObject[]; menu: MenuExtra }

/**
 * Las pantallas de cada rol se descargan solo para ese rol: un vendedor nunca recibe las de administración ni sus direcciones, y
 * escribir una lo lleva al inicio, igual que cualquier otra que no exista. La protección de los datos no es esta: es la API.
 */
async function modulosDe(rol: Rol): Promise<Modulo[]> {
  if (rol === 'VENDEDOR') return [];
  const revision = await import('./modulos/revision/rutas');
  if (rol === 'DISTRIBUCION') return [revision.default];
  const reportes = await import('./modulos/reportes/rutas');
  return rol === 'ADMIN' ? [(await import('./modulos/administracion/rutas')).default, revision.default, reportes.default] : [revision.default, reportes.default];
}

function PantallaFallida() {
  return <ErrorCarga texto="Esta pantalla no se pudo abrir. Vuelve a intentarlo; si sigue igual, avisa a Sistemas." reintentar={() => window.location.reload()} />;
}

/** Si el portal abre al instante, la pantalla de carga no llega a parpadear. */
const CARGA_MINIMA_MS = 600;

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
        { path: '/mapa', element: <MapaPage /> },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    }],
  }]);
}

function Pantallas({ rol }: { rol: Rol }) {
  const { abrir } = useSesion();
  const [router, setRouter] = useState<Router | null>(null);
  const [falla, setFalla] = useState(false);
  const [vuelta, setVuelta] = useState(0);
  useEffect(() => {
    let vigente = true;
    let creado: Router | null = null;
    modulosDe(rol).then((modulos) => { if (vigente) setRouter(creado = crearRouter(modulos)); }).catch(() => { if (vigente) setFalla(true); });
    return () => { vigente = false; creado?.dispose(); };
  }, [rol, vuelta]);
  const listo = falla || router !== null;
  const [inicio] = useState(Date.now);
  useEffect(() => {
    if (!listo) return undefined;
    const reloj = window.setTimeout(abrir, falla ? 0 : Math.max(0, inicio + CARGA_MINIMA_MS - Date.now()));
    return () => window.clearTimeout(reloj);
  }, [listo, falla, inicio, abrir]);
  if (falla) return <ErrorCarga texto="No se pudo abrir el portal. Revisa tu conexión." reintentar={() => { setFalla(false); setVuelta(vuelta + 1); }} />;
  return router ? <Suspense fallback={<Cargando />}><RouterProvider router={router} /></Suspense> : <Cargando texto="Abriendo el portal…" />;
}

function Portal() {
  const { cargando, usuario, abierto } = useSesion();
  return (
    <>
      {!cargando && !usuario && <IngresoPage />}
      {usuario && <SinConexionProvider key={usuario.cuenta} cuenta={usuario.cuenta} rol={usuario.rol}><Pantallas rol={usuario.rol} /></SinConexionProvider>}
      <PantallaCarga visible={cargando || (usuario !== null && !abierto)} nombre={usuario ? primerNombre(usuario.nombre) : ''} />
    </>
  );
}

export default function App() {
  return <AvisosProvider><SesionProvider><Portal /></SesionProvider></AvisosProvider>;
}
