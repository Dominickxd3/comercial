import { Navigate } from 'react-router-dom';

import type { Modulo } from '../../App';
import { AuditoriaPage } from '../auditoria/paginas/AuditoriaPage';
import { AvancePage } from './paginas/AvancePage';
import { EquipoPage } from './paginas/EquipoPage';
import { PersonasPage } from './paginas/PersonasPage';
import { SincronizacionPage } from './paginas/SincronizacionPage';

const modulo: Modulo = {
  rutas: [
    { path: '/equipo', element: <EquipoPage /> }, { path: '/avance', element: <AvancePage /> }, { path: '/usuarios', element: <PersonasPage /> },
    { path: '/seguridad', element: <Navigate to="/auditoria" replace /> }, { path: '/auditoria', element: <AuditoriaPage /> }, { path: '/sincronizacion', element: <SincronizacionPage /> },
  ],
  menu: {
    equipo: { a: '/equipo', icono: 'pi-briefcase', texto: 'Equipo' },
    administracion: [
      { a: '/avance', icono: 'pi-chart-bar', texto: 'Avance comercial' }, { a: '/usuarios', icono: 'pi-id-card', texto: 'Usuarios y accesos' },
      { a: '/auditoria', icono: 'pi-shield', texto: 'Seguridad y auditoría' }, { a: '/sincronizacion', icono: 'pi-sync', texto: 'Sincronización ERP' },
    ],
  },
};
export default modulo;
