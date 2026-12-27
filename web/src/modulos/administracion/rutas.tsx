import { Navigate } from 'react-router-dom';

import type { Modulo } from '../../App';
import { AuditoriaPage } from '../auditoria/paginas/AuditoriaPage';
import { AvancePage } from './paginas/AvancePage';
import { ConsumoMapasPage } from './paginas/ConsumoMapasPage';
import { EquipoPage } from './paginas/EquipoPage';
import { PermisosPage } from './paginas/PermisosPage';
import { PersonasPage } from './paginas/PersonasPage';
import { SincronizacionPage } from './paginas/SincronizacionPage';

const modulo: Modulo = {
  rutas: [
    { path: '/equipo', element: <EquipoPage /> }, { path: '/avance', element: <AvancePage /> }, { path: '/usuarios', element: <PersonasPage /> },
    { path: '/seguridad', element: <Navigate to="/auditoria" replace /> }, { path: '/auditoria', element: <AuditoriaPage /> }, { path: '/sincronizacion', element: <SincronizacionPage /> },
    { path: '/permisos', element: <PermisosPage /> }, { path: '/consumo-mapas', element: <ConsumoMapasPage /> },
  ],
  menu: {
    equipo: { a: '/equipo', icono: 'pi-briefcase', texto: 'Equipo' },
    administracion: [
      { a: '/avance', icono: 'pi-chart-bar', texto: 'Avance comercial' }, { a: '/sincronizacion', icono: 'pi-sync', texto: 'Sincronización ERP' },
      { a: '/consumo-mapas', icono: 'pi-gauge', texto: 'Consumo de mapas' },
    ],
    seguridad: [{ a: '/usuarios', icono: 'pi-id-card', texto: 'Usuarios y accesos', hijas: [{ a: '/permisos', icono: 'pi-lock-open', texto: 'Permisos' }, { a: '/auditoria', icono: 'pi-shield', texto: 'Seguridad y auditoría' }] }],
  },
};
export default modulo;
