import { type Faltantes, vacio } from '../../../compartido/formulario/faltantes';

export type CampoPunto = 'nombre' | 'direccion' | 'departamento' | 'provincia' | 'distrito' | 'referencia' | 'punto';
interface Datos { nombre: string; direccion: string; departamento: string | null; provincia: string | null; distrito: string | null; referencia: string; punto: unknown }

/** Todo es obligatorio, salvo el horario y las observaciones. */
export function faltaPunto(datos: Datos): Faltantes<CampoPunto> {
  return {
    ...(!datos.punto && { punto: 'Falta el marcador: busca la dirección o toca el mapa.' }),
    ...(vacio(datos.nombre) && { nombre: 'Escribe el nombre del punto.' }),
    ...(vacio(datos.direccion) && { direccion: 'Escribe la dirección.' }),
    ...(vacio(datos.departamento) && { departamento: 'Elige el departamento.' }),
    ...(vacio(datos.provincia) && { provincia: 'Elige la provincia.' }),
    ...(vacio(datos.distrito) && { distrito: 'Elige el distrito.' }),
    ...(vacio(datos.referencia) && { referencia: 'Escribe una referencia para llegar.' }),
  };
}
