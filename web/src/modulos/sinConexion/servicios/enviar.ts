import { api, ErrorApi } from '../../../compartido/api/api';
import type { Contacto, Punto } from '../../cartera/tipos/cliente';
import { mismoContacto, mismoPunto } from '../utilidades/comparar';
import type { Envio } from './cola';

const puntosDe = async (ruta: string): Promise<Punto[]> => (await api<{ puntos: Punto[] }>(`${ruta}/puntos`)).puntos;

/**
 * Envía un guardado. Se puede repetir sin duplicar: si la respuesta anterior se perdió en el camino, reconoce que ya estaba.
 * `motivo` queda en el historial cuando se registró sin conexión. Devuelve el id del punto o del contacto.
 */
export async function enviar(envio: Envio, motivo: string | null = null): Promise<number> {
  const { ruta } = envio;
  if (envio.tipo === 'PUNTO') {
    const { datos, puntoId, version, equipo } = envio;
    const cuerpo = { ...datos, equipo, motivo };
    const actualizar = async (id: number, conVersion: string) => { await api(`${ruta}/puntos/${id}`, { metodo: 'PUT', cuerpo: { ...cuerpo, version: conVersion } }); return id; };
    if (puntoId !== null) {
      try { return await actualizar(puntoId, version); } catch (error) {
        if (!(error instanceof ErrorApi) || error.estado !== 409) throw error;
        const actual = (await puntosDe(ruta)).find(({ id }) => id === puntoId);
        if (actual && mismoPunto(actual, datos)) return puntoId;
        throw error;
      }
    }
    const lista = await puntosDe(ruta);
    const igual = lista.find((punto) => mismoPunto(punto, datos));
    if (igual) return igual.id;
    if (datos.principal && lista[0]) {
      // Las fotos crearon antes un borrador sin lugar: se completa ese mismo
      if (lista[0].latitude === null && lista[0].estado === 'BORRADOR') return actualizar(lista[0].id, lista[0].version);
      throw new ErrorApi('Otra persona ya registró la ubicación de este cliente. Ábrelo para comparar antes de cambiarla.', 409);
    }
    return (await api<{ id: number }>(`${ruta}/puntos`, { metodo: 'POST', cuerpo })).id;
  }
  if (envio.tipo === 'FOTO') {
    // Sin punto todavía, crea un borrador: las fotos no esperan a la ubicación
    const id = envio.puntoId ?? (await puntosDe(ruta))[0]?.id
      ?? (await api<{ id: number }>(`${ruta}/puntos`, { metodo: 'POST', cuerpo: { ...envio.borrador, soloFoto: true, equipo: envio.equipo, motivo } })).id;
    const formulario = new FormData();
    // Los campos van antes del archivo: el servidor los lee en ese orden
    formulario.set('tipo', envio.muestra);
    formulario.set('origen', envio.origen);
    formulario.set('clave', envio.clave);
    formulario.set('equipo', JSON.stringify(envio.equipo));
    if (motivo) formulario.set('motivo', motivo);
    formulario.set('foto', envio.imagen, 'foto.jpg');
    await api(`${ruta}/puntos/${id}/fotos`, { metodo: 'POST', cuerpo: formulario });
    if (envio.reemplaza) await api(`/fotos/${envio.reemplaza}`, { metodo: 'DELETE', cuerpo: { equipo: envio.equipo } }).catch((error: unknown) => { if (!(error instanceof ErrorApi) || error.estado !== 404) throw error; });
    return id;
  }
  const { contactoId, datos, equipo } = envio;
  const cuerpo = { ...datos, equipo, motivo };
  if (contactoId !== null) { await api(`${ruta}/contactos/${contactoId}`, { metodo: 'PUT', cuerpo }); return contactoId; }
  const igual = (await api<{ contactos: Contacto[] }>(`${ruta}/contactos`)).contactos.find((contacto) => mismoContacto(contacto, datos));
  return igual?.id ?? (await api<{ id: number }>(`${ruta}/contactos`, { metodo: 'POST', cuerpo })).id;
}
export const versionDe = async (ruta: string, puntoId: number): Promise<string | null> => (await puntosDe(ruta)).find(({ id }) => id === puntoId)?.version ?? null;
