import { Suspense, useEffect, useState } from 'react';
import { createBrowserRouter, Navigate, type RouteObject, RouterProvider } from 'react-router-dom';

import { AvisosProvider } from './compartido/avisos/AvisosContext';
import { Cargando, ErrorCarga } from './compartido/plantilla/Estados';
import { armarMenu, type MenuExtra } from './compartido/plantilla/menu';
import { Plantilla } from './compartido/plantilla/Plantilla';
import { type Rol, SesionProvider, useSesion } from './modulos/acceso/contexto/SesionContext';
import { IngresoPage } from './modulos/acceso/paginas/IngresoPage';
import { CarterasPage } from './modulos/cartera/paginas/CarterasPage';
import { ClientePage } from './modulos/cartera/paginas/ClientePage';
import { ClientesPage } from './modulos/cartera/paginas/ClientesPage';
import { MapaPage } from './modulos/cartera/paginas/MapaPage';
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

type Router = ReturnType<typeof createBrowserRouter>;
function crearRouter(modulos: Modulo[]): Router {
  const extras = modulos.flatMap(({ rutas }) => rutas);
  return createBrowserRouter([{
    element: <Plantilla secciones={armarMenu(modulos.map(({ menu }) => menu))} />,
    errorElement: <PantallaFallida />,
    // Si falla una pantalla, el menú sigue ahí para ir a otra
    children: [{
      errorElement: <PantallaFallida />,
      children: [
        ...extras,
        ...(extras.some(({ path }) => path === '/') ? [{ path: '/carteras', element: <CarterasPage /> }] : [{ path: '/', element: <CarterasPage /> }]),
        { path: '/clientes', element: <ClientesPage /> },
        { path: '/clientes/:cliente', element: <ClientePage /> },
        { path: '/mapa', element: <MapaPage /> },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    }],
  }]);
}

function Pantallas({ rol }: { rol: Rol }) {
  const [router, setRouter] = useState<Router | null>(null);
  const [falla, setFalla] = useState(false);
  const [vuelta, setVuelta] = useState(0);
  useEffect(() => {
    let vigente = true;
    let creado: Router | null = null;
    modulosDe(rol).then((modulos) => { if (vigente) setRouter(creado = crearRouter(modulos)); }).catch(() => { if (vigente) setFalla(true); });
    return () => { vigente = false; creado?.dispose(); };
  }, [rol, vuelta]);
  if (falla) return <ErrorCarga texto="No se pudo abrir el portal. Revisa tu conexión." reintentar={() => { setFalla(false); setVuelta(vuelta + 1); }} />;
  return router ? <Suspense fallback={<Cargando />}><RouterProvider router={router} /></Suspense> : <Cargando texto="Abriendo el portal…" />;
}

function Portal() {
  const { cargando, usuario } = useSesion();
  if (cargando) return <Cargando texto="Abriendo el portal…" />;
  if (!usuario) return <IngresoPage />;
  return <SinConexionProvider key={usuario.cuenta} cuenta={usuario.cuenta} rol={usuario.rol}><Pantallas rol={usuario.rol} /></SinConexionProvider>;
}

export default function App() {
  return <AvisosProvider><SesionProvider><Portal /></SesionProvider></AvisosProvider>;
}
