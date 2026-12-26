import type { Contacto } from '../../cartera/tipos/cliente';
import { mediosDe } from '../utilidades/medios-contacto';
import './contactos.scss';

/** Un contacto para mirar: quién es y cada forma de comunicarse en su fila. `lugar`: dónde atiende, si hay varios puntos. */
export function TarjetaContacto({ contacto, lugar }: { contacto: Contacto; lugar?: string }) {
  return (
    <article className="contacto">
      <header><strong>{contacto.nombre}</strong><small>{[contacto.cargo, lugar].filter(Boolean).join(' · ')}</small></header>
      {mediosDe(contacto).map(({ nombre, icono, texto, href, externo }) => (
        <a key={nombre} href={href} {...(externo && { target: '_blank', rel: 'noreferrer' })}>
          <i className={`pi ${icono}`} aria-hidden="true" /><span>{nombre}</span><b>{texto}</b>
        </a>
      ))}
    </article>
  );
}
