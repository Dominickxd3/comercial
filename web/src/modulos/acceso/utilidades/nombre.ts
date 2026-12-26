/** Para saludar. El ERP guarda «Apellidos, Nombres»: «PAREDES LUNA, CARLOS JOSÉ» → «Carlos». */
export function primerNombre(nombre: string): string {
  const [apellidos = '', nombres] = nombre.split(',').map((parte) => parte.trim());
  const primero = (nombres || apellidos).split(/\s+/)[0] ?? '';
  return primero.charAt(0).toLocaleUpperCase('es') + primero.slice(1).toLocaleLowerCase('es');
}
