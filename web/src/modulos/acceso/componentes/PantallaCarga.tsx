import { useEffect, useState } from 'react';

import './pantalla-carga.scss';

const SALIDA_MS = 300;

/** Cubre el portal con el logo hasta que hay algo que mostrar, y se desvanece. */
export function PantallaCarga({ visible, nombre }: { visible: boolean; nombre: string }) {
  const [montada, setMontada] = useState(visible);
  useEffect(() => {
    if (visible) { setMontada(true); return undefined; }
    const reloj = window.setTimeout(() => setMontada(false), SALIDA_MS);
    return () => window.clearTimeout(reloj);
  }, [visible]);

  if (!visible && !montada) return null;
  return (
    <div role="status" className={`pantalla-carga ${visible ? '' : 'pantalla-carga--sale'}`}>
      <img src="/logo_gp_240.png" alt="Grupo Pecuario" width={96} height={96} />
      <strong>GP Comercial</strong>
      <p>{nombre && `Hola, ${nombre}. `}Preparando tu espacio…</p>
      <div className="pantalla-carga__barra"><span /></div>
    </div>
  );
}
