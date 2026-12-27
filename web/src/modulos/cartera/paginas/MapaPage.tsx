import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';

import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta } from '../../../compartido/formato/fechas';
import { AbrirEnMaps } from '../../../compartido/mapas/AbrirEnMaps';
import { MapaGoogle } from '../../../compartido/mapas/MapaGoogle';
import { MapaMarcas } from '../../../compartido/mapas/MapaMarcas';
import { useCelular } from '../../../compartido/navegacion/useCelular';
import { useFiltros } from '../../../compartido/navegacion/useFiltros';
import { Buscar } from '../../../compartido/plantilla/Buscar';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { ErrorCarga } from '../../../compartido/plantilla/Estados';
import { PanelCliente } from '../componentes/PanelCliente';
import type { Tipo } from '../tipos/cliente';
import { CLASES, COLOR, letreroDe, NOMBRE_TIPO } from '../utilidades/tipos';
import './mapa.scss';

interface PuntoMapa { id: number; clienteId: number; cliente: string; punto: string; direccion: string; tipo: Tipo; cartera: string | null; latitude: number; longitude: number }
/** Con más filas la lista se vuelve lenta y nadie la recorre: se busca. */
const MAX_LISTA = 100;
const plano = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Al tocar un ícono del mapa, su fila queda a la vista sin mover la página. */
const alVerse = (fila: HTMLLIElement | null): void => { const lista = fila?.parentElement; if (fila && lista && lista.scrollHeight > lista.clientHeight && (fila.offsetTop < lista.scrollTop || fila.offsetTop + fila.offsetHeight > lista.scrollTop + lista.clientHeight)) lista.scrollTop = fila.offsetTop; };
const marcaDe = ({ id, latitude, longitude, cliente, tipo }: PuntoMapa) => ({ id: String(id), latitude, longitude, ...letreroDe({ nombre: cliente, tipo }) });

export function MapaPage() {
  const navegar = useNavigate();
  const celular = useCelular();
  const mapa = useRef<HTMLDivElement>(null);
  const [filtros, cambiar] = useFiltros({ cartera: '', tipo: '', vista: '', buscar: '' });
  const [elegido, setElegido] = useState<number | null>(null);
  const [abierto, setAbierto] = useState<number | null>(null);
  const { datos, error, recargar } = useDatos<{ puntos: PuntoMapa[] }>('/mapa');
  const confirmados = datos?.puntos ?? [];
  // Solo se ofrece lo que tiene clientes en el mapa, con cuántos: ninguna opción lleva a una lista vacía
  const porCartera = new Map<string, number>();
  for (const { cartera } of confirmados) if (cartera) porCartera.set(cartera, (porCartera.get(cartera) ?? 0) + 1);
  const carteras = [...porCartera].sort(([a], [b]) => a.localeCompare(b, 'es'));
  const todos = confirmados.filter(({ cartera }) => !filtros.cartera || cartera === filtros.cartera);
  const puntos = todos.filter(({ tipo }) => !filtros.tipo || tipo === filtros.tipo);
  const clases = CLASES.map(({ tipo, texto, color }) => ({ tipo, texto, color, total: todos.filter((uno) => uno.tipo === tipo).length })).filter(({ tipo, total }) => total > 0 || tipo === filtros.tipo);
  const juntos = filtros.vista === 'juntos';
  const hallados = !filtros.buscar ? puntos : puntos.filter(({ cliente, direccion }) => plano(`${cliente} ${direccion}`).includes(plano(filtros.buscar)));
  const punto = hallados.find(({ id }) => id === elegido) ?? (juntos ? undefined : hallados[0]);
  const visibles = juntos ? hallados : punto ? [punto] : [];
  // Lo elegido puede quedar fuera del nuevo filtro
  const filtrar = (tipo: string) => { setElegido(null); cambiar({ tipo }); };
  // Con la lista debajo del mapa, al elegir se sube para verlo
  const elegirFila = (id: number) => {
    setElegido(id);
    if (window.matchMedia('(max-width: 899px)').matches) mapa.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const verCliente = (clienteId: number) => { if (celular) navegar(`/clientes/${clienteId}`); else setAbierto(clienteId); };
  return (
    <div className="modulo">
      <header className="modulo__titulo">
        <div><h1>Mapa de clientes</h1><p>{!datos ? 'Buscando los puntos…' : puntos.length === 0 ? 'Todavía no hay direcciones confirmadas aquí.' : cuenta(puntos.length, 'dirección confirmada', 'direcciones confirmadas')}</p></div>
        <div className="mapa-vistas" role="group" aria-label="Qué mapa ver">
          <button type="button" aria-pressed={!juntos} onClick={() => cambiar({ vista: '' })}>Uno por uno</button>
          <button type="button" aria-pressed={juntos} onClick={() => { setElegido(null); cambiar({ vista: 'juntos' }); }}>Todos juntos</button>
        </div>
      </header>
      {error && !datos ? <ErrorCarga texto={error} reintentar={recargar} /> : (
        <div className="mapa-clientes">
          <div className="mapa-clientes__mapa" ref={mapa}>
            {datos && (navigator.onLine
              ? <MapaGoogle key={filtros.vista} libre conUbicacion={juntos} marcas={visibles.map(marcaDe)} elegida={juntos && punto ? String(punto.id) : null} alElegir={juntos ? (id) => setElegido(Number(id)) : undefined} />
              : <MapaMarcas conUbicacion={juntos} marcas={visibles.map((uno) => ({ ...marcaDe(uno), etiqueta: { texto: uno.cliente } }))} enfocada={punto ? String(punto.id) : null} alElegir={(id) => setElegido(Number(id))} />)}
          </div>
          <aside className="mapa-clientes__panel" aria-label="Clientes del mapa">
            <div className="mapa-clientes__filtros">
              <Buscar valor={filtros.buscar} alBuscar={(buscar) => { setElegido(null); cambiar({ buscar }); }} texto="Buscar cliente o dirección" />
              {(carteras.length > 1 || filtros.cartera) && <Elegir value={filtros.cartera} nombre="Cartera" onChange={(cartera) => { setElegido(null); cambiar({ cartera, tipo: '' }); }}
                options={[{ value: '', label: 'Todas las carteras' }, ...carteras.map(([nombre, total]) => ({ value: nombre, label: `${nombre} (${total.toLocaleString('es-PE')})` }))]} />}
              {(clases.length > 1 || filtros.tipo) && <div className="mapa-clientes__tipos" role="group" aria-label="Tipo de cliente">
                <button type="button" aria-pressed={!filtros.tipo} onClick={() => filtrar('')}>Todos <b>{todos.length.toLocaleString('es-PE')}</b></button>
                {clases.map(({ tipo, texto, color, total }) => (
                  <button key={tipo} type="button" aria-pressed={filtros.tipo === tipo} onClick={() => filtrar(filtros.tipo === tipo ? '' : tipo)}>
                    <i style={{ background: color }} aria-hidden="true" />{texto} <b>{total.toLocaleString('es-PE')}</b></button>
                ))}
              </div>}
            </div>
            <ul>{(punto && !hallados.slice(0, MAX_LISTA).includes(punto) ? [punto, ...hallados.slice(0, MAX_LISTA)] : hallados.slice(0, MAX_LISTA)).map((uno) => (
              <li key={uno.id} ref={uno === punto ? alVerse : undefined} className={uno === punto ? 'mapa-clientes__elegido' : undefined}>
                <button type="button" aria-pressed={uno === punto} onClick={() => elegirFila(uno.id)}>
                  <i className="pi pi-user" style={{ background: COLOR[uno.tipo] }} aria-hidden="true" />
                  <span><strong>{uno.cliente}</strong><small>{uno.direccion}</small></span></button>
                {uno === punto && <div><small>{[NOMBRE_TIPO[uno.tipo], uno.cartera].filter(Boolean).join(' · ')}</small>
                  <Button size="small" label="Ver cliente" onClick={() => verCliente(uno.clienteId)} /><AbrirEnMaps latitude={uno.latitude} longitude={uno.longitude} /></div>}
              </li>
            ))}</ul>
            {datos && hallados.length === 0 && <p>{puntos.length === 0 ? 'Aquí aparecerán los clientes con dirección confirmada.' : 'Ningún cliente coincide con lo que buscas.'}</p>}
            {hallados.length > MAX_LISTA && <p>Hay {(hallados.length - MAX_LISTA).toLocaleString('es-PE')} más: escribe el nombre para encontrarlo.</p>}
          </aside>
        </div>
      )}
      {abierto !== null && <PanelCliente id={abierto} alCerrar={() => setAbierto(null)} />}
    </div>
  );
}
