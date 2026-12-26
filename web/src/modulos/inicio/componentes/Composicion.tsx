import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useDatos } from '../../../compartido/api/useDatos';
import { consulta } from '../../../compartido/navegacion/useFiltros';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import type { Cartera, Resumen } from '../../cartera/tipos/cliente';
import { CLASES } from '../../cartera/utilidades/tipos';
import { arcos, porcentajeExacto } from '../utilidades/resumen';

const n = (valor: number) => valor.toLocaleString('es-PE');

/** Qué parte de los clientes es de cada tipo, en todas las carteras o en una. Cada tipo abre su lista. */
export function Composicion({ titulo, general }: { titulo: string; general: Resumen }) {
  const [cartera, setCartera] = useState('');
  const carteras = useDatos<{ carteras: Cartera[] }>('/carteras').datos?.carteras.filter(({ nombre }) => nombre) ?? [];
  const una = useDatos<Resumen>(cartera ? `/resumen?${consulta({ cartera })}` : null);
  const datos = cartera ? una.datos : general;
  const total = datos?.conteos.todos ?? 0;
  const partes = CLASES.map((clase) => ({ ...clase, clientes: datos?.tipos?.find(({ tipo }) => tipo === clase.tipo)?.clientes ?? 0 })).filter(({ tipo, clientes }) => tipo !== 'OTRO' || clientes > 0);
  const trazos = arcos(partes.map(({ clientes }) => clientes));
  return (
    <section className="panel-inicio" aria-labelledby="inicio-composicion">
      <div className="inicio__titulo inicio__titulo--ancho"><div><h2 id="inicio-composicion">{titulo}</h2><p>Qué porcentaje representa cada tipo de cliente</p></div>
        {carteras.length > 1 && <Elegir value={cartera} nombre="Cartera" onChange={setCartera} options={[{ value: '', label: 'Todas las carteras' }, ...carteras.map(({ codigo, nombre }) => ({ value: codigo, label: nombre }))]} />}</div>
      {!datos?.tipos ? <p className="modulo__nota">{una.error ?? 'Cargando…'}</p> : total === 0 ? <p className="modulo__nota">Esta cartera no tiene clientes.</p> : (
        <div className="dona dona--alta dona--tipos">
          <div className="dona__grafico">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              {partes.map(({ tipo, varios, color, clientes }, i) => trazos[i]!.largo > 0 && (
                <circle key={tipo} cx="60" cy="60" r="50" pathLength={100} stroke={color} strokeDasharray={`${trazos[i]!.largo} 100`} strokeDashoffset={-trazos[i]!.inicio}><title>{`${varios}: ${n(clientes)} (${porcentajeExacto(clientes, total)})`}</title></circle>
              ))}
            </svg>
            <p><strong>{n(total)}</strong><small>{total === 1 ? 'cliente' : 'clientes'}</small></p>
          </div>
          <ul>
            {partes.map(({ tipo, varios, color, clientes }) => (
              <li key={tipo}>
                <Link to="/clientes" state={{ filtros: { cartera, ...(tipo === 'SIN_CLASIFICAR' ? { filtro: 'sin_clasificar' } : { tipo }) } }}>
                  <i className="dona__muestra" style={{ background: color }} aria-hidden="true" /><span>{varios}</span><small>{n(clientes)} {clientes === 1 ? 'cliente' : 'clientes'}</small><b>{porcentajeExacto(clientes, total)}</b>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
