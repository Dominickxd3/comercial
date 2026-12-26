import { Button } from 'primereact/button';

import { useDatos } from '../../../compartido/api/useDatos';
import { Elegir } from '../../../compartido/plantilla/Elegir';
import { VentanaFlotante } from '../../../compartido/plantilla/VentanaFlotante';
import type { Cartera, Resumen, Vendedor } from '../tipos/cliente';
import { FILTROS } from '../utilidades/pendientes';

export const SIN_FILTROS = { buscar: '', filtro: 'todos', vendedor: '', supervisor: '', cartera: '', tipo: '', principal: '', pagina: 1 };
export type FiltrosLista = typeof SIN_FILTROS;
interface Props { filtros: FiltrosLista; cambiar: (cambio: Partial<FiltrosLista>) => void; carteras: Cartera[]; vendedores: Vendedor[]; revisor: boolean; conteos?: Resumen['conteos']; total?: number; alCerrar: () => void }

export function FiltrosClientes({ filtros, cambiar, carteras, vendedores, revisor, conteos, total, alCerrar }: Props) {
  const supervisores = useDatos<{ supervisores: { codigo: string; nombre: string }[] }>(revisor ? '/supervisores' : null).datos?.supervisores ?? [];
  const campo = (clave: 'filtro' | 'vendedor' | 'supervisor' | 'cartera' | 'tipo', nombre: string, options: { value: string; label: string }[]) => (
    <div className="campo"><label htmlFor={`f-${clave}`}>{nombre}</label>
      <Elegir inputId={`f-${clave}`} value={filtros[clave]} options={options} filter={options.length > 14} filterPlaceholder="Buscar" panelClassName="lista-carteras" onChange={({ value }) => cambiar({ [clave]: value as string })} /></div>
  );
  return (
    <VentanaFlotante titulo="Filtros" alCerrar={alCerrar}>
      <div className="ventana__campos">
        {campo('filtro', 'Situación', [...FILTROS].reverse().filter((uno) => revisor || !uno.revisor).map(({ id, texto }) => ({ value: id, label: conteos ? `${texto} (${conteos[id].toLocaleString('es-PE')})` : texto })))}
        {vendedores.length > 0 && campo('vendedor', 'Vendedor', [{ value: '', label: 'Todos' }, ...vendedores.map(({ cuenta, nombre }) => ({ value: cuenta, label: nombre }))])}
        {supervisores.length > 1 && campo('supervisor', 'Supervisor', [{ value: '', label: 'Todos' }, ...supervisores.map(({ codigo, nombre }) => ({ value: codigo, label: nombre }))])}
        {carteras.length > 1 && campo('cartera', 'Cartera', [{ value: '', label: 'Todas' }, ...carteras.map(({ codigo, nombre }) => ({ value: codigo, label: nombre ? `${nombre} · ${codigo}` : 'Sin cartera' }))])}
        {campo('tipo', 'Clasificación', [{ value: '', label: 'Todas' }, { value: 'DIRECTO', label: 'Directos' }, { value: 'TERCERO', label: 'Terceros' }, { value: 'PRINCIPAL', label: 'Principales' }])}
        <Button label={total === undefined ? 'Ver clientes' : `Ver ${total.toLocaleString('es-PE')}`} onClick={alCerrar} />
        <Button severity="secondary" label="Limpiar filtros" onClick={() => cambiar({ ...SIN_FILTROS, buscar: filtros.buscar })} />
      </div>
    </VentanaFlotante>
  );
}
