import { useEffect, useState } from 'react';
import { InputText } from 'primereact/inputtext';

const PAUSA_MS = 350;

/** Buscador que espera a que la persona deje de escribir. */
export function Buscar({ valor, alBuscar, texto }: { valor: string; alBuscar: (texto: string) => void; texto: string }) {
  const [escrito, setEscrito] = useState(valor);
  useEffect(() => {
    if (escrito.trim() === valor) return;
    const espera = window.setTimeout(() => alBuscar(escrito.trim()), PAUSA_MS);
    return () => window.clearTimeout(espera);
  });
  return (
    <div className="buscar">
      <i className="pi pi-search" aria-hidden="true" />
      <InputText type="search" value={escrito} onChange={(event) => setEscrito(event.target.value)} placeholder={texto} aria-label={texto} enterKeyHint="search" maxLength={60} />
    </div>
  );
}
