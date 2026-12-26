import { BadRequestException } from '@nestjs/common';

import { coordenadas, objeto, obligatorio, texto } from '../../../comun/validaciones/campos';
import type { DatosPunto } from '../tipos/punto';
import { problemaLugar } from '../utilidades/lugares-peru';

/** Al guardar todo es obligatorio, salvo el horario y las observaciones. Con `completo` en falso solo se comprueba lo que ya se llenó. */
export function parsePunto(value: unknown, completo = true): DatosPunto {
  const exigir = completo ? obligatorio : texto;
  const raw = objeto(value);
  const google = coordenadas(raw.google);
  const marcador = raw.marcador ? objeto(raw.marcador) : null;
  const lugar = { departamento: exigir(raw.departamento, 'Departamento', 60), provincia: exigir(raw.provincia, 'Provincia', 60), distrito: exigir(raw.distrito, 'Distrito', 60) };
  const problema = problemaLugar(lugar);
  if (problema) throw new BadRequestException(problema);
  const punto = coordenadas(raw.punto);
  if (completo && !punto) throw new BadRequestException('Falta el marcador en el mapa.');
  return {
    nombre: obligatorio(raw.nombre, 'Nombre del punto', 100),
    direccion: obligatorio(raw.direccion, 'Dirección', 250),
    ...lugar,
    referencia: exigir(raw.referencia, 'Referencia', 500),
    horario: texto(raw.horario, 'Horario', 200),
    notas: texto(raw.notas, 'Observaciones', 500),
    punto,
    google: google && { ...google, placeId: texto(objeto(raw.google).placeId, 'Lugar de Google', 300) },
    marcador: marcador && { direccion: texto(marcador.direccion, 'Dirección del marcador', 250), distrito: texto(marcador.distrito, 'Distrito del marcador', 60) },
    diferenciaAceptada: raw.diferenciaAceptada === true,
    principal: raw.principal === true,
  };
}

export function parseRevision(value: unknown): { valida: boolean; observacion: string | null } {
  const raw = objeto(value);
  if (typeof raw.valida !== 'boolean') throw new BadRequestException('Indica si el punto se valida o se observa.');
  return { valida: raw.valida, observacion: raw.valida ? null : obligatorio(raw.observacion, 'Observación', 500) };
}
