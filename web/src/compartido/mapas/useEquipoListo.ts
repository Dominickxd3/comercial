import { useEffect } from 'react';

import { prepararEquipo } from './ubicacion';

/** Se renueva antes de que venza (un minuto), con margen para un equipo lento. */
const RENOVAR_MS = 35_000;

/** Mientras se registra o revisa, mantiene leída la ubicación del equipo: así guardar no la espera. */
export function useEquipoListo(): void {
  useEffect(() => {
    const renovar = () => { if (!document.hidden) void prepararEquipo(); };
    renovar();
    const reloj = setInterval(renovar, RENOVAR_MS);
    document.addEventListener('visibilitychange', renovar);
    return () => { clearInterval(reloj); document.removeEventListener('visibilitychange', renovar); };
  }, []);
}
