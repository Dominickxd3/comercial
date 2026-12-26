import type { Contacto } from '../../cartera/tipos/cliente';

export interface Medio { nombre: string; icono: string; texto: string; href: string; externo: boolean }

/** «987 654 321»: un celular se lee mejor de tres en tres. */
const legible = (numero: string): string => numero.replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3');

/** Cómo comunicarse con la persona. Un celular peruano necesita el 51 para abrirse en WhatsApp. */
export function mediosDe({ telefono, whatsapp, correo }: Pick<Contacto, 'telefono' | 'whatsapp' | 'correo'>): Medio[] {
  return [
    telefono && { nombre: 'Teléfono', icono: 'pi-phone', texto: legible(telefono), href: `tel:${telefono}`, externo: false },
    whatsapp && { nombre: 'WhatsApp', icono: 'pi-whatsapp', texto: legible(whatsapp), href: `https://wa.me/${whatsapp.replace(/\D/g, '').replace(/^(9\d{8})$/, '51$1')}`, externo: true },
    correo && { nombre: 'Correo', icono: 'pi-envelope', texto: correo, href: `mailto:${correo}`, externo: false },
  ].filter((medio): medio is Medio => Boolean(medio));
}
