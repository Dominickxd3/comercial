import './granja.scss';

/** Una loma a todo lo ancho: se estira con el panel, sin recortarse. */
function Loma({ tipo, d }: { tipo: 'lejos' | 'campo' | 'prado'; d: string }) {
  return <svg className={`granja__loma granja__loma--${tipo}`} viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false"><path d={d} /></svg>;
}

const Nube = ({ orden }: { orden: 1 | 2 }) => (
  <svg className={`granja__nube granja__nube--${orden}`} viewBox="0 0 162 72" focusable="false"><path d="M2 72a30 30 0 0 1 34-40a44 44 0 0 1 82-6a34 34 0 0 1 42 46Z" /></svg>
);

/** Granja del ingreso y del inicio. Llena el recuadro donde se ponga; cada pieza se ubica sola, para que se vean todas en el celular y en la computadora. */
export function Granja() {
  return (
    <div className="granja">
      <span className="granja__sol" />
      <Nube orden={1} />
      <Nube orden={2} />
      <Loma tipo="lejos" d="M0 14Q24 -10 50 10T100 4V100H0Z" />
      <svg className="granja__establo" viewBox="0 0 240 210" focusable="false">
        <path className="granja__silo" d="M184 210V48a26 26 0 0 1 52 0V210Z" />
        <path className="granja__pared" d="M22 210V82L97 18L172 82V210Z" />
        <path className="granja__techo" d="M10 88L97 14L184 88" />
        <path className="granja__puerta" d="M67 206V136H127V206ZM67 136L127 206M127 136L67 206M83 68H111V96H83Z" />
      </svg>
      <Loma tipo="campo" d="M0 12Q28 -6 55 8T100 4V100H0Z" />
      <span className="granja__cerco" />
      <Loma tipo="prado" d="M0 10Q32 -6 65 6T100 4V100H0Z" />
    </div>
  );
}
