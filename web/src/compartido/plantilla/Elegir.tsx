import { Dropdown, type DropdownProps } from 'primereact/dropdown';

/** Desplegable de un filtro. La opción de valor '' es «todos»: PrimeReact la trata como vacía, así que su texto va también de guía. */
export function Elegir({ options, ...resto }: Omit<DropdownProps, 'options'> & { options: { value: string; label: string | null }[] }) {
  return <Dropdown {...resto} options={options} placeholder={options.find(({ value }) => value === '')?.label ?? undefined} />;
}
