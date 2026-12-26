import { useEffect, useRef } from 'react';

import { Granja } from '../../../compartido/plantilla/Granja';
import './animales-ingreso.scss';

/** `evita`: la contraseña está a la vista y todos cierran los ojos. `error`: el ingreso falló. */
export type Animo = 'normal' | 'evita' | 'error';

/** Centro de la cara de cada animal en el dibujo, desde donde se calcula hacia dónde mira. */
const CARAS: Record<string, [number, number]> = { oveja: [610, 420], vaca: [330, 240], gallina: [480, 550], chancho: [175, 490] };
/** A esta distancia, en píxeles, los ojos ya llegaron al borde. */
const ALCANCE = 260;
/** Arriba a la izquierda: lejos del formulario, que está a la derecha o, en el celular, abajo. */
const LEJOS = { x: -1, y: -0.75 };

/** Lleva los dos dibujos, abierto y cerrado; los estilos muestran uno. `claro`: párpado blanco, para el pelaje negro. */
function Ojo({ x, y, r, claro = false }: { x: number; y: number; r: number; claro?: boolean }) {
  return (
    <>
      <g className="animal__abierto">
        <circle className="animal__blanco" cx={x} cy={y} r={r} />
        <circle className="animal__pupila" cx={x} cy={y} r={r * 0.5} />
      </g>
      <path className={`animal__cerrado${claro ? ' animal__cerrado--claro' : ''}`} d={`M${x - r} ${y}Q${x} ${y + r * 1.1} ${x + r} ${y}`} />
    </>
  );
}

function Boca({ x, y, animo }: { x: number; y: number; animo: Animo }) {
  return <path className="animal__boca" d={animo === 'error' ? `M${x - 18} ${y + 10}Q${x} ${y - 10} ${x + 18} ${y + 10}` : `M${x - 18} ${y}Q${x} ${y + 18} ${x + 18} ${y}`} />;
}

/** Animales de la entrada: siguen el cursor o el campo donde se escribe, y cierran los ojos si la contraseña se ve. */
export function AnimalesIngreso({ animo }: { animo: Animo }) {
  const dibujo = useRef<SVGSVGElement>(null);
  const evita = animo === 'evita';

  useEffect(() => {
    const svg = dibujo.current;
    if (!svg) return undefined;
    const mirar = (nombre: string, x: number, y: number) => {
      const animal = svg.querySelector<SVGGElement>(`.animal--${nombre}`);
      animal?.style.setProperty('--mira-x', x.toFixed(3));
      animal?.style.setProperty('--mira-y', y.toFixed(3));
    };
    if (evita) {
      Object.keys(CARAS).forEach((nombre) => mirar(nombre, LEJOS.x, LEJOS.y));
      return undefined;
    }

    let cuadro = 0;
    const hacia = (x: number, y: number) => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(() => {
        const matriz = svg.getScreenCTM();
        if (!matriz) return;
        for (const [nombre, [cx, cy]] of Object.entries(CARAS)) {
          const cara = new DOMPoint(cx, cy).matrixTransform(matriz);
          const dx = x - cara.x;
          const dy = y - cara.y;
          const divisor = Math.max(ALCANCE, Math.hypot(dx, dy));
          mirar(nombre, dx / divisor, dy / divisor);
        }
      });
    };
    const alCampo = (campo: EventTarget | null) => {
      if (!(campo instanceof HTMLInputElement)) return;
      const { left, top, width, height } = campo.getBoundingClientRect();
      hacia(left + Math.min(width, 16 + campo.value.length * 9), top + height / 2);
    };
    const conPuntero = (event: PointerEvent) => hacia(event.clientX, event.clientY);
    const conCampo = (event: Event) => alCampo(event.target);

    // Al ocultar la contraseña vuelven a mirar el campo
    alCampo(document.activeElement);
    if (!(document.activeElement instanceof HTMLInputElement)) Object.keys(CARAS).forEach((nombre) => mirar(nombre, 0, 0));
    window.addEventListener('pointermove', conPuntero);
    document.addEventListener('focusin', conCampo);
    document.addEventListener('input', conCampo);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener('pointermove', conPuntero);
      document.removeEventListener('focusin', conCampo);
      document.removeEventListener('input', conCampo);
    };
  }, [evita]);

  return (
    <div className={`animales animales--${animo}`} aria-hidden="true">
      <Granja />
      <svg ref={dibujo} className="animales__dibujo" viewBox="-32 0 872 640" preserveAspectRatio="xMidYMax meet" focusable="false">
        <g className="animales__entra"><g className="animal animal--oveja">
          <path className="animal__piel" d="M610 235a90 90 0 0 1 84 58a74 74 0 0 1 72 100a84 84 0 0 1 18 130a90 90 0 0 1-14 120V760H450V643a90 90 0 0 1-14-120a84 84 0 0 1 18-130a74 74 0 0 1 72-100a90 90 0 0 1 84-58Z" />
          <g className="animal__cara">
            <ellipse className="animal__oscuro" cx={528} cy={398} rx={34} ry={17} transform="rotate(18 528 398)" />
            <ellipse className="animal__oscuro" cx={692} cy={398} rx={34} ry={17} transform="rotate(-18 692 398)" />
            <ellipse className="animal__oscuro" cx={610} cy={425} rx={72} ry={88} />
            <path className="animal__piel" d="M540 372a34 34 0 0 1 32-50a42 42 0 0 1 76 0a34 34 0 0 1 32 50a36 36 0 0 1-46 0a36 36 0 0 1-48 0a36 36 0 0 1-46 0Z" />
            <Ojo x={582} y={412} r={20} claro /><Ojo x={638} y={412} r={20} claro />
            <Boca x={610} y={468} animo={animo} />
          </g>
        </g></g>

        <g className="animales__entra"><g className="animal animal--vaca">
          <clipPath id="ingreso-vaca"><path d="M215 760V230a115 115 0 0 1 230 0V760Z" /></clipPath>
          <path className="animal__cuerno" d="M262 142C232 128 226 98 234 72C246 98 264 108 290 116ZM398 142C428 128 434 98 426 72C414 98 396 108 370 116Z" />
          <path className="animal__piel" d="M215 760V230a115 115 0 0 1 230 0V760Z" />
          <g clipPath="url(#ingreso-vaca)">
            <ellipse className="animal__oscuro" cx={420} cy={440} rx={62} ry={78} /><ellipse className="animal__oscuro" cx={226} cy={350} rx={42} ry={56} />
            <g className="animal__cara"><ellipse className="animal__oscuro" cx={388} cy={196} rx={56} ry={70} /></g>
          </g>
          <g className="animal__cara">
            <ellipse className="animal__piel" cx={198} cy={196} rx={38} ry={19} transform="rotate(20 198 196)" />
            <ellipse className="animal__oscuro" cx={462} cy={196} rx={38} ry={19} transform="rotate(-20 462 196)" />
            <Ojo x={288} y={212} r={25} /><Ojo x={372} y={212} r={25} claro />
            <ellipse className="animal__hocico" cx={330} cy={296} rx={86} ry={50} />
            <circle className="animal__oscuro" cx={300} cy={280} r={7} /><circle className="animal__oscuro" cx={360} cy={280} r={7} />
            <Boca x={330} y={306} animo={animo} />
          </g>
        </g></g>

        <g className="animales__entra"><g className="animal animal--gallina">
          <path className="animal__piel" d="M385 760V560a95 95 0 0 1 190 0V760Z" />
          <g className="animal__cara">
            <path className="animal__cresta" d="M438 476a17 17 0 0 1 20-24a22 22 0 0 1 44 0a17 17 0 0 1 20 24Q480 456 438 476Z" />
            <Ojo x={450} y={532} r={18} /><Ojo x={510} y={532} r={18} />
            <path className="animal__cresta" d="M480 578c14 12 14 34 0 34s-14-22 0-34Z" />
            <path className="animal__pico" d={animo !== 'error' ? 'M458 556H502L480 586Z' : 'M464 556H496L480 578Z'} />
          </g>
        </g></g>

        <g className="animales__entra"><g className="animal animal--chancho">
          <path className="animal__piel" d="M30 760V500a145 145 0 0 1 290 0V760Z" />
          <g className="animal__cara">
            <path className="animal__hocico" d="M62 436C44 392 50 356 66 340C100 346 126 366 136 388ZM288 436C306 392 300 356 284 340C250 346 224 366 214 388Z" />
            <Ojo x={128} y={462} r={23} /><Ojo x={222} y={462} r={23} />
            <ellipse className="animal__hocico" cx={175} cy={516} rx={50} ry={34} />
            <ellipse className="animal__oscuro" cx={158} cy={516} rx={7} ry={10} /><ellipse className="animal__oscuro" cx={192} cy={516} rx={7} ry={10} />
            <Boca x={175} y={566} animo={animo} />
          </g>
        </g></g>
      </svg>
    </div>
  );
}
