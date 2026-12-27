import { obtenerPunto, type Punto, type SinPunto } from './ubicacion';

/** Con un margen mayor (una PC sin GPS) el lugar es solo una zona. */
export const MARGEN_UTIL_M = 1_000;
export const ZOOM_CERCA = 16;
/** El ícono con que Google Maps marca «Tu ubicación». */
export const MIRA = 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm8.94 3A8.99 8.99 0 0 0 13 3.06V1h-2v2.06A8.99 8.99 0 0 0 3.06 11H1v2h2.06A8.99 8.99 0 0 0 11 20.94V23h2v-2.06A8.99 8.99 0 0 0 20.94 13H23v-2h-2.06zM12 19a7 7 0 1 1 0-14 7 7 0 0 1 0 14z';
export const SIN_LUGAR: Record<SinPunto['motivo'], string> = {
  BLOQUEADA: 'El navegador tiene bloqueada la ubicación. Permítela para este sitio.',
  SIN_ACEPTAR: 'Permite la ubicación para verte en el mapa.',
  NO_DISPONIBLE: 'No se pudo obtener tu ubicación. Actívala en este equipo e intenta de nuevo.',
  TIEMPO: 'Tu ubicación está tardando demasiado. Intenta de nuevo.',
};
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

interface Mandos { ubicar: boolean; alFallar: (texto: string) => void; alVer: (punto: Punto) => void; alAcercar: (paso: number) => void }

/** Botones de acercar y alejar y, con `ubicar`, el que centra el mapa en la persona. Los mismos en los dos mapas. */
export function crearBotones({ ubicar, alFallar, alVer, alAcercar }: Mandos): HTMLDivElement {
  const caja = document.createElement('div');
  caja.className = 'mapa-controles';
  if (ubicar) {
    const centrar = crearBoton('Centrar en mi ubicación', `<path class="lleno" d="${MIRA}"/>`, () => {
      if (centrar.disabled) return;
      centrar.disabled = true;
      void obtenerPunto({ preguntar: true, esperaMs: 10_000, pronto: true, antiguedadMs: 60_000 }).then((yo) => {
        centrar.disabled = false;
        if ('motivo' in yo) alFallar(SIN_LUGAR[yo.motivo]); else alVer(yo);
      });
    });
    caja.append(crearGrupo(centrar));
  }
  caja.append(crearGrupo(crearBoton('Acercar', '<path d="M12 5v14M5 12h14"/>', () => alAcercar(1)), crearBoton('Alejar', '<path d="M5 12h14"/>', () => alAcercar(-1))));
  return caja;
}
