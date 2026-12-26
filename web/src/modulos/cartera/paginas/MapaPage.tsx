import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';

import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta } from '../../../compartido/formato/fechas';
import { AbrirEnMaps } from '../../../compartido/mapas/AbrirEnMaps';
import { MapaMarcas } from '../../../compartido/mapas/MapaMarcas';
import { useCelular } from '../../../compartido/navegacion/useCelular';
import { consulta, useFiltros } from '../../../compartido/navegacion/useFiltros';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { ErrorCarga } from '../../../compartido/plantilla/Estados';
import { PanelCliente } from '../componentes/PanelCliente';
import type { Cartera, Tipo } from '../tipos/cliente';
import './mapa.scss';

interface PuntoMapa { id: number; clienteId: number; cliente: string; punto: string; direccion: string; tipo: Tipo; cartera: string | null; latitude: number; longitude: number }
/** Los mismos colores de las geocercas de Distribución. */
const CLASES: [Tipo, string, string][] = [['PRINCIPAL', 'Principal', '#9333ea'], ['DIRECTO', 'Directo', '#16a34a'], ['TERCERO', 'Tercero', '#ea580c'], ['OTRO', 'Otro', '#1f2937'], ['SIN_CLASIFICAR', 'Sin clasificar', '#64748b']];
const COLOR = Object.fromEntries(CLASES.map(([tipo, , color]) => [tipo, color])) as Record<Tipo, string>;
const NOMBRE = { PRINCIPAL: 'Cliente principal', DIRECTO: 'Cliente directo', TERCERO: 'Cliente tercero', OTRO: 'Otro tipo de cliente', SIN_CLASIFICAR: 'Cliente sin clasificar' };

export function MapaPage() {
  const navegar = useNavigate();
  const celular = useCelular();
  const [filtros, cambiar] = useFiltros({ cartera: '', tipo: '' });
  const [elegido, setElegido] = useState<number | null>(null);
  const [abierto, setAbierto] = useState<number | null>(null);
  const carteras = useDatos<{ carteras: Cartera[] }>('/carteras').datos?.carteras ?? [];
  const { datos, error, recargar } = useDatos<{ puntos: PuntoMapa[] }>(`/mapa?${consulta({ cartera: filtros.cartera })}`);
  const todos = datos?.puntos ?? [];
  // La clasificación se filtra aquí: así la leyenda siempre cuenta todas
  const puntos = todos.filter(({ tipo }) => !filtros.tipo || tipo === filtros.tipo);
  const clases = CLASES.map(([tipo, texto, color]) => ({ tipo, texto, color, total: todos.filter((uno) => uno.tipo === tipo).length })).filter(({ tipo, total }) => tipo !== 'OTRO' || total > 0);
  const punto = puntos.find(({ id }) => id === elegido);
  return (
    <div className="modulo">
      <header className="modulo__titulo"><div><h1>Mapa de clientes</h1><p>{!datos ? 'Buscando los puntos…' : puntos.length === 0 ? 'Todavía no hay direcciones confirmadas aquí.' : `${cuenta(puntos.length, 'dirección confirmada', 'direcciones confirmadas')}. Toca un ícono para ir a su dirección.`}</p></div></header>
      <div className="modulo__barra">
        {carteras.length > 1 && <Elegir value={filtros.cartera} nombre="Cartera" onChange={(value) => cambiar({ cartera: value })}
          options={[{ value: '', label: 'Todas las carteras' }, ...carteras.filter(({ nombre }) => nombre).map(({ codigo, nombre }) => ({ value: codigo, label: nombre }))]} />}
        <Elegir value={filtros.tipo} nombre="Clasificación" onChange={(value) => cambiar({ tipo: value })} options={[{ value: '', label: 'Toda clasificación' }, ...clases.map(({ tipo, texto }) => ({ value: tipo, label: texto }))]} />
      </div>
      {error && !datos ? <ErrorCarga texto={error} reintentar={recargar} /> : (
        <div className="mapa-clientes">
          <MapaMarcas className="mapa-marcas--grande" enfocada={punto ? String(punto.id) : null} alElegir={(id) => setElegido(Number(id))}
            marcas={puntos.map((uno) => ({ id: String(uno.id), latitude: uno.latitude, longitude: uno.longitude, titulo: uno.cliente, color: COLOR[uno.tipo],
              etiqueta: { texto: `${uno.cliente.length > 28 ? `${uno.cliente.slice(0, 27)}…` : uno.cliente}\n${NOMBRE[uno.tipo]}`, clase: `cliente-etiqueta--${uno.tipo.toLowerCase()}` } }))} />
          <ul className="mapa-clientes__leyenda" aria-label="Clientes por clasificación">
            {clases.map(({ tipo, texto, color, total }) => <li key={tipo}><i className="pi pi-user" style={{ background: color }} aria-hidden="true" /><span>{texto}</span><b>{total.toLocaleString('es-PE')}</b></li>)}
          </ul>
          {punto && (
            <section className="mapa-clientes__ficha" aria-label="Cliente elegido" role="status">
              <button type="button" className="mapa-clientes__cerrar" aria-label="Cerrar" onClick={() => setElegido(null)}><i className="pi pi-times" aria-hidden="true" /></button>
              <strong>{punto.cliente}</strong>
              <small>{[NOMBRE[punto.tipo], punto.cartera].filter(Boolean).join(' · ')}</small>
              <p><i className="pi pi-map-marker" aria-hidden="true" /> {punto.direccion}</p>
              <div><Button size="small" label="Ver cliente" onClick={() => { if (celular) navegar(`/clientes/${punto.clienteId}`); else setAbierto(punto.clienteId); }} /><AbrirEnMaps latitude={punto.latitude} longitude={punto.longitude} /></div>
            </section>
          )}
        </div>
      )}
      {abierto !== null && <PanelCliente id={abierto} alCerrar={() => setAbierto(null)} />}
    </div>
  );
}
