import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useDatos } from '../../../compartido/api/useDatos';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { consulta } from '../../../compartido/navegacion/useFiltros';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { atajos } from '../../reportes/utilidades/periodos';
import { porcentajeExacto } from '../utilidades/resumen';

interface Avance { clientes: number; completos: number }
interface Datos { equipo: Avance; conAcceso: number; vendedores: (Avance & { cuenta: string; nombre: string })[] }

/** Quiénes completaron la mayor parte de su cartera en el período. El administrador abre los clientes de cada uno. */
export function MejoresVendedores({ admin }: { admin: boolean }) {
  const periodos = atajos();
  const [elegido, setElegido] = useState('Este mes');
  const { rango } = periodos.find(({ texto }) => texto === elegido)!;
  const { datos, error } = useDatos<Datos>(`/reportes/equipo?${consulta({ ...rango })}`);
  const detalle = ({ completos, clientes }: Avance) => `${completos.toLocaleString('es-PE')} de ${clientes.toLocaleString('es-PE')} clientes`;
  return (
    <section className="panel-inicio" aria-labelledby="inicio-mejores">
      <div className="inicio__titulo"><div><h2 id="inicio-mejores">Top 5 vendedores</h2><p>Porcentaje de cartera completada</p></div>
        <Elegir value={elegido} nombre="Período" onChange={setElegido} options={periodos.map(({ texto }) => ({ value: texto, label: texto }))} /></div>
      {!datos ? <p className="modulo__nota">{error ?? 'Cargando…'}</p> : (
        <>
          {datos.vendedores.length === 0 && <p className="modulo__nota">Todavía ningún vendedor con cartera tiene acceso al portal.</p>}
          <ol className="mejores">
            {datos.vendedores.map((uno) => (
              <li key={uno.cuenta} title={`${uno.nombre}: ${detalle(uno)}`}>
                {admin ? <Link to="/clientes" state={{ filtros: { vendedor: uno.cuenta } }}>{nombreCorto(uno.nombre)}</Link> : <span>{nombreCorto(uno.nombre)}</span>}
                <progress max={uno.clientes} value={uno.completos} aria-label={`${nombreCorto(uno.nombre)}: ${detalle(uno)}`} />
                <b>{porcentajeExacto(uno.completos, uno.clientes)}</b>
              </li>
            ))}
          </ol>
          {datos.conAcceso > 0 && datos.conAcceso < 5 && <p className="modulo__nota">{datos.conAcceso === 1 ? 'Solo 1 vendedor tiene' : `Solo ${datos.conAcceso} vendedores tienen`} acceso al portal{admin ? '' : ' en tus carteras'}. {admin && <Link to="/usuarios">Dar acceso a más</Link>}</p>}
          <p className="mejores__equipo" title={detalle(datos.equipo)}><span>{admin ? 'Todo el equipo' : 'Todas tus carteras'} en este período</span><b>{porcentajeExacto(datos.equipo.completos, datos.equipo.clientes)}</b></p>
        </>
      )}
    </section>
  );
}
