import type { Modulo } from '../../App';
import { AuditoriaPage } from '../auditoria/paginas/AuditoriaPage';
import { AvancePage } from './paginas/AvancePage';
import { EquipoPage } from './paginas/EquipoPage';
import { PersonasPage } from './paginas/PersonasPage';
import { SeguridadPage } from './paginas/SeguridadPage';
import { SincronizacionPage } from './paginas/SincronizacionPage';

const modulo: Modulo = {
  rutas: [
    { path: '/', element: <EquipoPage /> }, { path: '/avance', element: <AvancePage /> }, { path: '/usuarios', element: <PersonasPage /> },
    { path: '/seguridad', element: <SeguridadPage /> }, { path: '/auditoria', element: <AuditoriaPage /> }, { path: '/sincronizacion', element: <SincronizacionPage /> },
  ],
  menu: {
    inicio: { a: '/', icono: 'pi-briefcase', texto: 'Equipo' },
    administracion: [
      { a: '/avance', icono: 'pi-chart-bar', texto: 'Avance comercial' }, { a: '/usuarios', icono: 'pi-id-card', texto: 'Usuarios y accesos' }, { a: '/seguridad', icono: 'pi-shield', texto: 'Seguridad' },
      { a: '/auditoria', icono: 'pi-history', texto: 'Auditoría' }, { a: '/sincronizacion', icono: 'pi-sync', texto: 'Sincronización ERP' },
    ],
  },
};
export default modulo;
