import type { Contacto } from '../../cartera/tipos/cliente';
import type { CampoContacto } from './falta-contacto';

const texto = (valor: string | null): string => (valor ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim().toLowerCase();
/** Con o sin el 51 de Perú es el mismo número. */
const numero = (valor: string | null): string => (valor ?? '').replace(/\D/g, '').replace(/^51(?=\d{9}$)/, '');

export interface Repetido { contacto: Contacto; coincide: string[]; igual: boolean }

/** El contacto del cliente que ya tiene esos datos; primero el idéntico. `propio` es el que se está editando. */
export function contactoRepetido(datos: Record<Exclude<CampoContacto, 'cargo'>, string>, contactos: Contacto[], propio: number | null): Repetido | null {
  const parecidos = contactos.filter(({ id }) => id !== propio).map((contacto): Repetido => {
    const numeros = [numero(contacto.telefono), numero(contacto.whatsapp)];
    const esta = (valor: string) => numero(valor) !== '' && numeros.includes(numero(valor));
    const mismo = { nombre: texto(contacto.nombre) === texto(datos.nombre), correo: texto(datos.correo) !== '' && texto(contacto.correo) === texto(datos.correo) };
    return {
      contacto,
      coincide: [mismo.nombre && 'nombre', esta(datos.telefono) && 'teléfono', esta(datos.whatsapp) && 'WhatsApp', mismo.correo && 'correo'].filter((uno) => uno !== false),
      igual: mismo.nombre && texto(contacto.correo) === texto(datos.correo) && numeros[0] === numero(datos.telefono) && numeros[1] === numero(datos.whatsapp),
    };
  }).filter(({ coincide }) => coincide.length > 0);
  return parecidos.find(({ igual }) => igual) ?? parecidos[0] ?? null;
}
