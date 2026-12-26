import { ErrorApi } from './api';

/** Baja un archivo de la API. Si algo falla lanza el mensaje, en vez de descargar un archivo con el error adentro. */
export async function descargar(ruta: string, nombre: string): Promise<void> {
  const respuesta = await fetch(`/api${ruta}`).catch(() => { throw new ErrorApi('No hay conexión. Intenta de nuevo cuando vuelva.', 0); });
  if (!respuesta.ok) {
    const { message } = await respuesta.json().catch(() => ({})) as { message?: string };
    throw new ErrorApi(message ?? 'No se pudo crear el archivo.', respuesta.status);
  }
  const url = URL.createObjectURL(await respuesta.blob());
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
