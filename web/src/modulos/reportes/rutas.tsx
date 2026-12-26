import type { Modulo } from '../../App';
import { ReportesPage } from './paginas/ReportesPage';

const modulo: Modulo = { rutas: [{ path: '/reportes', element: <ReportesPage /> }], menu: { trabajo: [{ a: '/reportes', icono: 'pi-chart-line', texto: 'Reportes' }] } };
export default modulo;
