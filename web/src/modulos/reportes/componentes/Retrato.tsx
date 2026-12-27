import { iniciales } from '../../../compartido/plantilla/menu';

/** Las iniciales de una persona, junto a su nombre. */
export const Retrato = ({ nombre }: { nombre: string }) => <span className="retrato" aria-hidden="true">{iniciales(nombre)}</span>;
