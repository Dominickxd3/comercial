import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useDatos } from '../../../compartido/api/useDatos';
import { cuenta } from '../../../compartido/formato/fechas';
import { MapaMarcas } from '../../../compartido/mapas/MapaMarcas';
import { useCelular } from '../../../compartido/navegacion/useCelular';
import { consulta, useFiltros } from '../../../compartido/navegacion/useFiltros';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { ErrorCarga } from '../../../compartido/plantilla/Estados';
import { PanelCliente } from '../componentes/PanelCliente';
import type { Cartera, Tipo } from '../tipos/cliente';

interface PuntoMapa { id: number; clienteId: number; cliente: string; punto: string; tipo: Tipo; cartera: string | null; latitude: number; longitude: number }
/** Tres colores que también distingue quien no percibe el rojo o el verde; gris para lo que falta clasificar. */
const COLOR: Record<Tipo, string> = { DIRECTO: '#257de0', TERCERO: '#f47230', PRINCIPAL: '#00b894', OTRO: '#5e5e5e', SIN_CLASIFICAR: '#5e5e5e' };
const LEYENDA: [Tipo, string][] = [['DIRECTO', 'Directos'], ['TERCERO', 'Terceros'], ['PRINCIPAL', 'Principales'], ['SIN_CLASIFICAR', 'Sin clasificar']];

export function MapaPage() {
  const navegar = useNavigate();
  const celular = useCelular();
  const [filtros, cambiar] = useFiltros({ cartera: '', tipo: '' });
  const [abierto, setAbierto] = useState<number | null>(null);
  const carteras = useDatos<{ carteras: Cartera[] }>('/carteras').datos?.carteras ?? [];
  const { datos, error, recargar } = useDatos<{ puntos: PuntoMapa[] }>(`/mapa?${consulta(filtros)}`);
  const puntos = datos?.puntos ?? [];
  const elegir = (id: string) => {
    const punto = puntos.find((uno) => String(uno.id) === id);
    if (punto) { if (celular) navegar(`/clientes/${punto.clienteId}`); else setAbierto(punto.clienteId); }
  };
  return (
    <div className="modulo">
      <header className="modulo__titulo"><div><h1>Mapa de clientes</h1><p>{!datos ? 'Buscando los puntos…' : puntos.length === 0 ? 'Todavía no hay direcciones confirmadas aquí.' : `${cuenta(puntos.length, 'dirección confirmada', 'direcciones confirmadas')}. Toca una para abrir el cliente.`}</p></div></header>
      <div className="modulo__barra">
        {carteras.length > 1 && <Elegir value={filtros.cartera} aria-label="Cartera" filter filterPlaceholder="Buscar cartera" panelClassName="lista-carteras" onChange={({ value }) => cambiar({ cartera: value as string })}
          options={[{ value: '', label: 'Todas las carteras' }, ...carteras.filter(({ nombre }) => nombre).map(({ codigo, nombre }) => ({ value: codigo, label: nombre }))]} />}
        <Elegir value={filtros.tipo} aria-label="Clasificación" onChange={({ value }) => cambiar({ tipo: value as string })} options={[{ value: '', label: 'Toda clasificación' }, ...LEYENDA.map(([value, label]) => ({ value, label }))]} />
        <p className="leyenda">{LEYENDA.map(([tipo, texto]) => <span key={tipo}><i style={{ '--color': COLOR[tipo] } as object} /> {texto}</span>)}</p>
      </div>
      {error && !datos ? <ErrorCarga texto={error} reintentar={recargar} />
        : <MapaMarcas className="mapa-marcas--grande" alElegir={elegir} marcas={puntos.map((uno) => ({ id: String(uno.id), latitude: uno.latitude, longitude: uno.longitude, titulo: `${uno.cliente} · ${uno.punto}`, color: COLOR[uno.tipo] }))} />}
      {abierto !== null && <PanelCliente id={abierto} alCerrar={() => setAbierto(null)} />}
    </div>
  );
}
