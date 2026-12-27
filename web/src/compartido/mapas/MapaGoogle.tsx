import { flushSync } from 'react-dom';
import { type PointerEvent as Toque, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useAvisos } from '../avisos/AvisosContext';
import { MARGEN_UTIL_M, MIRA, SIN_LUGAR } from './controles';
import { acercarHacia, agrupar, desdeElCentro, direccionMapa, encuadre, type Lugar, lugarEn, type Vista, ZOOM_MAX, ZOOM_MIN } from './google-libre';
import { IconoCliente, type MarcaGoogle } from './IconoCliente';
import { obtenerPunto, type Punto } from './ubicacion';
import { useHojas } from './useHojas';

interface Props {
  marcas: MarcaGoogle[];
  /** El mapa va a este cliente y abre su tarjeta. */
  elegida?: string | null;
  alElegir?: (id: string) => void;
  /** Con él, el ícono se arrastra y tocar el mapa lo lleva ahí. */
  alMover?: (lugar: Lugar) => void;
  /** Cada vez que cambia, el mapa vuelve a sus clientes. */
  centrado?: number;
  /** Pantalla de solo mapa: un dedo mueve en todas direcciones. En una ficha, hacia arriba y abajo desplaza la página. */
  libre?: boolean;
  /** Muestra dónde está la persona y el botón para ir ahí. */
  conUbicacion?: boolean;
  /** Dónde se abre si no hay clientes. */
  inicio?: Lugar | null;
}
interface Tamano { ancho: number; alto: number }

const LIMA: Lugar = { latitude: -12.0464, longitude: -77.0428 };
const ZOOM_CALLE = 17;
/** Arriba Google pone «Abrir en Maps», que ya está en un botón del portal: esa franja queda fuera de la caja (ver `.mapa-google iframe`). */
const FRANJA = 56;
const enHoja = (vista: Vista): Vista => ({ ...vista, ...lugarEn(vista, 0, -FRANJA / 2, vista.zoom) });
const quieto = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * El mapa de Google insertado como página: no usa la clave y no cobra. Google no deja dibujar dentro, así que los íconos van encima
 * y una lámina transparente recibe los gestos: al soltar se pide el mapa del lugar nuevo y cada ícono sigue sobre su punto.
 */
export function MapaGoogle(props: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const [tamano, setTamano] = useState<Tamano | null>(null);
  useLayoutEffect(() => {
    const medir = () => { if (caja.current?.clientWidth) setTamano({ ancho: caja.current.clientWidth, alto: caja.current.clientHeight }); };
    medir();
    const vigia = new ResizeObserver(medir);
    vigia.observe(caja.current!);
    return () => vigia.disconnect();
  }, []);
  return <div ref={caja} className={`mapa-google ${props.libre ? 'mapa-google--libre' : ''}`}>{tamano && <Mapa {...props} tamano={tamano} />}</div>;
}

function Mapa({ marcas, elegida = null, alElegir, alMover, centrado = 0, libre = false, conUbicacion = false, inicio = null, tamano }: Props & { tamano: Tamano }) {
  const { ancho, alto } = tamano;
  const todas = (): Lugar & { zoom: number } => marcas.length > 0 ? encuadre(marcas, ancho, alto) : inicio ? { ...inicio, zoom: 16 } : { ...LIMA, zoom: 11 };
  const [vista, setVista] = useState<Vista>(() => ({ ...todas(), satelite: false }));
  // Lo que se ve es más grande que la caja: al arrastrar o alejar ya hay calles alrededor, y los botones que dibuja Google quedan fuera
  const [hojas, cargada] = useHojas(vista, 120);
  // De otra hoja, fija y del tamaño de la caja, se muestran solo el logo, los créditos y la miniatura de satélite: nunca se desplazan con el mapa
  const [marcos, marcoCargado] = useHojas(vista, 450);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [yo, setYo] = useState<Punto | null>(null);
  const [ubicando, setUbicando] = useState(false);
  const { error } = useAvisos();
  const lamina = useRef<HTMLDivElement>(null);
  const capa = useRef<HTMLDivElement>(null);
  const creditos = useRef<HTMLDivElement>(null);
  /** Mientras el mapa se mueve, los créditos se apagan: vuelven sobre el mapa nuevo. */
  const apagar = (si: boolean) => { if (creditos.current) creditos.current.style.opacity = si ? '0' : ''; };

  // Mismos clientes, mismo encuadre: refrescar los datos no debe mover el mapa, y mover el ícono tampoco
  const clave = `${marcas.map(({ latitude, longitude }) => `${latitude},${longitude}`).join('|')}#${centrado}`;
  const anterior = useRef(clave);
  const propio = useRef('');
  useEffect(() => {
    if (anterior.current === clave) return;
    anterior.current = clave;
    if (propio.current === clave) return;
    setAbierta(null);
    setVista((antes) => ({ ...todas(), satelite: antes.satelite }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  // Lo tocado en el mapa ya está a la vista: solo se viaja a lo que se eligió fuera
  const tocada = useRef<string | null>(null);
  useEffect(() => {
    const marca = elegida === null ? undefined : marcas.find(({ id }) => id === elegida);
    if (marca && tocada.current !== elegida) {
      setAbierta(marca.id);
      setVista((antes) => ({ ...antes, latitude: marca.latitude, longitude: marca.longitude, zoom: Math.max(antes.zoom, ZOOM_CALLE) }));
    }
    tocada.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elegida, clave]);

  // El gesto mueve la capa entera sin volver a dibujarla; al cambiar la vista vuelve a su sitio y, si se acercó, crece con suavidad
  const foco = useRef({ x: 0, y: 0, escala: 1 });
  const zoomPrevio = useRef(vista.zoom);
  /** La rueda en marcha: hacia dónde, cuánto se acercó ya y a cuánto va. */
  const rueda = useRef<{ x: number; y: number; va: number; meta: number; ultimo: number } | null>(null);
  const zoomActual = useRef(vista.zoom);
  zoomActual.current = vista.zoom;
  useLayoutEffect(() => {
    const { x, y, escala } = foco.current;
    const cambio = 2 ** (zoomPrevio.current - vista.zoom) * escala;
    zoomPrevio.current = vista.zoom;
    foco.current = { x: 0, y: 0, escala: 1 };
    rueda.current = null;
    apagar(false);
    if (!capa.current) return;
    capa.current.style.removeProperty('--inversa');
    capa.current.style.transition = '';
    capa.current.style.transform = '';
    if (Math.abs(cambio - 1) > 0.01 && cambio > 0.2 && cambio < 5 && !quieto()) {
      capa.current.style.transformOrigin = `calc(50% + ${x}px) calc(50% + ${y}px)`;
      capa.current.animate([{ transform: `scale(${cambio})`, '--inversa': 1 / cambio }, { transform: 'scale(1)', '--inversa': 1 }], { duration: 180, easing: 'ease-out' });
    }
  }, [vista]);
  const acercar = (cuanto: number, x = 0, y = 0) => { foco.current = { x, y, escala: 1 }; setVista((antes) => acercarHacia(antes, antes.zoom + cuanto, x, y)); };

  const delCentro = ({ clientX, clientY }: { clientX: number; clientY: number }) => { const r = lamina.current!.getBoundingClientRect(); return { x: clientX - r.left - r.width / 2, y: clientY - r.top - r.height / 2 }; };
  // La rueda acerca de forma continua, como en Google: el mapa crece bajo el puntero y al detenerse se pide el nuevo
  useEffect(() => {
    const zona = capa.current;
    if (!zona) return;
    let [cuadro, fuera] = [0, 0];
    const terminar = () => {
      const giro = rueda.current;
      if (!giro) return;
      window.cancelAnimationFrame(cuadro);
      rueda.current = null;
      asentar.current = null;
      const pasos = Math.round(giro.meta) || (Math.abs(giro.meta) > 0.15 ? Math.sign(giro.meta) : 0);
      foco.current = { x: giro.x, y: giro.y, escala: 2 ** giro.va };
      setVista((antes) => acercarHacia(antes, antes.zoom + pasos, giro.x, giro.y));
    };
    const avanzar = () => {
      const giro = rueda.current;
      if (!giro) return;
      giro.va += (giro.meta - giro.va) * (quieto() ? 1 : 0.28);
      const escala = 2 ** giro.va;
      zona.style.transformOrigin = `calc(50% + ${giro.x}px) calc(50% + ${giro.y}px)`;
      zona.style.transform = `scale(${escala})`;
      zona.style.setProperty('--inversa', String(1 / escala));
      apagar(true);
      if (performance.now() - giro.ultimo > 170 && Math.abs(giro.meta - giro.va) < 0.02) terminar(); else cuadro = window.requestAnimationFrame(avanzar);
    };
    // Quien viene bajando por la página no se queda atrapado al pasar sobre el mapa
    const enLaPagina = (event: WheelEvent) => { if (!zona.contains(event.target as Node) || event.timeStamp - fuera < 400) fuera = event.timeStamp; };
    const girar = (event: WheelEvent) => {
      if (event.deltaY === 0 || (!libre && event.timeStamp - fuera < 400)) return;
      event.preventDefault();
      if (dedos.current.size > 0) return;
      if (!rueda.current) {
        if (asentar.current) flushSync(asentar.current);
        rueda.current = { ...delCentro(event), va: 0, meta: 0, ultimo: 0 };
        asentar.current = terminar;
        cuadro = window.requestAnimationFrame(avanzar);
      }
      const giro = rueda.current;
      const cuanto = event.deltaMode === 1 ? event.deltaY / 3 : event.deltaY / 100;
      giro.meta = Math.min(ZOOM_MAX - zoomActual.current, 3, Math.max(ZOOM_MIN - zoomActual.current, -3, giro.meta - Math.max(-1, Math.min(1, cuanto))));
      giro.ultimo = performance.now();
    };
    window.addEventListener('wheel', enLaPagina, { capture: true, passive: true });
    zona.addEventListener('wheel', girar, { passive: false });
    return () => { window.cancelAnimationFrame(cuadro); window.removeEventListener('wheel', enLaPagina, { capture: true }); zona.removeEventListener('wheel', girar); };
  }, [libre]);

  // --- Gestos: un dedo arrastra, dos acercan
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const pista = useRef<{ x: number; y: number; t: number }[]>([]);
  /** Termina ya el deslizamiento en curso, para que el toque siguiente parta de lo que se ve. */
  const asentar = useRef<(() => void) | null>(null);
  const gesto = useRef<{ x: number; y: number; distancia: number; varios: boolean } | null>(null);
  const medio = () => {
    const [a, b] = [...dedos.current.values()];
    return b ? { x: (a!.x + b.x) / 2, y: (a!.y + b.y) / 2, distancia: Math.hypot(a!.x - b.x, a!.y - b.y) } : { ...a!, distancia: 0 };
  };
  const tomar = (event: Toque<HTMLDivElement>) => {
    if (event.button !== 0 || dedos.current.size > 1) return;
    if (asentar.current) flushSync(asentar.current);
    pista.current = [];
    event.currentTarget.setPointerCapture(event.pointerId);
    dedos.current.set(event.pointerId, delCentro(event));
    gesto.current = { ...medio(), varios: dedos.current.size > 1 };
  };
  const mover = (event: Toque) => {
    if (!dedos.current.has(event.pointerId) || !gesto.current || !capa.current) return;
    dedos.current.set(event.pointerId, delCentro(event));
    const ahora = medio();
    pista.current = [...pista.current.slice(-5), { x: ahora.x, y: ahora.y, t: event.timeStamp }];
    const escala = gesto.current.varios && gesto.current.distancia > 0 ? ahora.distancia / gesto.current.distancia : 1;
    capa.current.style.transformOrigin = `calc(50% + ${gesto.current.x}px) calc(50% + ${gesto.current.y}px)`;
    capa.current.style.transform = `translate(${ahora.x - gesto.current.x}px, ${ahora.y - gesto.current.y}px) scale(${escala})`;
    capa.current.style.setProperty('--inversa', String(1 / escala));
    apagar(true);
  };
  const soltar = (event: Toque) => {
    const inicial = gesto.current;
    if (!dedos.current.has(event.pointerId) || !inicial) return;
    dedos.current.set(event.pointerId, delCentro(event));
    const ahora = medio();
    dedos.current.clear();
    gesto.current = null;
    const [dx, dy] = [ahora.x - inicial.x, ahora.y - inicial.y];
    if (inicial.varios) {
      const escala = inicial.distancia > 0 ? ahora.distancia / inicial.distancia : 1;
      foco.current = { x: ahora.x, y: ahora.y, escala };
      setVista((antes) => acercarHacia({ ...antes, ...lugarEn(antes, -dx, -dy, antes.zoom) }, antes.zoom + Math.round(Math.log2(escala || 1)), ahora.x, ahora.y));
      return;
    }
    if (Math.hypot(dx, dy) > 3) { deslizar(dx, dy, event.timeStamp); return; }
    if (capa.current) capa.current.style.transform = '';
    apagar(false);
    setAbierta(null);
    if (alMover) llevar(lugarEn(vista, ahora.x, ahora.y, vista.zoom), true);
  };
  /** Como en Google: si se suelta en movimiento, el mapa sigue un poco y frena. */
  function deslizar(dx: number, dy: number, ahora: number) {
    const primera = pista.current.find(({ t }) => ahora - t < 90);
    const ultima = pista.current.at(-1);
    const ms = primera && ultima ? ultima.t - primera.t : 0;
    const impulso = (de: number, a: number) => ms > 8 && ahora - ultima!.t < 50 ? Math.max(-ancho / 4, Math.min(ancho / 4, ((a - de) / ms) * 140)) : 0;
    const [ix, iy] = [impulso(primera?.x ?? 0, ultima?.x ?? 0), impulso(primera?.y ?? 0, ultima?.y ?? 0)];
    let reloj = 0;
    const llegar = () => { window.clearTimeout(reloj); asentar.current = null; setVista((antes) => ({ ...antes, ...lugarEn(antes, -dx - ix, -dy - iy, antes.zoom) })); };
    if (!capa.current || Math.hypot(ix, iy) < 12 || quieto()) { llegar(); return; }
    capa.current.style.transition = 'transform 320ms cubic-bezier(0.15, 0.7, 0.3, 1)';
    capa.current.style.transform = `translate(${dx + ix}px, ${dy + iy}px)`;
    asentar.current = llegar;
    reloj = window.setTimeout(llegar, 330);
  }
  /** La tarjeta entra completa aunque el ícono esté junto al borde. */
  function mostrarTarjeta(x: number, y: number) {
    const corre = (falta: number) => Math.max(0, falta);
    const cx = corre(-x - ancho / 2 + 132) - corre(x - ancho / 2 + 132);
    const cy = corre(-y - alto / 2 + 200);
    if (cx || cy) setVista((antes) => ({ ...antes, ...lugarEn(antes, -cx, -cy, antes.zoom) }));
  }
  const cancelar = () => { apagar(false); dedos.current.clear(); gesto.current = null; if (capa.current) { capa.current.style.transform = ''; capa.current.style.removeProperty('--inversa'); } };

  const cambiarFoto = () => setVista((antes) => ({ ...antes, satelite: !antes.satelite }));
  function llevar({ latitude, longitude }: Lugar, tocando: boolean) {
    const lugar = { latitude: Number(latitude.toFixed(6)), longitude: Number(longitude.toFixed(6)) };
    propio.current = `${lugar.latitude},${lugar.longitude}#${centrado}`;
    alMover?.(lugar);
    // Marcado de lejos, el punto no es exacto: se acerca para poder afinarlo
    if (tocando && vista.zoom < 16) setVista((antes) => ({ ...antes, ...lugar, zoom: ZOOM_CALLE }));
  }

  useEffect(() => {
    if (!conUbicacion) return;
    let vigente = true;
    void obtenerPunto({ preguntar: false, esperaMs: 10_000, pronto: true, antiguedadMs: 60_000 }).then((punto) => { if (vigente && !('motivo' in punto) && punto.accuracy <= MARGEN_UTIL_M) setYo(punto); });
    return () => { vigente = false; };
  }, [conUbicacion]);
  const irAMi = () => {
    setUbicando(true);
    void obtenerPunto({ preguntar: true, esperaMs: 10_000, pronto: true, antiguedadMs: 60_000 }).then((punto) => {
      setUbicando(false);
      if ('motivo' in punto) { error(new Error(SIN_LUGAR[punto.motivo])); return; }
      setYo(punto);
      setVista((antes) => ({ ...antes, latitude: punto.latitude, longitude: punto.longitude, zoom: punto.accuracy > MARGEN_UTIL_M ? 12 : Math.max(antes.zoom, 16) }));
    });
  };

  const donde = conUbicacion && yo && desdeElCentro(yo, vista, vista.zoom);
  return (
    <>
      <div ref={capa} className="mapa-google__capa">
        {hojas.map((hoja) => {
          const { x, y } = desdeElCentro(hoja.vista, vista, vista.zoom);
          return <iframe key={hoja.id} className="mapa-google__calles" title="Mapa de Google" src={direccionMapa(hoja.vista)} tabIndex={-1} onLoad={() => cargada(hoja.id)}
            style={{ opacity: hoja.lista || hojas.length === 1 ? 1 : 0, transform: `translate(${x}px, ${y}px) scale(${2 ** (vista.zoom - hoja.vista.zoom)})` }} />;
        })}
        <div ref={lamina} className="mapa-google__lamina" onPointerDown={tomar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={cancelar}
          onDoubleClick={(event) => { if (alMover) return; const { x, y } = delCentro(event); acercar(1, x, y); }} />
        {donde && <div className="mapa-google__yo" style={{ transform: `translate(${donde.x}px, ${donde.y}px) scale(var(--inversa, 1))` }}><span className="mapa-yo" title="Estás aquí" /></div>}
        {agrupar(marcas, vista, ancho, alto, abierta).map(({ x, y, marcas: juntas }) => juntas.length > 1
          ? <div key={juntas[0]!.id} className="mapa-cliente" style={{ transform: `translate(${x}px, ${y}px) scale(var(--inversa, 1))` }}>
              <button type="button" className="mapa-cliente__grupo" aria-label={`Ver ${juntas.length} clientes de cerca`} onClick={() => setVista((antes) => { const cerca = encuadre(juntas, ancho, alto); return { ...antes, ...cerca, zoom: Math.min(18, Math.max(antes.zoom + 1, cerca.zoom)) }; })}>{juntas.length.toLocaleString('es-PE')}</button></div>
          : <IconoCliente key={juntas[0]!.id} marca={juntas[0]!} x={x} y={y} abierta={abierta === juntas[0]!.id}
              alTocar={() => { const { id } = juntas[0]!; if (abierta !== id && elegida !== id) tocada.current = id; setAbierta(abierta === id ? null : id); if (abierta !== id) { mostrarTarjeta(x, y); alElegir?.(id); } }}
              alSoltar={alMover && ((dx, dy) => llevar(lugarEn(vista, x + dx, y + dy, vista.zoom), false))} />)}
      </div>
      <div ref={creditos} className="mapa-google__creditos">
        {marcos.map((hoja) => <iframe key={hoja.id} title="Créditos de Google" aria-hidden="true" src={direccionMapa(enHoja(hoja.vista))} tabIndex={-1} onLoad={() => marcoCargado(hoja.id)}
          style={{ opacity: hoja.lista && direccionMapa(hoja.vista) === direccionMapa(vista) ? 1 : 0 }} />)}
      </div>
      {/* La miniatura la dibuja Google; este botón transparente va justo encima y recibe el toque */}
      <button type="button" className="mapa-google__foto" title={vista.satelite ? 'Ver el mapa' : 'Ver la foto satelital'} aria-label="Foto satelital" aria-pressed={vista.satelite} onClick={cambiarFoto} />
      <div className="mapa-controles">
        {conUbicacion && <div className="mapa-controles__grupo">
          <button type="button" title="Centrar en mi ubicación" aria-label="Centrar en mi ubicación" disabled={ubicando} onClick={irAMi}>{ubicando ? <i className="pi pi-spin pi-spinner" aria-hidden="true" /> : <svg viewBox="0 0 24 24" aria-hidden="true"><path className="lleno" d={MIRA} /></svg>}</button>
        </div>}
        <div className="mapa-controles__grupo">
          <button type="button" title="Acercar" aria-label="Acercar" disabled={vista.zoom >= ZOOM_MAX} onClick={() => acercar(1)}><i className="pi pi-plus" aria-hidden="true" /></button>
          <button type="button" title="Alejar" aria-label="Alejar" disabled={vista.zoom <= ZOOM_MIN} onClick={() => acercar(-1)}><i className="pi pi-minus" aria-hidden="true" /></button>
        </div>
      </div>
    </>
  );
}
