import { useEffect, useState } from 'react';
import { InputText } from 'primereact/inputtext';

import { useDatos } from '../../../compartido/api/useDatos';
import type { ClienteBreve } from '../tipos/clasificacion';

/** Lo máximo que devuelve la API en una búsqueda. */
const TOPE = 20;

interface Props { clienteId: number; elegido: ClienteBreve | null; alElegir: (principal: ClienteBreve | null) => void }

/** El principal de un tercero: se busca en una lista a la vista y, ya elegido, queda solo él. */
export function ElegirPrincipal({ clienteId, elegido, alElegir }: Props) {
  const [texto, setTexto] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [cambiando, setCambiando] = useState(false);
  useEffect(() => { const espera = setTimeout(() => setBusqueda(texto.trim()), 300); return () => clearTimeout(espera); }, [texto]);
  const { datos, error } = useDatos<{ principales: ClienteBreve[] }>(elegido ? null : `/principales?${new URLSearchParams({ q: busqueda }).toString()}`);
  const lista = datos?.principales.filter(({ id }) => id !== clienteId);

  if (elegido) {
    return (
      <div className="campo">
        <span className="principal__titulo">Su cliente principal</span>
        <div className="principal__elegido">
          <i className="pi pi-check-circle" aria-hidden="true" />
          <span><strong>{elegido.nombre}</strong><small>{elegido.cartera ?? 'Sin cartera'}</small></span>
          <button type="button" autoFocus={cambiando} onClick={() => { setCambiando(true); setTexto(''); alElegir(null); }}>Cambiar</button>
        </div>
      </div>
    );
  }
  return (
    <div className="campo">
      <label htmlFor="k-principal">Su cliente principal</label>
      <div className="principal">
        <div className="principal__buscar">
          <i className="pi pi-search" aria-hidden="true" />
          <InputText id="k-principal" type="search" value={texto} autoComplete="off" autoFocus={cambiando} placeholder="Buscar por nombre, RUC o DNI" aria-describedby="k-principal-ayuda"
            onChange={({ target }) => setTexto(target.value)} onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }} />
        </div>
        <ul className="principal__lista" aria-label="Clientes principales">
          {lista?.map((cliente) => (
            <li key={cliente.id}><button type="button" onClick={() => { setCambiando(true); alElegir(cliente); }}><strong>{cliente.nombre}</strong><small>{cliente.cartera ?? 'Sin cartera'}</small></button></li>
          ))}
          {!lista && <li className="principal__aviso">{error ?? 'Buscando…'}</li>}
          {lista?.length === 0 && <li className="principal__aviso">{busqueda ? 'Ningún cliente principal coincide.' : 'Todavía no hay clientes clasificados como principal.'}</li>}
          {(datos?.principales.length ?? 0) >= TOPE && <li className="principal__aviso">Hay más. Escribe para encontrar el que buscas.</li>}
        </ul>
      </div>
      <small id="k-principal-ayuda" className="ayuda">Si todavía no lo sabes, guarda sin elegirlo y complétalo después.</small>
    </div>
  );
}
