interface ConNivel { nivel: string }
const esAlerta = ({ nivel }: ConNivel): boolean => nivel === 'warn' || nivel === 'error';

/** Deja como mucho `max` avisos, en su orden: primero se van los comunes más antiguos, y una alerta solo si todos lo son. */
export function recortar<T extends ConNivel>(avisos: T[], max: number): T[] {
  let sobran = avisos.length - max;
  const quedan = avisos.filter((aviso) => sobran <= 0 || esAlerta(aviso) || sobran-- <= 0);
  return quedan.slice(-max);
}
