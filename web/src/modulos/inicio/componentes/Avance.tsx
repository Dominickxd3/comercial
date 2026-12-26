import { Link } from 'react-router-dom';

import type { Filtro, Resumen } from '../../cartera/tipos/cliente';
import { porcentajeExacto } from '../utilidades/resumen';

const PASOS: { texto: string; icono: string; falta: Filtro }[] = [
  { texto: 'Clasificación', icono: 'pi-tag', falta: 'sin_clasificar' },
  { texto: 'Ubicación', icono: 'pi-map-marker', falta: 'sin_punto' },
  { texto: 'Fotografías', icono: 'pi-camera', falta: 'sin_foto' },
  { texto: 'Contactos', icono: 'pi-phone', falta: 'sin_contacto' },
];

/** Cuántos clientes están completos y, de cada dato, cuántos faltan. Tocar una fila abre esos clientes. */
export function Avance({ titulo, conteos }: { titulo: string; conteos: Resumen['conteos'] }) {
  const n = (valor: number) => valor.toLocaleString('es-PE');
  const total = Math.max(1, conteos.todos);
  return (
    <section className="panel-inicio avance" aria-labelledby="inicio-avance">
      <h2 id="inicio-avance">{titulo}</h2>
      <div className="avance__total">
        <p><strong>{n(conteos.completos)}</strong> de {n(conteos.todos)} clientes completos</p><b>{porcentajeExacto(conteos.completos, conteos.todos)}</b>
        <progress max={total} value={conteos.completos} aria-label="Clientes completos" />
      </div>
      <ul>
        {PASOS.map(({ texto, icono, falta }) => {
          const faltan = conteos[falta];
          return (
            <li key={falta}>
              <Link to="/clientes" state={{ filtros: { filtro: falta } }}>
                <i className={`pi ${icono} cuadro`} aria-hidden="true" />
                <span>{texto}<small>{n(conteos.todos - faltan)} de {n(conteos.todos)} registrados</small></span>
                {faltan ? <b>{faltan === 1 ? 'Falta 1' : `Faltan ${n(faltan)}`}</b> : <b className="avance__listo"><i className="pi pi-check" aria-hidden="true" /> Listo</b>}
                <i className="pi pi-chevron-right" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
