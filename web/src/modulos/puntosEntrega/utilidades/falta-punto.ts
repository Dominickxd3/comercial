import { type Faltantes, vacio } from '../../../compartido/formulario/faltantes';
import { leerHorario } from './horario';

export type CampoPunto = 'nombre' | 'direccion' | 'departamento' | 'provincia' | 'distrito' | 'referencia' | 'horario' | 'punto';
interface Datos { nombre: string; direccion: string; departamento: string | null; provincia: string | null; distrito: string | null; referencia: string; horario: string; punto: unknown }

/** Días y horas completos. Lo que alguien escribió a mano se respeta tal cual. */
function faltaHorario(texto: string): string | null {
  const horario = leerHorario(texto);
  if (!horario) return null;
  const sinHoras = !horario.desde || !horario.hasta;
  if (horario.dias.length === 0) return sinHoras ? 'Marca los días y las horas de visita.' : 'Marca al menos un día de visita.';
  return sinHoras ? 'Elige desde y hasta qué hora se le puede visitar.' : null;
}

/** Todo es obligatorio, salvo las observaciones. */
export function faltaPunto(datos: Datos): Faltantes<CampoPunto> {
  const horario = faltaHorario(datos.horario);
  return {
    ...(!datos.punto && { punto: 'Falta la ubicación: toca el mapa, pulsa «Estoy en el local» o busca la dirección.' }),
    ...(vacio(datos.nombre) && { nombre: 'Escribe el nombre del punto.' }),
    ...(vacio(datos.direccion) && { direccion: 'Escribe la dirección.' }),
    ...(vacio(datos.departamento) && { departamento: 'Elige el departamento.' }),
    ...(vacio(datos.provincia) && { provincia: 'Elige la provincia.' }),
    ...(vacio(datos.distrito) && { distrito: 'Elige el distrito.' }),
    ...(vacio(datos.referencia) && { referencia: 'Escribe una referencia para llegar.' }),
    ...(horario && { horario }),
  };
}
