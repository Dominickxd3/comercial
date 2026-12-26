import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useDatos } from '../../../compartido/api/useDatos';
import type { Cliente } from '../../cartera/tipos/cliente';
import type { DatosClasificacion } from '../tipos/clasificacion';
import { ClasificacionDialog } from './ClasificacionDialog';
import './clasificacion.scss';

const TEXTO = { DIRECTO: 'Cliente directo', TERCERO: 'Tercero', PRINCIPAL: 'Cliente principal', OTRO: 'Otro tipo de cliente', SIN_CLASIFICAR: 'Sin clasificar' };
const VISIBLES = 6;

/** Directo, tercero (con su principal) o principal (con sus terceros). */
export function Clasificacion({ ruta, cliente, editar: permitido, cerrada, alCambiar }: { ruta: string; cliente: Cliente; editar: boolean;
  /** Registro completo: el vendedor solo entra si falta clasificar o indicar el principal. */
  cerrada: boolean; alCambiar: () => void }) {
  const { datos, recargar } = useDatos<DatosClasificacion>(`${ruta}/clasificacion`);
  const [abierto, setAbierto] = useState(false);
  const [todos, setTodos] = useState(false);
  const tipo = datos?.tipo ?? cliente.tipo;
  const falta = tipo === 'SIN_CLASIFICAR' || (tipo === 'TERCERO' && datos !== null && !datos.principal);
  const editar = permitido && (!cerrada || falta);
  const ajenos = datos ? datos.totalTerceros - datos.terceros.length : 0;

  return (
    <>
      {editar && datos ? (
        <button type="button" className={`marca clasificacion__tipo ${falta ? 'marca--pendiente' : ''}`} aria-label={`${TEXTO[tipo]}. Cambiar la clasificación`} title="Cambiar la clasificación" onClick={() => setAbierto(true)}>
          {TEXTO[tipo]} <i className="pi pi-pencil" aria-hidden="true" />
        </button>
      ) : <span className={`marca ${falta ? 'marca--pendiente' : ''}`}>{TEXTO[tipo]}</span>}
      {(datos?.principal || falta || tipo === 'PRINCIPAL') && <div className="clasificacion">
      {datos?.principal && <span>de <Link to={`/clientes/${datos.principal.id}`}>{datos.principal.nombre}</Link></span>}
      {tipo === 'SIN_CLASIFICAR' && <span>Indica si es directo, tercero o principal.</span>}
      {tipo === 'TERCERO' && datos && !datos.principal && <span>Falta indicar su cliente principal.</span>}
      {tipo === 'PRINCIPAL' && datos && (
        <span className="clasificacion__terceros">
          {datos.totalTerceros === 0 ? 'Todavía no tiene terceros.' : `${datos.totalTerceros === 1 ? '1 tercero' : `${datos.totalTerceros} terceros`}:`}
          {(todos ? datos.terceros : datos.terceros.slice(0, VISIBLES)).map(({ id, nombre }) => <Link key={id} to={`/clientes/${id}`}>{nombre}</Link>)}
          {!todos && datos.terceros.length > VISIBLES && <button type="button" onClick={() => setTodos(true)}>Ver {datos.terceros.length - VISIBLES} más</button>}
          {ajenos > 0 && <small>{ajenos} de otra cartera</small>}
        </span>
      )}
      {editar && datos && falta && <button type="button" onClick={() => setAbierto(true)}>Completar</button>}
      </div>}
      {abierto && datos && <ClasificacionDialog ruta={ruta} clienteId={cliente.id} datos={datos} alCerrar={() => setAbierto(false)} alGuardar={() => { setAbierto(false); recargar(); alCambiar(); }} />}
    </>
  );
}
