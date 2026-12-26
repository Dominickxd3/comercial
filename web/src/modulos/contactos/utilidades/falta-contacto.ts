import { type Faltantes, vacio } from '../../../compartido/formulario/faltantes';

export type CampoContacto = 'nombre' | 'cargo' | 'telefono' | 'whatsapp' | 'correo';

const numeroMal = (texto: string) => !/^\+?\d{6,15}$/.test(texto.replace(/[\s()-]/g, ''));

/** Todos los datos del contacto son obligatorios. */
export function faltaContacto(datos: Record<CampoContacto, string>): Faltantes<CampoContacto> {
  const numero = (campo: 'telefono' | 'whatsapp', nombre: string) => (vacio(datos[campo]) ? { [campo]: `Escribe el ${nombre}.` } : numeroMal(datos[campo]) ? { [campo]: 'Escribe solo números, de 6 a 15.' } : {});
  return {
    ...(vacio(datos.nombre) && { nombre: 'Escribe el nombre completo.' }),
    ...(vacio(datos.cargo) && { cargo: 'Elige el cargo o función.' }),
    ...numero('telefono', 'teléfono'), ...numero('whatsapp', 'WhatsApp'),
    ...(vacio(datos.correo) ? { correo: 'Escribe el correo.' } : !/^\S+@\S+\.\S+$/.test(datos.correo.trim()) && { correo: 'El correo no es válido. Ej.: compras@empresa.com' }),
  };
}
