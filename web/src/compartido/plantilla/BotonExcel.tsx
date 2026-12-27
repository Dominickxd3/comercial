import { useState } from 'react';
import { Button } from 'primereact/button';

import { descargar } from '../api/descargar';
import { useAvisos } from '../avisos/AvisosContext';
import { type Permiso, useSesion } from '../../modulos/acceso/contexto/SesionContext';

/** No aparece si un administrador le quitó el permiso de exportar. */
export function BotonExcel({ ruta, nombre, permiso, texto = 'Exportar a Excel' }: { ruta: string; nombre: string; permiso?: Permiso; texto?: string }) {
  const { error } = useAvisos();
  const [bajando, setBajando] = useState(false);
  const bajar = async () => { setBajando(true); try { await descargar(ruta, nombre); } catch (reason) { error(reason); } setBajando(false); };
  const { puede } = useSesion();
  return (!permiso || puede(permiso)) && <Button type="button" severity="secondary" icon="pi pi-file-excel" label={texto} loading={bajando} onClick={() => void bajar()} />;
}
