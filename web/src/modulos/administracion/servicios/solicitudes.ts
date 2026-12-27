import { api } from '../../../compartido/api/api';

export interface Solicitud { cuenta: string; nombre: string; fecha: string; navegador: string | null; google: boolean; cargo: string | null; carteras: number; trabajadorId: number | null;
  /** Trabajador vigente del ERP: se acepta con un toque, como vendedor. */
  directa: boolean }

export const pedirSolicitudes = async (): Promise<Solicitud[]> => (await api<{ solicitudes: Solicitud[] }>('/administracion/solicitudes')).solicitudes;

/** Entra como vendedor, el rol con menos alcance, y ve las carteras que tiene marcadas en el ERP. */
export const aceptar = ({ cuenta, trabajadorId }: Solicitud): Promise<unknown> =>
  api('/administracion/usuarios', { metodo: 'POST', cuerpo: { cuenta, nombre: null, rol: 'VENDEDOR', carteras: [], trabajadorId, sinTrabajador: false } });

export const rechazar = (cuenta: string): Promise<unknown> => api('/administracion/solicitudes/rechazar', { metodo: 'POST', cuerpo: { cuenta } });
