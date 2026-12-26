import { ErrorApi } from '../../../compartido/api/api';
import { FOTO_VACIA, lienzoVacio } from './foto-vacia';

const MAX_LADO = 1_280;

/** Achica la foto en el equipo para gastar menos datos. Si el navegador no puede leerla, va tal cual y decide el servidor. No acepta una imagen de un solo color. */
export async function reducirFoto(archivo: File): Promise<Blob> {
  try {
    const imagen = await createImageBitmap(archivo);
    const escala = Math.min(1, MAX_LADO / Math.max(imagen.width, imagen.height));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(imagen.width * escala);
    lienzo.height = Math.round(imagen.height * escala);
    lienzo.getContext('2d')!.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    imagen.close();
    if (lienzoVacio(lienzo)) throw new ErrorApi(FOTO_VACIA, 422);
    // El servidor la guarda en WebP y más liviana; aquí se cuida la calidad de origen
    return await new Promise<Blob | null>((resolve) => { lienzo.toBlob(resolve, 'image/jpeg', 0.8); }) ?? archivo;
  } catch (error) {
    if (error instanceof ErrorApi) throw error;
    return archivo;
  }
}
