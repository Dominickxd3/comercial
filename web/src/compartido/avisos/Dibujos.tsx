/** Cono de obra: algo no se pudo hacer. */
export function DibujoCono() {
  return (
    <svg className="dibujo" viewBox="0 0 160 130" aria-hidden="true">
      <path className="dibujo__fondo" d="M34 44c14-22 38-14 52-18s34 2 42 22 8 44-10 58-60 14-80 0S20 66 34 44Z" />
      <path className="dibujo__brillo" d="M66 14l5 8M80 8v9M94 14l-5 8" />
      <path className="dibujo__rojo" d="M74 28h12l20 74H54Z" />
      <path className="dibujo__blanco" d="M69.7 44h20.6l3.8 14H65.9ZM62.1 72h35.8l3.8 14H58.3Z" />
      <path className="dibujo__linea" d="M74 28h12l20 74H54Z" />
      <rect className="dibujo__rojo dibujo__linea" x="42" y="102" width="76" height="11" rx="3" />
      <circle className="dibujo__punto" cx="34" cy="74" r="4" />
      <path className="dibujo__cruz" d="M126 34l6 6M132 34l-6 6M122 78l5 5M127 78l-5 5" />
    </svg>
  );
}

/** Un celular y dos personas: la cuenta está abierta en otro lado. */
export function DibujoSesion() {
  return (
    <svg className="dibujo" viewBox="0 0 160 130" aria-hidden="true">
      <path className="dibujo__fondo" d="M38 34c16-20 40-10 56-14s36 6 40 28-4 46-22 56-56 10-74-4-16-46 0-66Z" />
      <rect className="dibujo__pantalla dibujo__linea" x="60" y="14" width="50" height="98" rx="9" />
      <path className="dibujo__linea" d="M78 22h14M80 104h10" />
      <g>
        <circle className="dibujo__blanco dibujo__linea" cx="50" cy="78" r="26" />
        <circle className="dibujo__piel" cx="50" cy="71" r="9" />
        <path className="dibujo__rojo" d="M30.5 95a20 20 0 0 1 39 0 26 26 0 0 1-39 0Z" />
        <circle className="dibujo__linea" cx="50" cy="78" r="26" />
      </g>
      <g>
        <circle className="dibujo__blanco" cx="118" cy="46" r="18" />
        <circle className="dibujo__piel" cx="118" cy="41" r="6.5" />
        <path className="dibujo__azul" d="M104.5 58a14 14 0 0 1 27 0 18 18 0 0 1-27 0Z" />
        <circle className="dibujo__linea" cx="118" cy="46" r="18" />
      </g>
      <path className="dibujo__cruz" d="M32 32l6 6M38 32l-6 6" />
      <circle className="dibujo__punto" cx="132" cy="86" r="4" />
    </svg>
  );
}
