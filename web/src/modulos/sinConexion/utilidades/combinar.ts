import type { Contacto, Foto, Punto } from '../../cartera/tipos/cliente';
import type { Pendiente } from '../servicios/cola';

interface Ficha { puntos: Punto[]; contactos: Contacto[]; fotos: Foto[] }

/** Suma a la ficha lo que está guardado en el equipo, para que la persona vea su trabajo aunque no haya subido. */
export function conPendientes({ puntos, contactos, fotos }: Ficha, pendientes: Pendiente[], urlDe: (pendiente: Pendiente) => string): Ficha {
  const ficha = { puntos: [...puntos], contactos: [...contactos], fotos: [...fotos] };
  for (const pendiente of pendientes) {
    const modificado = new Date(pendiente.creado).toISOString();
    if (pendiente.tipo === 'PUNTO') {
      const { datos, puntoId, version, id } = pendiente;
      const previo = ficha.puntos.find((punto) => punto.id === puntoId);
      const nuevo: Punto = {
        id: puntoId ?? -id, nombre: datos.nombre, direccion: datos.direccion, departamento: datos.departamento, provincia: datos.provincia, distrito: datos.distrito,
        referencia: datos.referencia, horario: datos.horario, notas: datos.notas, latitude: datos.punto?.latitude ?? null, longitude: datos.punto?.longitude ?? null,
        googleLatitude: datos.google?.latitude ?? null, googleLongitude: datos.google?.longitude ?? null, principal: datos.principal, estado: previo?.estado ?? 'BORRADOR',
        fotos: previo?.fotos ?? 0, direccionMarcador: datos.marcador?.direccion ?? null, distritoMarcador: datos.marcador?.distrito ?? null, observacion: previo?.observacion ?? null, apartados: previo?.apartados,
        modificado, modificadoPor: previo?.modificadoPor ?? 'Este equipo', version, porSubir: true,
      };
      ficha.puntos = previo ? ficha.puntos.map((punto) => (punto === previo ? nuevo : punto)) : [...ficha.puntos, nuevo];
    } else if (pendiente.tipo === 'CONTACTO') {
      const { datos, contactoId, id } = pendiente;
      const nuevo: Contacto = { ...datos, id: contactoId ?? -id, porSubir: true };
      ficha.contactos = [...ficha.contactos.filter((contacto) => contacto.id !== nuevo.id), nuevo];
    } else {
      ficha.fotos = ficha.fotos.filter((foto) => foto.id !== pendiente.reemplaza);
      ficha.fotos.push({ id: `cola-${pendiente.id}`, puntoId: pendiente.puntoId ?? 0, tipo: pendiente.muestra, origen: pendiente.origen, subida: modificado, subidaPor: 'Este equipo', url: urlDe(pendiente) });
    }
  }
  // Una foto tomada antes de tener punto es del primero que exista
  const primero = ficha.puntos[0]?.id ?? 0;
  ficha.fotos = ficha.fotos.map((foto) => (foto.puntoId === 0 ? { ...foto, puntoId: primero } : foto));
  return ficha;
}
