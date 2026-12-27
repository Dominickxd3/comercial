import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';

import { Cargando, ErrorCarga } from '../../../compartido/plantilla/Estados';
import { VentanaFlotante } from '../../../compartido/plantilla/VentanaFlotante';
import { REGISTRO, useSesion } from '../../acceso/contexto/SesionContext';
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
  const { usuario, puede } = useSesion();
  const navegar = useNavigate();
  const { ruta, version, datos, error, recargar } = useFichaCliente(String(id));
  const revisor = usuario?.rol !== 'VENDEDOR';
  const puedeEditar = REGISTRO.some(puede);
  const marca = datos && situacion(datos.cliente, datos.puntos, revisor);
  return (
    <VentanaFlotante ancho="grande" alCerrar={alCerrar} titulo={(
      <>
        <strong>{datos?.cliente.nombre ?? 'Cliente'}</strong>
        <small>{datos ? [TIPO[datos.cliente.tipo], datos.cliente.cartera ?? 'Sin cartera'].join(' · ') : 'Abriendo…'}</small>
        {marca && <span className={`marca marca--${marca.tono}`}>{marca.texto}</span>}
      </>
    )}>
      {error && !datos && <ErrorCarga texto={error} reintentar={recargar} />}
      {!error && !datos && <Cargando texto="Abriendo el cliente…" />}
      {datos && (
        <div className="ficha">
          <FichaRevision ruta={ruta} version={version} {...datos} editar={false} revisor={revisor} alCambiar={() => { recargar(); alCambiar?.(); }} acciones={<>
            {datos.cliente.tipo === 'PRINCIPAL' && alVerTerceros && <Button size="small" text label="Ver sus terceros" onClick={() => alVerTerceros(id)} />}
            <Button size="small" severity="secondary" icon={puedeEditar ? 'pi pi-pencil' : 'pi pi-external-link'} label={!puedeEditar ? 'Abrir ficha completa' : revisor ? 'Editar datos' : 'Registrar datos'}
              onClick={() => navegar(`${ruta}${puedeEditar && revisor ? '?editar=ubicacion' : ''}`)} />
          </>} />
        </div>
      )}
    </VentanaFlotante>
  );
}
