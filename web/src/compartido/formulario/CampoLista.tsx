import { type FocusEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';

import { escribir } from './escribir';
import { filtrar, type Opcion } from './filtrar';

interface Props {
  id: string; value: string | null; opciones: Opcion[]; guia?: string; onChange: (valor: string) => void;
  /** Nombre para el lector de pantalla cuando no hay una etiqueta a la vista. */
  nombre?: string;
  /** Se puede borrar lo elegido y dejarlo vacío. */
  vaciable?: boolean;
  /** Ícono de reloj en lugar de la flecha. */
  reloj?: boolean;
  /** Acepta también lo que no está en la lista: convierte lo escrito en una o más opciones. */
  libre?: (texto: string) => Opcion[];
  /** Dónde empieza la lista cuando todavía no hay nada elegido. */
  empezarEn?: string;
}

/** Se escribe en el mismo campo y la lista se va filtrando. Siempre abre hacia abajo; solo acepta lo que está en ella, salvo con `libre`. */
export function CampoLista({ id, value, opciones, guia, onChange, nombre, vaciable = false, reloj = false, libre, empezarEn }: Props) {
  /** Lo que se está escribiendo; null = se muestra lo ya elegido (en gris mientras la lista está abierta: se escribe encima sin borrar). */
  const [texto, setTexto] = useState<string | null>(null);
  const [abierta, setAbierta] = useState(false);
  const [activa, setActiva] = useState(0);
  /** Con pocas opciones no hace falta el teclado del celular: se toca y listo. */
  const sinTeclado = !libre && opciones.length <= 8;
  const entrada = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const escritas = texto && libre ? libre(texto) : [];
  const visibles = texto === null ? opciones : [...escritas, ...filtrar(opciones, texto).filter(({ value: otra }) => !escritas.some((opcion) => opcion.value === otra))];
  const mostrado = opciones.find((opcion) => opcion.value === value)?.label ?? value ?? '';

  // Si abajo no entra completa se desplaza la página, en vez de abrir hacia arriba
  useEffect(() => {
    if (!abierta) return;
    lista.current?.scrollIntoView({ block: 'nearest' });
  }, [abierta]);
  useEffect(() => {
    const caja = lista.current;
    const fila = abierta && caja?.children[activa] as HTMLElement | undefined;
    if (!caja || !fila) return;
    if (fila.offsetTop < caja.scrollTop) caja.scrollTop = fila.offsetTop;
    else if (fila.offsetTop + fila.offsetHeight > caja.scrollTop + caja.clientHeight) caja.scrollTop = fila.offsetTop + fila.offsetHeight - caja.clientHeight;
  }, [abierta, activa]);

  const abrir = () => {
    if (abierta) return;
    const donde = opciones.findIndex((opcion) => opcion.value === (value || empezarEn));
    setActiva(Math.max(0, donde));
    setAbierta(true);
  };
  const cerrar = () => { setAbierta(false); setTexto(null); };
  const elegir = (opcion: Opcion) => { cerrar(); if (opcion.value !== value) onChange(opcion.value); };
  /** Al salir se toma lo escrito si solo puede ser uno; si no, vuelve a lo que estaba. */
  const alSalir = (event: FocusEvent) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    if (texto?.trim() === '' && (vaciable || opciones.some((opcion) => opcion.value === ''))) { cerrar(); if (value) onChange(''); return; }
    if (texto?.trim() && (visibles.length === 1 || escritas.length > 0)) elegir(visibles[activa] ?? visibles[0]!); else cerrar();
  };
  const alPresionar = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!abierta) abrir(); else setActiva((antes) => Math.min(Math.max(antes + (event.key === 'ArrowDown' ? 1 : -1), 0), Math.max(visibles.length - 1, 0)));
    } else if (event.key === 'Enter' && abierta) {
      event.preventDefault();
      if (visibles[activa]) elegir(visibles[activa]);
    } else if ((event.key === 'Backspace' || event.key === 'Delete') && texto === null && value && vaciable) {
      cerrar();
      onChange('');
    } else if (event.key === 'Escape' && abierta) { event.stopPropagation(); cerrar(); }
  };

  return (
    <div className={`lista ${abierta ? 'lista--abierta' : ''}`} onBlur={alSalir}>
      <input ref={entrada} id={id} type="text" className="p-inputtext" role="combobox" aria-label={nombre} aria-expanded={abierta} aria-controls={`${id}-lista`} aria-autocomplete="list"
        aria-activedescendant={abierta && visibles[activa] ? `${id}-${activa}` : undefined} value={texto ?? (abierta ? '' : mostrado)} placeholder={mostrado || guia} disabled={opciones.length === 0}
        autoComplete="off" spellCheck={false} inputMode={sinTeclado ? 'none' : reloj ? 'numeric' : 'text'} onFocus={abrir} onClick={abrir} onKeyDown={alPresionar}
        {...escribir(reloj ? 'hora' : 'texto', (escrito) => { setTexto(escrito); setActiva(0); setAbierta(true); })} />
      <button type="button" tabIndex={-1} aria-label="Ver la lista" disabled={opciones.length === 0} onMouseDown={(event) => event.preventDefault()}
        onClick={() => { if (abierta) cerrar(); else { entrada.current?.focus(); abrir(); } }}><i className={`pi ${reloj ? 'pi-clock' : 'pi-chevron-down'}`} aria-hidden="true" /></button>
      {abierta && (
        <ul ref={lista} id={`${id}-lista`} role="listbox" onMouseDown={(event) => event.preventDefault()}>
          {visibles.map((opcion, i) => (
            <li key={opcion.value} id={`${id}-${i}`} role="option" aria-selected={opcion.value === value} className={i === activa ? 'activa' : undefined} onMouseMove={() => setActiva(i)} onClick={() => elegir(opcion)}>
              {opcion.label}{opcion.value === value && <i className="pi pi-check" aria-hidden="true" />}
            </li>
          ))}
          {visibles.length === 0 && <li className="lista__vacia" role="presentation">{reloj ? 'Escribe la hora, por ejemplo 4:22' : 'No está en la lista'}</li>}
        </ul>
      )}
    </div>
  );
}
