import type { Contacto, Punto } from '../../cartera/tipos/cliente';
import type { DatosPunto } from '../../puntosEntrega/servicios/puntos.service';
import type { DatosContacto } from '../servicios/cola';

const texto = (valor: string | null | undefined): string => (valor ?? '').replace(/\s+/g, ' ').trim();
const lugar = (latitude: number | null | undefined, longitude: number | null | undefined): string => (latitude == null || longitude == null ? '' : `${latitude.toFixed(6)},${longitude.toFixed(6)}`);

/** Lo que está en el servidor es justo lo que se quería guardar. */
export const mismoPunto = (punto: Punto, datos: DatosPunto): boolean =>
  lugar(punto.latitude, punto.longitude) === lugar(datos.punto?.latitude, datos.punto?.longitude)
  && (['nombre', 'direccion', 'departamento', 'provincia', 'distrito', 'referencia', 'horario', 'notas'] as const).every((campo) => texto(punto[campo]) === texto(datos[campo]));

export const mismoContacto = (contacto: Contacto, datos: DatosContacto): boolean =>
  (['nombre', 'telefono', 'whatsapp', 'correo'] as const).every((campo) => texto(contacto[campo]).toLowerCase() === texto(datos[campo]).toLowerCase());
