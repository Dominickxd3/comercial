import type { Cliente } from '../tipos/cliente';

const juntos = (...valores: (string | null)[]) => [...new Set(valores.filter(Boolean))].join(', ');

export function DatosErp({ cliente }: { cliente: Cliente }) {
  const { direccionGuia: guia, direccionFiscal: fiscal } = cliente;
  const direcciones = guia && guia === fiscal ? [['pi-map-marker', 'Dirección de guía y fiscal', guia]] : [['pi-map-marker', 'Dirección de guía', guia], ['pi-file', 'Dirección fiscal', fiscal]];
  const filas = [
    ...direcciones, ['pi-user', 'Contacto', juntos(cliente.contacto1, cliente.contacto2)], ['pi-phone', 'Teléfono', juntos(cliente.telefono1, cliente.telefono2)],
    ['pi-envelope', 'Correo', juntos(cliente.correo1, cliente.correo2)], ['pi-briefcase', 'Cartera', cliente.cartera],
  ].filter(([, , valor]) => valor);
  if (filas.length === 0) return <p className="bloque__nota">Este cliente todavía no tiene dirección ni contacto de origen.</p>;
  return <dl className="datos">{filas.map(([icono, nombre, valor]) => <div key={nombre}><i className={`pi ${icono}`} aria-hidden="true" /><dt>{nombre}</dt><dd>{valor}</dd></div>)}</dl>;
}
