import lugares from '../datos/lugares-peru.json';
import type { Lugar } from './lugar-google';

const PERU: Record<string, Record<string, string[]>> = lugares;
const FILAS = Object.entries(PERU).flatMap(([departamento, provincias]) =>
  Object.entries(provincias).flatMap(([provincia, distritos]) => distritos.map((distrito) => ({ departamento, provincia, distrito }))));

/** Nombres con que Google o la gente llama a distritos de Lima y Callao. Fuera de ahí son otros lugares: hay un Surco en Huarochirí. */
const OTROS: Record<string, string[]> = {
  Lima: ['Cercado de Lima', 'Lima Cercado', 'Cercado'], Ate: ['Ate Vitarte', 'Vitarte'], 'Santiago de Surco': ['Surco'], Lurigancho: ['Lurigancho Chosica', 'Chosica'],
  'Magdalena del Mar': ['Magdalena'], 'San Juan de Lurigancho': ['SJL'], 'Carmen de la Legua Reynoso': ['Carmen de la Legua'], 'Pueblo Libre': ['Magdalena Vieja'],
};
const IGUALES: Record<string, string> = { cuzco: 'cusco', nazca: 'nasca' };

/** Sin tildes, signos, código postal ni «Provincia de»: «San Martín de Porres 15102» → «san martin de porres». */
export function clave(texto: string | null | undefined): string {
  const limpio = (texto ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\b\d{5}\b/g, ' ')
    .replace(/\b(provincia constitucional|provincia|departamento|region|gobierno regional|municipalidad metropolitana|distrito|province|district)\b( (de|del)\b)?/g, ' ').replace(/\s+/g, ' ').trim();
  return IGUALES[limpio] ?? limpio;
}
const deLaCapital = (fila: { provincia: string }) => fila.provincia === 'Lima' || fila.provincia === 'Callao';

/**
 * Lleva lo que dio Google a los nombres del listado. Hay distritos con el mismo nombre en varias regiones: si no se
 * puede saber cuál es, queda vacío para que la persona lo elija. Nunca adivina.
 */
export function lugarOficial(lugar: Lugar): Lugar {
  const [departamento, provincia, distrito] = [clave(lugar.departamento), clave(lugar.provincia), clave(lugar.distrito)];
  const suDepartamento = Object.keys(PERU).find((nombre) => clave(nombre) === departamento) ?? null;
  const zona = FILAS.filter((fila) => (!suDepartamento || fila.departamento === suDepartamento));
  const suProvincia = zona.find((fila) => provincia && clave(fila.provincia) === provincia)?.provincia ?? null;
  if (distrito) {
    const propios = zona.filter((fila) => clave(fila.distrito) === distrito);
    const conocidos = zona.filter((fila) => deLaCapital(fila) && OTROS[fila.distrito]?.some((otro) => clave(otro) === distrito));
    for (const candidatos of [propios.filter((fila) => fila.provincia === suProvincia), conocidos.filter((fila) => !suProvincia || fila.provincia === suProvincia), suProvincia ? [] : propios]) {
      if (candidatos.length === 1) return { ...candidatos[0]! };
    }
  }
  const unica = suDepartamento ?? (provincia ? unico(FILAS.filter((fila) => clave(fila.provincia) === provincia).map((fila) => fila.departamento)) : null);
  return { departamento: unica, provincia: unica ? suProvincia : null, distrito: null };
}
const unico = (nombres: string[]): string | null => (new Set(nombres).size === 1 ? nombres[0]! : null);

export interface Opcion { value: string; label: string; otros: string }
const opciones = (nombres: string[], conOtros = false): Opcion[] => nombres.map((nombre) => ({ value: nombre, label: nombre, otros: conOtros ? (OTROS[nombre] ?? []).join(' ') : '' }));

/** Las provincias del departamento y los distritos de la provincia elegidos. */
export function opcionesDe({ departamento, provincia }: Lugar): Record<keyof Lugar, Opcion[]> {
  const provincias = PERU[departamento ?? ''] ?? {};
  return { departamento: opciones(Object.keys(PERU)), provincia: opciones(Object.keys(provincias)), distrito: opciones(provincias[provincia ?? ''] ?? [], provincia === 'Lima' || provincia === 'Callao') };
}

/** Lo que coincide con lo escrito, sin importar tildes ni mayúsculas; primero lo que empieza así. */
export function filtrar(lista: Opcion[], escrito: string): Opcion[] {
  const buscado = clave(escrito);
  if (!buscado) return lista;
  const orden = ({ label, otros }: Opcion) => (clave(label) === buscado ? 0 : clave(label).startsWith(buscado) ? 1 : ` ${clave(label)}`.includes(` ${buscado}`) ? 2 : clave(otros).includes(buscado) ? 3 : clave(label).includes(buscado) ? 4 : 5);
  return lista.map((opcion) => ({ opcion, puesto: orden(opcion) })).filter(({ puesto }) => puesto < 5).sort((a, b) => a.puesto - b.puesto).map(({ opcion }) => opcion);
}

/** Al cambiar el departamento o la provincia, lo que dependía de ellos se vuelve a elegir. */
export function cambiarLugar(lugar: Lugar, campo: keyof Lugar, valor: string | null): Lugar {
  if (campo === 'distrito') return { ...lugar, distrito: valor };
  if (campo === 'provincia') return { ...lugar, provincia: valor, distrito: null };
  const provincias = Object.keys(PERU[valor ?? ''] ?? {});
  return { departamento: valor, provincia: provincias.length === 1 ? provincias[0]! : null, distrito: null };
}
