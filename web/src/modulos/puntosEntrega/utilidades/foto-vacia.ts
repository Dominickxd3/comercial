const PARECIDO = 10;
const CASI_TODA = 0.95;
export const FOTO_VACIA = 'La foto salió de un solo color: la cámara está tapada, apagada o sin luz. Revísala y toma la foto de nuevo.';

/** Con la cámara tapada o apagada la computadora entrega una imagen de un solo color, a veces con un ícono. `pixeles`: RGBA. */
export function esVacia(pixeles: ArrayLike<number>): boolean {
  const total = pixeles.length / 4;
  if (total === 0) return true;
  const luz = Array.from({ length: total }, (_, i) => (pixeles[i * 4]! * 299 + pixeles[i * 4 + 1]! * 587 + pixeles[i * 4 + 2]! * 114) / 1000);
  const medio = [...luz].sort((a, b) => a - b)[Math.floor(total / 2)]!;
  return luz.filter((valor) => Math.abs(valor - medio) <= PARECIDO).length / total >= CASI_TODA;
}

/** Mira una copia pequeña: alcanza para saber si hay algo en la foto. */
export function lienzoVacio(origen: CanvasImageSource): boolean {
  const lienzo = document.createElement('canvas');
  lienzo.width = 64;
  lienzo.height = 48;
  const dibujo = lienzo.getContext('2d', { willReadFrequently: true });
  if (!dibujo) return false;
  dibujo.drawImage(origen, 0, 0, lienzo.width, lienzo.height);
  return esVacia(dibujo.getImageData(0, 0, lienzo.width, lienzo.height).data);
}
