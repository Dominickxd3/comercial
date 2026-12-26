import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';

import { Cargando, ErrorCarga } from '../../../compartido/plantilla/Estados';
import { VentanaFlotante } from '../../../compartido/plantilla/VentanaFlotante';
import { useSesion } from '../../acceso/contexto/SesionContext';
import { useFichaCliente } from '../hooks/useFichaCliente';
import { TIPO } from '../utilidades/pendientes';
import { situacion } from '../utilidades/situacion';
import { FichaRevision } from './FichaRevision';
import '../../puntosEntrega/componentes/paneles.scss';
import '../../contactos/componentes/contactos.scss';
import '../paginas/cliente.scss';

interface Props { id: number; alCerrar: () => void; alCambiar?: () => void; alVerTerceros?: (id: number) => void }

/** Ficha del cliente sin salir de la lista. Para registrar o corregir se abre completa. */
export function PanelCliente({ id, alCerrar, alCambiar, alVerTerceros }: Props) {
  const { usuario } = useSesion();
  const navegar = useNavigate();
  const { ruta, version, datos, error, recargar } = useFichaCliente(String(id));
  const revisor = usuario?.rol !== 'VENDEDOR';
  const puedeEditar = usuario?.rol !== 'DISTRIBUCION';
  const marca = datos && situacion(datos.cliente, datos.puntos, revisor);
  return (
    <VentanaFlotante ancho="grande" alCerrar={alCerrar} titulo={(
      <>
        <strong>{datos?.cliente.nombre ?? 'Cliente'}</strong>
        <small>{datos ? [String(id).padStart(6, '0'), TIPO[datos.cliente.tipo], datos.cliente.cartera ?? 'Sin cartera'].join(' · ') : 'Abriendo…'}</small>
      </>
    )}>
      {error && !datos && <ErrorCarga texto={error} reintentar={recargar} />}
      {!error && !datos && <Cargando texto="Abriendo el cliente…" />}
      {datos && marca && (
        <div className="ficha">
          <div className="panel-cliente__acciones">
            <span className={`marca marca--${marca.tono}`}>{marca.texto}</span>
            {datos.cliente.tipo === 'PRINCIPAL' && alVerTerceros && <Button size="small" text label="Ver sus terceros" onClick={() => alVerTerceros(id)} />}
            <Button size="small" severity="secondary" icon={puedeEditar ? 'pi pi-pencil' : 'pi pi-external-link'} label={!puedeEditar ? 'Abrir ficha completa' : revisor ? 'Editar datos' : 'Registrar datos'}
              onClick={() => navegar(`${ruta}${puedeEditar && revisor ? '?editar=ubicacion' : ''}`)} />
          </div>
          <FichaRevision ruta={ruta} version={version} {...datos} editar={false} revisor={revisor} alCambiar={() => { recargar(); alCambiar?.(); }} />
        </div>
      )}
    </VentanaFlotante>
  );
}
