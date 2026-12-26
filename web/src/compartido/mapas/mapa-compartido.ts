import { SIN_CONTROLES_GOOGLE } from './controles';

/** Lo que nadie usa se guarda y se vuelve a prestar; solo se crea otro si todos están en uso. */
export function crearReserva<T>(crear: () => T): { tomar: () => T; dejar: (uno: T) => void } {
  const libres: T[] = [];
  return { tomar: () => libres.pop() ?? crear(), dejar: (uno) => { if (!libres.includes(uno)) libres.push(uno); } };
}

const reserva = crearReserva(() => {
  const caja = document.createElement('div');
  caja.style.cssText = 'width:100%;height:100%';
  return { caja, mapa: new google.maps.Map(caja, { ...SIN_CONTROLES_GOOGLE, gestureHandling: 'greedy', streetViewControl: false, fullscreenControl: true, clickableIcons: false }) };
});

/**
 * Google cobra cada mapa que se crea, no cada vez que se mira. Por eso el mismo pasa de una pantalla a otra: se carga una vez por visita.
 * Quien lo pide quita lo que dibujó antes de devolverlo.
 */
export function pedirMapa(lugar: HTMLElement, opciones: google.maps.MapOptions): { mapa: google.maps.Map; devolver: () => void } {
  const uno = reserva.tomar();
  lugar.append(uno.caja);
  uno.mapa.setOptions({ mapTypeId: 'roadmap', mapTypeControl: false, ...opciones });
  return { mapa: uno.mapa, devolver: () => { uno.caja.remove(); reserva.dejar(uno); } };
}
