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
import type { Cartera, Tipo } from '../tipos/cliente';
import { CLASES, COLOR, letreroDe, NOMBRE_TIPO, suPrincipal } from '../utilidades/tipos';
import './mapa.scss';

interface PuntoMapa { id: number; clienteId: number; cliente: string; punto: string; direccion: string; tipo: Tipo; principal: string | null; cartera: string | null; latitude: number; longitude: number }
/** Con más filas la lista se vuelve lenta y nadie la recorre: se busca. */
const MAX_LISTA = 100;
const FIJOS: Tipo[] = ['DIRECTO', 'PRINCIPAL', 'TERCERO'];
const SIN_CARTERA = 'Sin cartera';
const plano = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Al tocar un ícono del mapa, su fila queda a la vista sin mover la página. */
const alVerse = (fila: HTMLLIElement | null): void => { const lista = fila?.parentElement; if (fila && lista && lista.scrollHeight > lista.clientHeight && (fila.offsetTop < lista.scrollTop || fila.offsetTop + fila.offsetHeight > lista.scrollTop + lista.clientHeight)) lista.scrollTop = fila.offsetTop; };
const marcaDe = ({ id, latitude, longitude, cliente, tipo, principal }: PuntoMapa) => ({ id: String(id), latitude, longitude, ...letreroDe({ nombre: cliente, tipo }), nota: suPrincipal(tipo, principal) });

export function MapaPage() {
  const navegar = useNavigate();
  const celular = useCelular();
  const mapa = useRef<HTMLDivElement>(null);
  const [filtros, cambiar] = useFiltros({ cartera: '', tipo: '', vista: '', buscar: '' });
  const [elegido, setElegido] = useState<number | null>(null);
  /** Volver a tocar el mismo cliente también centra el mapa y muestra su nombre. */
  const [centrado, setCentrado] = useState(0);
  const [abierto, setAbierto] = useState<number | null>(null);
  const { datos, error, recargar } = useDatos<{ puntos: PuntoMapa[] }>('/mapa');
  const confirmados = datos?.puntos ?? [];
  // Todas las que tiene asignadas, con cuántos clientes hay de cada una en el mapa: primero las que ya tienen alguno
  const asignadas = useDatos<{ carteras: Cartera[] }>('/carteras').datos?.carteras ?? [];
  const porCartera = new Map<string, number>(asignadas.map(({ nombre }) => [nombre ?? SIN_CARTERA, 0]));
  for (const { cartera } of confirmados) porCartera.set(cartera ?? SIN_CARTERA, (porCartera.get(cartera ?? SIN_CARTERA) ?? 0) + 1);
  const carteras = [...porCartera].sort(([a, conA], [b, conB]) => Number(conB > 0) - Number(conA > 0) || a.localeCompare(b, 'es'));
  const todos = confirmados.filter(({ cartera }) => !filtros.cartera || (cartera ?? SIN_CARTERA) === filtros.cartera);
  const puntos = todos.filter(({ tipo }) => !filtros.tipo || tipo === filtros.tipo);
  // Directo, principal y tercero se ofrecen siempre, aunque todavía no haya ninguno: si no, el filtro parece que falta
  const clases = CLASES.map(({ tipo, texto }) => ({ tipo, texto, total: todos.filter((uno) => uno.tipo === tipo).length })).filter(({ tipo, total }) => total > 0 || tipo === filtros.tipo || FIJOS.includes(tipo));
  const juntos = filtros.vista === 'juntos';
  const hallados = !filtros.buscar ? puntos : puntos.filter(({ cliente, direccion, principal }) => plano(`${cliente} ${direccion} ${principal ?? ''}`).includes(plano(filtros.buscar)));
  const punto = hallados.find(({ id }) => id === elegido) ?? (juntos ? undefined : hallados[0]);
  const visibles = juntos ? hallados : punto ? [punto] : [];
  // Lo elegido puede quedar fuera del nuevo filtro. Elegir un tipo es para ver dónde están todos los de ese tipo
  const filtrar = (tipo: string) => { setElegido(null); cambiar({ tipo, vista: 'juntos' }); };
  // Elegir en la lista es ver a ese cliente solo. Con la lista debajo del mapa, al elegir se sube para verlo
  const elegirFila = (id: number) => {
    setElegido(id);
    setCentrado((antes) => antes + 1);
    if (juntos) cambiar({ vista: '' });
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
              ? <MapaGoogle libre centrado={centrado} conUbicacion={juntos} marcas={visibles.map(marcaDe)} elegida={punto ? String(punto.id) : null} alElegir={juntos ? (id) => setElegido(Number(id)) : undefined} />
              : <MapaMarcas conUbicacion={juntos} marcas={visibles.map((uno) => ({ ...marcaDe(uno), etiqueta: { texto: uno.cliente } }))} enfocada={punto ? String(punto.id) : null} alElegir={(id) => setElegido(Number(id))} />)}
          </div>
          <aside className="mapa-clientes__panel" aria-label="Clientes del mapa">
            <div className="mapa-clientes__filtros">
              <Buscar valor={filtros.buscar} alBuscar={(buscar) => { setElegido(null); cambiar({ buscar }); }} texto="Buscar cliente o dirección" />
              {(carteras.length > 1 || filtros.cartera) && <Elegir value={filtros.cartera} nombre="Cartera" onChange={(cartera) => { setElegido(null); cambiar({ cartera }); }}
                options={[{ value: '', label: 'Todas las carteras' }, ...carteras.map(([nombre, total]) => ({ value: nombre, label: `${nombre} (${total.toLocaleString('es-PE')})` }))]} />}
              {datos && <Elegir value={filtros.tipo} nombre="Tipo de cliente" onChange={filtrar}
                options={[{ value: '', label: 'Todos los tipos' }, ...clases.map(({ tipo, texto, total }) => ({ value: tipo, label: `${texto} (${total.toLocaleString('es-PE')})` }))]} />}
            </div>
            <ul>{(punto && !hallados.slice(0, MAX_LISTA).includes(punto) ? [punto, ...hallados.slice(0, MAX_LISTA)] : hallados.slice(0, MAX_LISTA)).map((uno) => (
              <li key={uno.id} ref={uno === punto ? alVerse : undefined} className={uno === punto ? 'mapa-clientes__elegido' : undefined}>
                <button type="button" aria-pressed={uno === punto} onClick={() => elegirFila(uno.id)}>
                  <i className="pi pi-user" style={{ background: COLOR[uno.tipo] }} aria-hidden="true" />
                  <span><strong>{uno.cliente}</strong><small>{uno.direccion}</small>{uno.tipo === 'TERCERO' && <small className="mapa-clientes__principal" title={suPrincipal(uno.tipo, uno.principal)}>{suPrincipal(uno.tipo, uno.principal)}</small>}</span></button>
                {uno === punto && <div><small>{[NOMBRE_TIPO[uno.tipo], uno.cartera].filter(Boolean).join(' · ')}</small>
                  <Button size="small" label="Ver cliente" onClick={() => verCliente(uno.clienteId)} /><AbrirEnMaps latitude={uno.latitude} longitude={uno.longitude} /></div>}
              </li>
            ))}</ul>
            {datos && hallados.length === 0 && <p>{puntos.length === 0 ? `Aquí aparecerán los ${filtros.tipo ? `clientes de tipo «${clases.find(({ tipo }) => tipo === filtros.tipo)?.texto}»` : 'clientes'} con dirección confirmada.` : 'Ningún cliente coincide con lo que buscas.'}</p>}
            {hallados.length > MAX_LISTA && <p>Hay {(hallados.length - MAX_LISTA).toLocaleString('es-PE')} más: escribe el nombre para encontrarlo.</p>}
          </aside>
        </div>
      )}
      {abierto !== null && <PanelCliente id={abierto} alCerrar={() => setAbierto(null)} />}
    </div>
  );
}
