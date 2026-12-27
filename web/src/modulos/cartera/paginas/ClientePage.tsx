import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from 'primereact/button';

import { documento } from '../../../compartido/formato/documento';
import { Cargando, ErrorCarga } from '../../../compartido/plantilla/Estados';
import { REGISTRO, useSesion } from '../../acceso/contexto/SesionContext';
import { Clasificacion } from '../../clasificacion/componentes/Clasificacion';
import { FichaRevision } from '../componentes/FichaRevision';
import { RegistroCliente } from '../componentes/RegistroCliente';
import { useFichaCliente } from '../hooks/useFichaCliente';
import { registrado } from '../utilidades/correccion';
import { situacion } from '../utilidades/situacion';
import '../../puntosEntrega/componentes/paneles.scss';
import '../../contactos/componentes/contactos.scss';
import './cliente.scss';

export function ClientePage() {
  const { cliente: id = '' } = useParams();
  const navegar = useNavigate();
  const { usuario, puede } = useSesion();
  const [parametros, setParametros] = useSearchParams();
  const { ruta, version, datos: ficha, error, recargar } = useFichaCliente(id);
  const revisor = usuario?.rol !== 'VENDEDOR';
  const puedeEditar = REGISTRO.some(puede);
  // El vendedor registra; los demás revisan y, si hace falta, corrigen
  const editando = puedeEditar && (!revisor || parametros.has('editar'));

  if (error) return <ErrorCarga texto={error} reintentar={recargar} />;
  if (!ficha) return <Cargando texto="Abriendo el cliente…" />;
  const datos = ficha.cliente;
  const marca = situacion(datos, ficha.puntos, revisor);
  const comunes = { ruta, ...ficha, alCambiar: recargar, version };

  return (
    <div className="ficha">
      <header className="ficha__titulo">
        <Button text icon="pi pi-arrow-left" label={revisor ? 'Clientes' : 'Mis clientes'} onClick={() => (window.history.state?.idx > 0 ? navegar(-1) : navegar('/clientes'))} />
        <div className="ficha__nombre">
          <h1>{datos.nombre}</h1>
          <Clasificacion key={id} ruta={ruta} cliente={datos} editar={puede('CLASIFICAR')} cerrada={!revisor && registrado(ficha.puntos, ficha.contactos)} alCambiar={recargar} />
          <span className={`marca marca--${marca.tono}`}>{marca.texto}</span>
          {revisor && puedeEditar && (editando
            ? <Button size="small" severity="secondary" label="Volver a la ficha" onClick={() => setParametros({}, { replace: true })} />
            : <Button size="small" severity="secondary" icon="pi pi-pencil" label="Editar datos" onClick={() => setParametros({ editar: 'ubicacion' }, { replace: true })} />)}
        </div>
        <p>{[documento(datos.documento), datos.cartera ?? 'Sin cartera'].filter(Boolean).join(' · ')}</p>
      </header>
      {editando ? <RegistroCliente key={`registro-${id}`} {...comunes} /> : <FichaRevision key={`ficha-${id}`} {...comunes} editar={puedeEditar} revisor={revisor} />}
    </div>
  );
}
