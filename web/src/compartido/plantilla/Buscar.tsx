import { useEffect, useState } from 'react';
import { InputText } from 'primereact/inputtext';

import { type Escritura, escribir } from '../formulario/escribir';

const PAUSA_MS = 350;

/** Buscador que espera a que la persona deje de escribir. */
export function Buscar({ valor, alBuscar, texto, acepta = 'texto' }: { valor: string; alBuscar: (texto: string) => void; texto: string; acepta?: Escritura }) {
  const [escrito, setEscrito] = useState(valor);
  // Si el filtro cambia desde fuera (una notificación, «Limpiar»), el campo lo muestra
  useEffect(() => { setEscrito((antes) => (antes.trim() === valor ? antes : valor)); }, [valor]);
  useEffect(() => {
    if (escrito.trim() === valor) return;
    const espera = window.setTimeout(() => alBuscar(escrito.trim()), PAUSA_MS);
    return () => window.clearTimeout(espera);
  });
  return (
    <div className="buscar">
      <i className="pi pi-search" aria-hidden="true" />
      <InputText type="search" value={escrito} {...escribir(acepta, setEscrito)} placeholder={texto} aria-label={texto} enterKeyHint="search" maxLength={60} />
    </div>
  );
}
