/** Lo que ya se avisó o ya se vio en este equipo, para no repetirlo al recargar. */
export const recordado = (clave: string): string => { try { return localStorage.getItem(clave) ?? ''; } catch { return ''; } };
export const recordar = (clave: string, valor: string): void => { try { localStorage.setItem(clave, valor); } catch { /* solo dura esta visita */ } };
