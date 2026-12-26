import { puntoAzul } from './marcadores';
import { obtenerPunto, type Punto, type SinPunto } from './ubicacion';

/** Con un margen mayor (una PC sin GPS) el lugar es solo una zona. */
export const MARGEN_UTIL_M = 1_000;
const ZOOM_CERCA = 16;
const SIN_LUGAR: Record<SinPunto['motivo'], string> = {
  BLOQUEADA: 'El navegador tiene bloqueada la ubicación. Permítela para este sitio.',
  SIN_ACEPTAR: 'Permite la ubicación para verte en el mapa.',
  NO_DISPONIBLE: 'No se pudo obtener tu ubicación. Actívala en este equipo e intenta de nuevo.',
  TIEMPO: 'Tu ubicación está tardando demasiado. Intenta de nuevo.',
};
/** Quitan el control de flechas de Google: estos botones lo reemplazan. */
export const SIN_CONTROLES_GOOGLE = { cameraControl: false, zoomControl: false } as const;

export interface MiUbicacion {
  /** Dibuja el punto azul con su margen. */
  dibujar: (punto: Punto) => void;
  /** Lleva el mapa hasta ahí; si el lugar es impreciso, muestra toda la zona. */
  encuadrar: (punto: Punto) => void;
  /** Deja el mapa sin botones ni punto azul, para que lo use otra pantalla. */
  quitar: () => void;
}

function crearBoton(nombre: string, icono: string, alTocar: () => void): HTMLButtonElement {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.title = nombre;
  boton.setAttribute('aria-label', nombre);
  boton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icono}</svg>`;
  boton.addEventListener('click', alTocar);
  return boton;
}

function crearGrupo(...botones: HTMLButtonElement[]): HTMLDivElement {
  const grupo = document.createElement('div');
  grupo.className = 'mapa-controles__grupo';
  grupo.append(...botones);
  return grupo;
}

/** Botones de acercar y alejar y, con `ubicar`, el que centra el mapa en la persona. */
export function ponerControles(mapa: google.maps.Map, { ubicar, alFallar }: { ubicar: boolean; alFallar: (texto: string) => void }): MiUbicacion {
  let marcador: google.maps.Marker | null = null;
  let margen: google.maps.Circle | null = null;
  const dibujar = ({ latitude, longitude, accuracy }: Punto) => {
    const position = { lat: latitude, lng: longitude };
    marcador ??= new google.maps.Marker({ map: mapa, icon: puntoAzul(), zIndex: 1, clickable: false, title: 'Estás aquí' });
    margen ??= new google.maps.Circle({ map: mapa, clickable: false, fillColor: '#4285f4', fillOpacity: 0.12, strokeColor: '#4285f4', strokeOpacity: 0.3, strokeWeight: 1 });
    marcador.setPosition(position);
    margen.setCenter(position);
    margen.setRadius(accuracy);
  };
  const encuadrar = ({ latitude, longitude, accuracy }: Punto) => {
    const zona = accuracy > MARGEN_UTIL_M ? margen?.getBounds() : null;
    if (zona) { mapa.fitBounds(zona); return; }
    mapa.panTo({ lat: latitude, lng: longitude });
    if ((mapa.getZoom() ?? 0) < ZOOM_CERCA) mapa.setZoom(ZOOM_CERCA);
  };

  const caja = document.createElement('div');
  caja.className = 'mapa-controles';
  if (ubicar) {
    const centrar = crearBoton('Centrar en mi ubicación', '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3" class="lleno"/><path d="M12 1.5V5M12 19v3.5M1.5 12H5M19 12h3.5"/>', () => {
      if (centrar.disabled) return;
      centrar.disabled = true;
      void obtenerPunto({ preguntar: true, esperaMs: 10_000, pronto: true, antiguedadMs: 60_000 }).then((yo) => {
        centrar.disabled = false;
        if ('motivo' in yo) { alFallar(SIN_LUGAR[yo.motivo]); return; }
        dibujar(yo);
        encuadrar(yo);
      });
    });
    caja.append(crearGrupo(centrar));
  }
  const cambiarZoom = (paso: number) => () => mapa.setZoom((mapa.getZoom() ?? 11) + paso);
  caja.append(crearGrupo(crearBoton('Acercar', '<path d="M12 5v14M5 12h14"/>', cambiarZoom(1)), crearBoton('Alejar', '<path d="M5 12h14"/>', cambiarZoom(-1))));
  const esquina = mapa.controls[google.maps.ControlPosition.RIGHT_BOTTOM]!;
  esquina.push(caja);
  return { dibujar, encuadrar, quitar: () => { esquina.clear(); marcador?.setMap(null); margen?.setMap(null); } };
}
