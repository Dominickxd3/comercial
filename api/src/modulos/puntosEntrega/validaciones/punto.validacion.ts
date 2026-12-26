import { BadRequestException } from '@nestjs/common';

import { coordenadas, objeto, obligatorio, sinSimbolos, texto } from '../../../comun/validaciones/campos';
import type { DatosPunto } from '../tipos/punto';
import { type Apartado, APARTADOS } from '../utilidades/correccion';
import { problemaLugar } from '../utilidades/lugares-peru';

/** Al guardar todo es obligatorio, salvo las observaciones. Con `completo` en falso solo se comprueba lo que ya se llenó. */
export function parsePunto(value: unknown, completo = true): DatosPunto {
  const exigir = completo ? obligatorio : texto;
  const raw = objeto(value);
  const google = coordenadas(raw.google);
  const marcador = raw.marcador ? objeto(raw.marcador) : null;
  const lugar = { departamento: exigir(raw.departamento, 'Departamento', 60), provincia: exigir(raw.provincia, 'Provincia', 60), distrito: exigir(raw.distrito, 'Distrito', 60) };
  const problema = problemaLugar(lugar);
  if (problema) throw new BadRequestException(problema);
  const punto = coordenadas(raw.punto);
  if (completo && !punto) throw new BadRequestException('Falta la ubicación: busca la dirección o usa tu ubicación.');
  return {
    nombre: sinSimbolos(obligatorio(raw.nombre, 'Nombre del punto', 100), 'Nombre del punto', 'texto'),
    direccion: sinSimbolos(obligatorio(raw.direccion, 'Dirección', 250), 'Dirección', 'direccion'),
    ...lugar,
    referencia: sinSimbolos(exigir(raw.referencia, 'Referencia', 500), 'Referencia', 'texto'),
    horario: exigir(raw.horario, 'Horario de visita', 200),
    notas: sinSimbolos(texto(raw.notas, 'Observaciones', 500), 'Observaciones', 'texto'),
    punto,
    google: google && { ...google, placeId: texto(objeto(raw.google).placeId, 'Lugar de Google', 300) },
    marcador: marcador && { direccion: texto(marcador.direccion, 'Dirección del marcador', 250), distrito: texto(marcador.distrito, 'Distrito del marcador', 60) },
    diferenciaAceptada: raw.diferenciaAceptada === true,
    principal: raw.principal === true,
  };
}

/**
 * Punto nuevo. Con `soloFoto` nace de una foto tomada antes que la ubicación: se guarda lo que haya y siempre sin marcador,
 * así queda en borrador y no se puede confirmar hasta guardar la ubicación completa.
 */
export function parsePuntoNuevo(value: unknown): DatosPunto {
  const raw = objeto(value);
  return raw.soloFoto === true ? { ...parsePunto(raw, false), punto: null, google: null, marcador: null } : parsePunto(raw);
}

export function parseRevision(value: unknown): { valida: boolean; observacion: string | null; apartados: Apartado[] } {
  const raw = objeto(value);
  if (typeof raw.valida !== 'boolean') throw new BadRequestException('Indica si el punto se valida o se observa.');
  if (raw.valida) return { valida: true, observacion: null, apartados: [] };
  // Una pantalla abierta antes de este cambio no los envía: se piden los tres
  const pedidos: unknown = raw.apartados ?? APARTADOS;
  if (!Array.isArray(pedidos) || pedidos.length === 0 || pedidos.some((uno) => !APARTADOS.includes(uno as Apartado))) throw new BadRequestException('Indica qué apartado hay que corregir.');
  return { valida: false, apartados: APARTADOS.filter((uno) => pedidos.includes(uno)), observacion: sinSimbolos(obligatorio(raw.observacion, 'Observación', 500), 'Observación', 'texto') };
}
