import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';

import { nombreCorto } from '../../../compartido/formato/nombre';
import { cuenta } from '../../../compartido/formato/fechas';
import { VentanaFlotante } from '../../../compartido/plantilla/VentanaFlotante';
import { FilaCartera } from '../../cartera/componentes/FilaCartera';
import type { useAccesos } from '../hooks/useAccesos';
import type { VendedorConCarteras } from '../hooks/useVendedores';
import '../../cartera/paginas/clientes.scss';

/** Carteras, clientes y acceso de un vendedor. */
export function PanelVendedor({ vendedor, accesos, alCerrar }: { vendedor: VendedorConCarteras; accesos: ReturnType<typeof useAccesos>; alCerrar: () => void }) {
  const navegar = useNavigate();
  const persona = accesos.personas?.find((una) => una.cuenta === vendedor.cuenta) ?? null;
  const completos = vendedor.suyas.reduce((suma, cartera) => suma + cartera.completos, 0);
  return (
    <VentanaFlotante alCerrar={alCerrar} titulo={<><strong>{nombreCorto(vendedor.nombre)}</strong><small>{vendedor.cargo ?? vendedor.cuenta}</small></>}>
      <section className="seccion">
        <div className="indicadores">
          <div className="indicador"><span>Clientes</span><strong>{vendedor.clientes.toLocaleString('es-PE')}</strong><small>{cuenta(completos, 'completo', 'completos')}</small></div>
          <div className="indicador"><span>Carteras</span><strong>{vendedor.suyas.length}</strong></div>
        </div>
        <Button label="Ver sus clientes" icon="pi pi-users" onClick={() => navegar('/clientes', { state: { filtros: { vendedor: vendedor.cuenta } } })} />
      </section>
      <section className="seccion">
        <h2>Acceso al portal</h2>
        {persona ? (
          <ul className="acciones">{accesos.opciones(persona).filter(({ separator }) => !separator).map(({ label, icon, command, disabled, className }) => (
            <li key={label}><button type="button" disabled={disabled} className={className} onClick={() => command?.({ originalEvent: undefined as never, item: {} })}><i className={icon as string} aria-hidden="true" /> {label}</button></li>
          ))}</ul>
        ) : <><p className="modulo__nota">Todavía no puede ingresar.</p><Button severity="secondary" icon="pi pi-plus" label="Dar acceso" onClick={() => accesos.darAcceso(vendedor.cuenta)} /></>}
      </section>
      <section className="seccion">
        <h2>Carteras</h2>
        {vendedor.suyas.length === 0 ? <p className="modulo__nota">No tiene carteras con clientes vigentes.</p> : <ul className="clientes__lista">{vendedor.suyas.map((cartera) => <FilaCartera key={cartera.codigo} cartera={cartera} />)}</ul>}
      </section>
    </VentanaFlotante>
  );
}
