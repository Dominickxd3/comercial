import { useState } from 'react';
import { Button } from 'primereact/button';

import { descargar } from '../api/descargar';
import { useAvisos } from '../avisos/AvisosContext';

export function BotonExcel({ ruta, nombre, texto = 'Exportar a Excel' }: { ruta: string; nombre: string; texto?: string }) {
  const { error } = useAvisos();
  const [bajando, setBajando] = useState(false);
  const bajar = async () => { setBajando(true); try { await descargar(ruta, nombre); } catch (reason) { error(reason); } setBajando(false); };
  return <Button type="button" severity="secondary" icon="pi pi-file-excel" label={texto} loading={bajando} onClick={() => void bajar()} />;
}
