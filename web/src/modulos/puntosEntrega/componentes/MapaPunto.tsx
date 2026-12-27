import type { Lugar } from '../../../compartido/mapas/google-libre';
import { MapaGoogle } from '../../../compartido/mapas/MapaGoogle';
import { MapaMarcas } from '../../../compartido/mapas/MapaMarcas';
import type { Tipo } from '../../cartera/tipos/cliente';
import { letreroDe } from '../../cartera/utilidades/tipos';

export type Coordenadas = Lugar;
interface Props {
  punto: Coordenadas | null; centro: Coordenadas | null;
  /** Su color va en el ícono y su nombre, en la tarjeta. */
  cliente: { nombre: string; tipo: Tipo };
  /** Cada vez que cambia, el mapa vuelve al marcador. */
  centrado?: number;
  /** Sin él, el mapa es solo para mirar. */
  alMover?: (punto: Coordenadas) => void;
}

/** El mapa de un punto, para mirarlo o moverlo. Es el de Google insertado, que no cobra; sin internet, el libre con las zonas ya vistas. */
export function MapaPunto({ punto, centro, cliente, centrado, alMover }: Props) {
  const marcas = punto ? [{ id: 'punto', ...punto, ...letreroDe(cliente) }] : [];
  return (
    <div className="mapa-punto">
      {navigator.onLine
        ? <MapaGoogle marcas={marcas} inicio={centro} centrado={centrado} alMover={alMover} conUbicacion={alMover !== undefined} />
        : <MapaMarcas marcas={marcas.map((marca) => ({ ...marca, pin: true }))} inicio={centro} centrado={centrado} alMover={alMover} />}
    </div>
  );
}
