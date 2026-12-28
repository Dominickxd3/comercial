import type { CSSProperties } from 'react';

import { iniciales } from '../../../compartido/plantilla/menu';
import { SIN_COLOR } from '../utilidades/colores';

/** Las iniciales de una persona, con el mismo color que su barra. */
export const Retrato = ({ nombre, color = SIN_COLOR }: { nombre: string; color?: string }) => <span className="retrato" style={{ '--suyo': color } as CSSProperties} aria-hidden="true">{iniciales(nombre)}</span>;
