import type { Tipo } from '../tipos/cliente';

/** Los mismos colores de las geocercas de Distribución, para el mapa y los gráficos. El orden separa el verde del naranja, que algunas personas confunden. */
export const CLASES: { tipo: Tipo; texto: string; varios: string; color: string }[] = [
  { tipo: 'DIRECTO', texto: 'Directo', varios: 'Directos', color: '#16a34a' },
  { tipo: 'PRINCIPAL', texto: 'Principal', varios: 'Principales', color: '#9333ea' },
  { tipo: 'TERCERO', texto: 'Tercero', varios: 'Terceros', color: '#ea580c' },
  { tipo: 'OTRO', texto: 'Otro', varios: 'Otro tipo', color: '#1f2937' },
  { tipo: 'SIN_CLASIFICAR', texto: 'Sin clasificar', varios: 'Sin clasificar', color: '#64748b' },
];
export const COLOR = Object.fromEntries(CLASES.map(({ tipo, color }) => [tipo, color])) as Record<Tipo, string>;

export const NOMBRE_TIPO: Record<Tipo, string> = { PRINCIPAL: 'Cliente principal', DIRECTO: 'Cliente directo', TERCERO: 'Cliente tercero', OTRO: 'Otro tipo de cliente', SIN_CLASIFICAR: 'Cliente sin clasificar' };
/** De qué principal es un tercero. Los demás no llevan ninguno. */
export const suPrincipal = (tipo: Tipo, principal: string | null): string | undefined => tipo !== 'TERCERO' ? undefined : principal ? `Su principal: ${principal}` : 'Falta indicar su principal';
/** El nombre del cliente en el mapa, con el color y el texto de su tipo. */
export const letreroDe = ({ nombre, tipo }: { nombre: string; tipo: Tipo }) => ({ titulo: nombre, detalle: `Ubicación de ${NOMBRE_TIPO[tipo].toLowerCase()}`, color: COLOR[tipo] });
