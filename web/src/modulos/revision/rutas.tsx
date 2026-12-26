import type { Modulo } from '../../App';
import { BandejaPage } from './paginas/BandejaPage';

const modulo: Modulo = { rutas: [{ path: '/revision', element: <BandejaPage /> }], menu: { trabajo: [{ a: '/revision', icono: 'pi-inbox', texto: 'Revisión' }] } };
export default modulo;
