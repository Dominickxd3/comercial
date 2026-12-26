import { useState } from 'react';
import { Button } from 'primereact/button';

import { useDatos } from '../../../compartido/api/useDatos';
import { fechaHora } from '../../../compartido/formato/fechas';
import { Cargando, ErrorCarga } from '../../../compartido/plantilla/Estados';
import type { Cambio } from '../tipos/cliente';
import { TIPO } from '../utilidades/pendientes';

const ACCION: Record<string, string> = {
  CREAR: 'registró', MODIFICAR: 'cambió', CONFIRMAR: 'confirmó', OBSERVAR: 'pidió corregir', VALIDAR: 'aprobó', RETIRAR: 'retiró', RESTAURAR: 'restauró',
};
const SOBRE = { PUNTO: 'el punto', CONTACTO: 'el contacto', FOTO: 'una foto de', CLASIFICACION: 'la clasificación' };
const VISIBLES = 5;
const legible = (valor: string | null) => (valor ? (TIPO as Record<string, string>)[valor] ?? valor : 'sin dato');

/** Quién cambió qué y cuándo, con el valor anterior. */
export function Historial({ ruta, version }: { ruta: string; version: number }) {
  // `version` cambia con cada guardado: así el historial se vuelve a leer
  const { datos, error, cargando, recargar } = useDatos<{ cambios: Cambio[] }>(`${ruta}/historial?v=${version}`);
  const [todos, setTodos] = useState(false);
  if (cargando) return <Cargando />;
  if (error && !datos) return <ErrorCarga texto={error} reintentar={recargar} />;
  const cambios = datos?.cambios ?? [];
  if (cambios.length === 0) return <p className="bloque__nota">Todavía no hay cambios registrados.</p>;
  return (
    <>
      <ol className="historial">
        {(todos ? cambios : cambios.slice(0, VISIBLES)).map((cambio) => (
          <li key={cambio.id}>
            <span><strong>{cambio.usuario}</strong> {ACCION[cambio.operacion] ?? cambio.operacion} {SOBRE[cambio.sobre]} {cambio.nombre && <>«{cambio.nombre}»</>}</span>
            <time dateTime={cambio.fecha}>{fechaHora(cambio.fecha)}</time>
            {cambio.motivo && <q>{cambio.motivo}</q>}
            {cambio.operacion !== 'CREAR' && cambio.diferencias?.map(({ campo, antes, despues }) => (
              <p key={campo}>{campo}: {campo === 'Marcador' ? despues : <><del>{legible(antes)}</del> → {legible(despues)}</>}</p>
            ))}
          </li>
        ))}
      </ol>
      {!todos && cambios.length > VISIBLES && <Button text size="small" label={`Ver los ${cambios.length} cambios`} onClick={() => setTodos(true)} />}
    </>
  );
}
