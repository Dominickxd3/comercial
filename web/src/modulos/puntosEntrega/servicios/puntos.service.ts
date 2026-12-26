import { limpiar } from '../../../compartido/formulario/escribir';
import { api } from '../../../compartido/api/api';
import { equipoActual } from '../../../compartido/mapas/ubicacion';
import type { Cliente, Evaluacion, Foto, Punto } from '../../cartera/tipos/cliente';
import type { Coordenadas } from '../componentes/MapaPunto';
import { registrar, type Resultado } from '../../sinConexion/servicios/sincronizar';
import { reducirFoto } from '../utilidades/reducir-foto';

export interface DatosPunto {
  nombre: string; direccion: string; departamento: string | null; provincia: string | null; distrito: string | null;
  referencia: string; horario: string; notas: string; principal: boolean; punto: Coordenadas | null; google: (Coordenadas & { placeId: string | null }) | null;
  /** Dirección que Google da donde está el marcador. */
  marcador: { direccion: string | null; distrito: string | null } | null;
  /** La persona dijo que el marcador está bien aunque no coincida con la dirección. */
  diferenciaAceptada: boolean;
}

/** La dirección es obligatoria en la base; esta marca a un punto que nació con sus fotos, antes que su dirección. */
export const SIN_DIRECCION = 'Dirección por completar';
export const direccionErp = (cliente: Cliente): string => limpiar('direccion', cliente.direccionGuia ?? cliente.direccionFiscal ?? '');

const coordenadas = (latitude: number | null, longitude: number | null): Coordenadas | null =>
  (latitude === null || longitude === null ? null : { latitude, longitude });

export function datosDe(punto: Punto | null, cliente: Cliente, primero: boolean): DatosPunto {
  if (!punto) {
    return { nombre: primero ? 'Local' : '', direccion: primero ? direccionErp(cliente) : '', departamento: null, provincia: null, distrito: null,
      referencia: '', horario: '', notas: '', principal: primero, punto: null, google: null, marcador: null, diferenciaAceptada: false };
  }
  const google = coordenadas(punto.googleLatitude, punto.googleLongitude);
  return {
    nombre: limpiar('texto', punto.nombre), direccion: punto.direccion === SIN_DIRECCION ? '' : limpiar('direccion', punto.direccion), departamento: punto.departamento, provincia: punto.provincia,
    distrito: punto.distrito, referencia: limpiar('texto', punto.referencia ?? ''), horario: punto.horario ?? '', notas: limpiar('texto', punto.notas ?? ''), principal: punto.principal,
    punto: coordenadas(punto.latitude, punto.longitude), google: google && { ...google, placeId: null },
    marcador: punto.direccionMarcador || punto.distritoMarcador ? { direccion: punto.direccionMarcador, distrito: punto.distritoMarcador } : null,
    // Si se guardó con diferencias es porque alguien las aceptó
    diferenciaAceptada: punto.evaluacion?.estado === 'REVISAR',
  };
}

export const evaluar = (ruta: string, datos: DatosPunto, senal: AbortSignal): Promise<Evaluacion> =>
  api<Evaluacion>(`${ruta}/puntos/evaluacion`, { metodo: 'POST', cuerpo: { ...datos, nombre: datos.nombre || 'Local' }, senal });

/** Guarda solo la ubicación. El servidor confirma el punto si ya tiene marcador y foto. */
export async function guardarUbicacion(cuenta: string, ruta: string, cliente: Cliente, existente: { id: number; version: string } | null, datos: DatosPunto): Promise<Resultado> {
  return registrar(cuenta, { tipo: 'PUNTO', ruta, clienteId: cliente.id, cliente: cliente.nombre, puntoId: existente?.id ?? null, version: existente?.version ?? '', datos, equipo: await equipoActual() });
}

export interface FotoNueva { archivo: File; tipo: Foto['tipo']; origen: Foto['origen']; reemplaza: string | null }
/** Sube una foto; sin punto todavía, nace un borrador con ella. */
export async function subirFoto(cuenta: string, ruta: string, cliente: Cliente, puntoId: number | null, foto: FotoNueva): Promise<Resultado> {
  const [imagen, equipo] = await Promise.all([reducirFoto(foto.archivo), equipoActual()]);
  return registrar(cuenta, {
    tipo: 'FOTO', ruta, clienteId: cliente.id, cliente: cliente.nombre, puntoId, clave: crypto.randomUUID(), muestra: foto.tipo, origen: foto.origen, imagen, equipo, reemplaza: foto.reemplaza,
    borrador: { ...datosDe(null, cliente, true), direccion: direccionErp(cliente) || SIN_DIRECCION },
  });
}

export const reenviar = async (ruta: string, punto: Punto): Promise<void> => {
  await api(`${ruta}/puntos/${punto.id}/confirmar`, { metodo: 'POST', cuerpo: { version: punto.version, equipo: await equipoActual() } });
};
