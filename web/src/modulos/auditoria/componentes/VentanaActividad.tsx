import { useDatos } from '../../../compartido/api/useDatos';
import { Cargando, ErrorCarga } from '../../../compartido/plantilla/Estados';
import { VentanaFlotante } from '../../../compartido/plantilla/VentanaFlotante';
import type { Actividad } from '../utilidades/eventos';
import { ContenidoActividad } from './DetalleActividad';

/** El detalle de Auditoría desde la ficha del cliente, que se oculta mientras tanto y vuelve igual al cerrar. Solo para el administrador. */
export function VentanaActividad({ cambio, alCerrar }: { cambio: string; alCerrar: () => void }) {
  const { datos, error, recargar } = useDatos<Actividad>(`/administracion/actividad/cambios/${cambio}`);
  return (
    <VentanaFlotante alCerrar={alCerrar} titulo={<span className="actividad__titulo">Detalle de actividad</span>}>
      {error && !datos && <ErrorCarga texto={error} reintentar={recargar} />}
      {!error && !datos && <Cargando texto="Abriendo el detalle…" />}
      {datos && <ContenidoActividad actividad={datos} />}
    </VentanaFlotante>
  );
}
