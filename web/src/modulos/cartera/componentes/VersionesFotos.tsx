import { useState } from 'react';

import { FotoGuardada } from '../../../compartido/plantilla/FotoGuardada';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta, fechaHora } from '../../../compartido/formato/fechas';
import { Cargando } from '../../../compartido/plantilla/Estados';
import { nombreFoto } from '../../puntosEntrega/utilidades/tipos-foto';
import type { Foto } from '../tipos/cliente';

interface Version extends Foto { activa: boolean; retirada: string | null; retiradaPor: string | null }

function Lista({ ruta, version }: { ruta: string; version: number }) {
  const { datos, error } = useDatos<{ fotos: Version[] }>(`${ruta}/fotos/versiones?v=${version}`);
  if (error && !datos) return <p className="bloque__nota" role="alert">{error}</p>;
  if (!datos) return <Cargando />;
  if (datos.fotos.length === 0) return <p className="bloque__nota">Todavía no se subió ninguna.</p>;
  // Llegan ordenadas por punto, tipo y de la más nueva a la más antigua
  const grupos = new Map<string, Version[]>();
  for (const foto of datos.fotos) { const clave = `${foto.puntoId}-${foto.tipo}`; grupos.set(clave, [...grupos.get(clave) ?? [], foto]); }
  return (
    <div className="versiones">
      {[...grupos].map(([clave, fotos]) => (
        <section key={clave}>
          <h3>{nombreFoto(fotos[0]!.tipo)} <small>{cuenta(fotos.length, 'versión', 'versiones')}</small></h3>
          <ul className="revision__fotos">
            {fotos.map((foto, i) => (
              <li key={foto.id}>
                <FotoGuardada src={`/api/fotos/${foto.id}`} alt={`${nombreFoto(foto.tipo)}, versión ${fotos.length - i}`} />
                <span>Versión {fotos.length - i} {foto.activa ? <span className="marca marca--listo">Vigente</span> : <span className="marca">Anterior</span>}</span>
                <small>Subida por {nombreCorto(foto.subidaPor)}, {fechaHora(foto.subida)}</small>
                {foto.retirada && <small>Retirada por {nombreCorto(foto.retiradaPor ?? 'alguien')}, {fechaHora(foto.retirada)}</small>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Se descargan recién al abrirlas. */
export function VersionesFotos(props: { ruta: string; version: number }) {
  const [abierto, setAbierto] = useState(false);
  return <details className="plegado" onToggle={(event) => setAbierto(event.currentTarget.open)}><summary>Fotografías por versión</summary>{abierto && <Lista {...props} />}</details>;
}
