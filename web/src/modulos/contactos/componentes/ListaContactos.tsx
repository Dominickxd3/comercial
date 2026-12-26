import type { ReactNode } from 'react';

import type { Contacto, Punto } from '../../cartera/tipos/cliente';
import './contactos.scss';

export function ListaContactos({ contactos, puntos, acciones }: { contactos: Contacto[]; puntos: Punto[]; acciones?: (contacto: Contacto) => ReactNode }) {
  return (
    <ul className="contactos">
      {contactos.map((contacto) => (
        <li key={contacto.id}>
          <div>
            <strong>{contacto.nombre}</strong>
            <small>{[contacto.cargo, puntos.length > 1 && puntos.find(({ id }) => id === contacto.puntoId)?.nombre].filter(Boolean).join(' · ')}</small>
            <p>
              {contacto.telefono && <a href={`tel:${contacto.telefono}`}><i className="pi pi-phone" aria-hidden="true" /> {contacto.telefono}</a>}
              {contacto.whatsapp && (
                <a href={`https://wa.me/${contacto.whatsapp.replace(/\D/g, '').replace(/^(9\d{8})$/, '51$1')}`} target="_blank" rel="noreferrer">
                  <i className="pi pi-whatsapp" aria-hidden="true" /> {contacto.whatsapp}
                </a>
              )}
              {contacto.correo && <a href={`mailto:${contacto.correo}`}><i className="pi pi-envelope" aria-hidden="true" /> {contacto.correo}</a>}
            </p>
          </div>
          {acciones && <div className="contactos__acciones">{acciones(contacto)}</div>}
        </li>
      ))}
    </ul>
  );
}
