import { useEffect, useRef, useState } from 'react';

import { escribir } from '../../../compartido/formulario/escribir';
import { type PlaceResult, searchPlaces, type Sugerencia } from '../servicios/lugares.service';
import { placeErrorText } from '../utilidades/place-errors';

type Estado = { fase: 'buscando' } | { fase: 'listo'; lugares: Sugerencia[]; texto: string } | { fase: 'error'; mensaje: string };

/** Busca en Google solo al presionar «Buscar» o Enter, nunca mientras se escribe. Elegir un resultado lleva el mapa a esa dirección. */
export function Buscador({ inicial, enfocar = false, alElegir }: { inicial: string; enfocar?: boolean; alElegir: (lugar: PlaceResult) => void }) {
  const [texto, setTexto] = useState(inicial);
  const [estado, setEstado] = useState<Estado | null>(null);
  /** Solo cuenta la última búsqueda: una respuesta atrasada no la reemplaza. */
  const ultima = useRef(0);

  // Como en Google Maps, la lista se cierra al tocar fuera
  const caja = useRef<HTMLDivElement>(null);
  const abierto = estado !== null;
  useEffect(() => {
    if (!abierto) return;
    const alTocar = (event: PointerEvent) => { if (!caja.current?.contains(event.target as Node)) { ultima.current += 1; setEstado(null); } };
    document.addEventListener('pointerdown', alTocar);
    return () => document.removeEventListener('pointerdown', alTocar);
  }, [abierto]);

  async function buscar() {
    const buscado = texto.trim();
    if (buscado.length < 3) return;
    const turno = ++ultima.current;
    setEstado({ fase: 'buscando' });
    let siguiente: Estado;
    try { siguiente = { fase: 'listo', lugares: await searchPlaces(buscado), texto: buscado }; } catch (reason) { siguiente = { fase: 'error', mensaje: placeErrorText(reason) }; }
    if (turno === ultima.current) setEstado(siguiente);
  }
  async function elegir(sugerencia: Sugerencia) {
    const turno = ++ultima.current;
    setEstado({ fase: 'buscando' });
    let lugar: PlaceResult | null = null;
    let mensaje = 'Google no dio la ubicación de ese lugar. Elige otro o toca el mapa.';
    try { lugar = await sugerencia.abrir(); } catch (reason) { mensaje = placeErrorText(reason); }
    if (turno !== ultima.current) return;
    if (!lugar) { setEstado({ fase: 'error', mensaje }); return; }
    cerrar(lugar.name);
    alElegir(lugar);
  }
  function cerrar(nuevo: string) {
    ultima.current += 1;
    setTexto(nuevo);
    setEstado(null);
  }

  return (
    <div className="buscador" role="search" ref={caja}>
      <label htmlFor="buscar-lugar">Buscar dirección</label>
      <div className={`buscador__caja ${abierto ? 'buscador__caja--abierta' : ''}`}>
        <div className="buscador__fila">
          <input id="buscar-lugar" type="text" autoFocus={enfocar} value={texto} placeholder="Busca en Google Maps" maxLength={200} enterKeyHint="search" autoComplete="off"
            {...escribir('direccion', setTexto)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') { event.preventDefault(); void buscar(); }
              if (event.key === 'Escape') setEstado(null);
            }} />
          {texto && <button type="button" aria-label="Limpiar búsqueda" title="Limpiar" onClick={() => cerrar('')}><i className="pi pi-times" aria-hidden="true" /></button>}
          <button type="button" className="buscador__buscar" aria-label="Buscar" title="Buscar" disabled={texto.trim().length < 3 || estado?.fase === 'buscando'} onClick={() => void buscar()}><i className={`pi ${estado?.fase === 'buscando' ? 'pi-spin pi-spinner' : 'pi-search'}`} aria-hidden="true" /></button>
        </div>
        {estado && (
          <div className="buscador__resultados" role="status">
            {estado.fase === 'buscando' && <p>Buscando…</p>}
            {estado.fase === 'error' && <p className="buscador__aviso">{estado.mensaje}</p>}
            {estado.fase === 'listo' && estado.lugares.length === 0 && <p>Google no encontró «{estado.texto}». Prueba con la calle y el distrito, o toca el mapa.</p>}
            {estado.fase === 'listo' && estado.lugares.map((lugar) => (
              <button key={lugar.id} type="button" title={`${lugar.nombre}, ${lugar.detalle}`} onClick={() => void elegir(lugar)}>
                <i className="pi pi-map-marker" aria-hidden="true" /><span><strong>{lugar.nombre}</strong> {lugar.detalle}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
