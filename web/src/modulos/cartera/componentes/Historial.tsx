import { useState } from 'react';
import { Button } from 'primereact/button';

import { nombreCorto } from '../../../compartido/formato/nombre';
import { useDatos } from '../../../compartido/api/useDatos';
import { Cargando, ErrorCarga } from '../../../compartido/plantilla/Estados';
import { VentanaActividad } from '../../auditoria/componentes/VentanaActividad';
import type { Cambio } from '../tipos/cliente';
import { horaDe, iconoDe, porDia, tituloDe } from '../utilidades/linea-tiempo';
import { TIPO } from '../utilidades/pendientes';

const VISIBLES = 5;
const legible = (valor: string | null) => (valor ? (TIPO as Record<string, string>)[valor] ?? valor : 'sin dato');

function Hecho({ cambio, alAbrir }: { cambio: Cambio; alAbrir: () => void }) {
  const { operacion, sobre, nombre, usuario, motivo, diferencias = [], equipo } = cambio;
  const anulado = operacion === 'RETIRAR';
  const titulo = tituloDe(cambio);
  return (
    <li className={anulado ? 'tiempo--anulado' : undefined}>
      <i className={`pi ${iconoDe(cambio)}`} aria-hidden="true" />
      <div className="tiempo__hecho">
        {/* Solo el administrador recibe `equipo` y puede abrir el detalle de Auditoría */}
        {equipo ? <button type="button" aria-haspopup="dialog" onClick={alAbrir}>{titulo}</button> : <strong>{titulo}</strong>}
        <time dateTime={cambio.fecha}>{horaDe(cambio.fecha)}</time>
        {nombre && nombre !== 'Local' && <span>{nombre}</span>}
        {anulado && diferencias.length > 0 && <p>{diferencias.filter(({ campo }) => campo !== 'Nombre').map(({ antes }) => legible(antes)).join(', ')}</p>}
        {operacion !== 'CREAR' && !anulado && diferencias.map(({ campo, antes, despues }) => (
          <p key={campo}>{campo}: {campo === 'Marcador' ? despues : <><del>{legible(antes)}</del> → {legible(despues)}</>}</p>
        ))}
        {motivo && <q>{motivo}</q>}
        <small>{sobre === 'PUNTO' && operacion === 'OBSERVAR' ? 'Solicitada por' : 'Por'} {nombreCorto(usuario)}</small>
      </div>
      {equipo && <i className="pi pi-chevron-right tiempo__abrir" aria-hidden="true" />}
    </li>
  );
}

/** Qué cambió, por día. Al administrador cada cambio le abre el detalle completo, con el lugar. */
export function Historial({ ruta, version }: { ruta: string; version: number }) {
  // `version` cambia con cada guardado: así el historial se vuelve a leer
  const { datos, error, cargando, recargar } = useDatos<{ cambios: Cambio[] }>(`${ruta}/historial?v=${version}`);
  const [todos, setTodos] = useState(false);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [soloAnulados, setSoloAnulados] = useState(false);
  if (cargando) return <Cargando />;
  if (error && !datos) return <ErrorCarga texto={error} reintentar={recargar} />;
  const cambios = datos?.cambios ?? [];
  if (cambios.length === 0) return <p className="bloque__nota">Todavía no hay cambios registrados.</p>;
  const anulados = cambios.filter(({ operacion }) => operacion === 'RETIRAR');
  const lista = soloAnulados ? anulados : cambios;
  return (
    <div className="tiempo">
      {anulados.length > 0 && (
        <div className="pildoras" role="group" aria-label="Qué cambios ver">
          <button type="button" className="pildora" aria-pressed={!soloAnulados} onClick={() => setSoloAnulados(false)}>Todos ({cambios.length})</button>
          <button type="button" className="pildora" aria-pressed={soloAnulados} onClick={() => setSoloAnulados(true)}>Anulados ({anulados.length})</button>
        </div>
      )}
      {porDia(todos ? lista : lista.slice(0, VISIBLES)).map(({ dia, cambios: suyos }) => (
        <section key={dia}>
          <h3>{dia}</h3>
          <ol>{suyos.map((cambio) => <Hecho key={cambio.id} cambio={cambio} alAbrir={() => setAbierto(cambio.id)} />)}</ol>
        </section>
      ))}
      {!todos && lista.length > VISIBLES && <Button text size="small" label={`Ver los ${lista.length} ${soloAnulados ? 'anulados' : 'cambios'}`} onClick={() => setTodos(true)} />}
      {abierto && <VentanaActividad cambio={abierto} alCerrar={() => setAbierto(null)} />}
    </div>
  );
}
