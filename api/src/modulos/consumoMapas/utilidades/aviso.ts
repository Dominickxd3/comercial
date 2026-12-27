import type { Servicio } from '../tipos/consumo';
import type { Fila } from './resumir';

/** DIA: se acabó por hoy. MES: pasó lo gratis del mes. POCO y POCO_MES: ya se usó el 80 %. */
export interface AvisoConsumo { nivel: 'DIA' | 'MES' | 'POCO' | 'POCO_MES'; servicio: Servicio; usado: number; tope: number }
const POCO = 0.8;

/** Lo más urgente que hay que saber del consumo; null = todo bien. */
export function avisoDe(filas: Fila[], limiteDiario: number): AvisoConsumo | null {
  const primero = (nivel: AvisoConsumo['nivel'], cumple: (fila: Fila) => boolean): AvisoConsumo | null => {
    const deMes = nivel.endsWith('MES');
    const fila = filas.filter(cumple).sort((a, b) => (deMes ? b.mes / b.gratisMes - a.mes / a.gratisMes : b.hoy - a.hoy))[0];
    return fila ? { nivel, servicio: fila.servicio, usado: deMes ? fila.mes : fila.hoy, tope: deMes ? fila.gratisMes : limiteDiario } : null;
  };
  return primero('MES', ({ mes, gratisMes }) => mes >= gratisMes) ?? primero('DIA', ({ hoy, rechazadas }) => hoy >= limiteDiario || rechazadas > 0)
    ?? primero('POCO_MES', ({ mes, gratisMes }) => mes >= gratisMes * POCO) ?? primero('POCO', ({ hoy }) => hoy >= limiteDiario * POCO);
}
