import { Campo } from '../../../compartido/formulario/Campo';
import { CampoLista } from '../../../compartido/formulario/CampoLista';
import type { Faltantes } from '../../../compartido/formulario/faltantes';
import type { Lugar } from '../utilidades/lugar-google';
import { cambiarLugar, opcionesDe } from '../utilidades/lugares-peru';

const CAMPOS = [['departamento', 'Departamento', ''], ['provincia', 'Provincia', 'Elige antes el departamento'], ['distrito', 'Distrito', 'Elige antes la provincia']] as const;

/** Departamento, provincia y distrito del listado del Perú. Se completan solos con la dirección y se corrigen eligiendo. */
export function CampoLugar({ value, faltan, onChange }: { value: Lugar; faltan: Faltantes<keyof Lugar>; onChange: (lugar: Lugar) => void }) {
  const opciones = opcionesDe(value);
  return (
    <div className="ubicacion__distrito">
      {CAMPOS.map(([campo, nombre, antes]) => (
        <Campo key={campo} id={`p-${campo}`} nombre={nombre} falta={faltan[campo]}>
          <CampoLista id={`p-${campo}`} value={value[campo]} opciones={opciones[campo]} guia={opciones[campo].length === 0 ? antes : `Escribe o elige ${campo === 'provincia' ? 'la' : 'el'} ${campo}`}
            onChange={(valor) => onChange(cambiarLugar(value, campo, valor))} /></Campo>
      ))}
      <small>Se completan solos con la dirección. Si algo no está bien, escríbelo y elígelo de la lista.</small>
    </div>
  );
}
