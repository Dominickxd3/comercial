import './avisos.scss';

export type Nivel = 'info' | 'success' | 'warn' | 'error';
const SIGNO: Record<Nivel, string> = {
  success: 'M15 27 l8 8 l15 -17',
  error: 'M18 18 L34 34 M34 18 L18 34',
  warn: 'M26 14 V29 M26 37 V37.1',
  info: 'M26 38 V24 M26 16 V15.9',
};

/** Se dibuja solo: primero el círculo y luego el signo. */
export function IconoAviso({ nivel }: { nivel: Nivel }) {
  return (
    <svg viewBox="0 0 52 52" className={`icono-aviso icono-aviso--${nivel}`} aria-hidden="true">
      <circle cx="26" cy="26" r="23" pathLength={100} />
      <path pathLength={100} d={SIGNO[nivel]} />
    </svg>
  );
}
