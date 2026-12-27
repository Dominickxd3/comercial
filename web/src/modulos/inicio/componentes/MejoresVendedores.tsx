import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useDatos } from '../../../compartido/api/useDatos';
import { nombreCorto } from '../../../compartido/formato/nombre';
import { consulta } from '../../../compartido/navegacion/useFiltros';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { iniciales } from '../../../compartido/plantilla/menu';
import { atajos } from '../../reportes/utilidades/periodos';
import { porcentajeExacto } from '../utilidades/resumen';

const CUANTOS = 5;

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
    <section className="panel-inicio panel-inicio--mejores" aria-labelledby="inicio-mejores">
      <div className="inicio__titulo"><div><h2 id="inicio-mejores">Top 5 vendedores</h2><p>Porcentaje de cartera completada</p></div>
        <Elegir value={elegido} nombre="Período" onChange={setElegido} options={periodos.map(({ texto }) => ({ value: texto, label: texto }))} /></div>
      {!datos ? <p className="modulo__nota">{error ?? 'Cargando…'}</p> : (
        <>
          <ol className="mejores">
            {datos.vendedores.map((uno) => {
              const fila = (
                <>
                  <span className="reciente__siglas" aria-hidden="true">{iniciales(uno.nombre)}</span>
                  <span className="mejores__quien"><strong>{nombreCorto(uno.nombre)}</strong><small>{detalle(uno)}</small></span>
                  <progress max={uno.clientes || 1} value={uno.completos} aria-hidden="true" />
                  <b>{porcentajeExacto(uno.completos, uno.clientes)}</b>
                </>
              );
              return <li key={uno.cuenta} title={uno.nombre}>{admin ? <Link to="/clientes" state={{ filtros: { vendedor: uno.cuenta } }}>{fila}</Link> : <div>{fila}</div>}</li>;
            })}
            <li className="mejores__equipo"><div>
              <span className="reciente__siglas" aria-hidden="true"><i className="pi pi-users" /></span>
              <span className="mejores__quien"><strong>{admin ? 'Todo el equipo' : 'Todas tus carteras'}</strong><small>{detalle(datos.equipo)}</small></span>
              <progress max={datos.equipo.clientes || 1} value={datos.equipo.completos} aria-hidden="true" />
              <b>{porcentajeExacto(datos.equipo.completos, datos.equipo.clientes)}</b>
            </div></li>
          </ol>
          {datos.conAcceso < CUANTOS && (
            <p className="mejores__nota">{datos.conAcceso === 0 ? 'Todavía ningún vendedor' : datos.conAcceso === 1 ? 'Solo 1 vendedor' : `Solo ${datos.conAcceso} vendedores`} con acceso al portal{admin ? '' : ' en tus carteras'}{admin && <Link to="/usuarios">Dar acceso</Link>}</p>
          )}
        </>
      )}
    </section>
  );
}
