import type { ReactNode } from 'react';

import type { Contacto, Punto } from '../../cartera/tipos/cliente';
import { mediosDe } from '../utilidades/medios-contacto';
import './contactos.scss';

export function ListaContactos({ contactos, puntos, acciones }: { contactos: Contacto[]; puntos: Punto[]; acciones: (contacto: Contacto) => ReactNode }) {
  return (
    <ul className="contactos">
      {contactos.map((contacto) => (
        <li key={contacto.id}>
          <div>
            <strong>{contacto.nombre}</strong>
            <small>{[contacto.cargo, puntos.length > 1 && puntos.find(({ id }) => id === contacto.puntoId)?.nombre].filter(Boolean).join(' · ')}</small>
            <p>
              {mediosDe(contacto).map(({ nombre, icono, texto, href, externo }) => (
                <a key={nombre} href={href} {...(externo && { target: '_blank', rel: 'noreferrer' })}><i className={`pi ${icono}`} role="img" aria-label={nombre} /> {texto}</a>
              ))}
            </p>
          </div>
          <div className="contactos__acciones">{acciones(contacto)}</div>
        </li>
      ))}
    </ul>
  );
}
