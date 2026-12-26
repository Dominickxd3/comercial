import { useSyncExternalStore } from 'react';

const medida = window.matchMedia('(max-width: 767px)');
const oir = (avisar: () => void) => { medida.addEventListener('change', avisar); return () => medida.removeEventListener('change', avisar); };
export const useCelular = (): boolean => useSyncExternalStore(oir, () => medida.matches);
