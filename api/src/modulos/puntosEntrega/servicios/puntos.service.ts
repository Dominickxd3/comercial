import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

import type { Coordenadas, Permiso, Persona } from '../../../comun/tipos/persona';
import { puede, REGISTRO, sinPermiso } from '../../acceso/utilidades/permisos';
import type { Contexto } from '../../auditoria/tipos/registro';
import { CarteraService } from '../../cartera/servicios/cartera.service';
import { type DatosPunto, type PuntoGuardado, PuntosRepositorio } from '../tipos/punto';
import { type Apartado, cerrado, textoCorreccion } from '../utilidades/correccion';
import { evaluarUbicacion } from '../utilidades/evaluar-ubicacion';
import { estadoAlGuardar, faltaParaConfirmar } from '../utilidades/estado-punto';

const CAMBIADO = 'Otra persona cambió este punto mientras lo editabas. Ábrelo de nuevo para ver la versión actual.';
const CERRADA = 'Esta ubicación ya está guardada. Solo se puede cambiar cuando te pidan corregirla.';
const lugar = ({ latitude, longitude }: Pick<PuntoGuardado, 'latitude' | 'longitude'>): Coordenadas | null =>
  (latitude === null || longitude === null ? null : { latitude, longitude });

@Injectable()
export class PuntosService {
  constructor(private readonly cartera: CarteraService, private readonly puntos: PuntosRepositorio) {}

  async listar(yo: Persona, clienteId: number): Promise<PuntoGuardado[]> {
    await this.cartera.exigir(yo, clienteId);
    return (await this.puntos.deCliente(clienteId)).map((punto) => ({ ...punto, evaluacion: evaluarUbicacion({
      direccion: punto.direccion, distrito: punto.distrito, punto: lugar(punto),
      google: lugar({ latitude: punto.googleLatitude, longitude: punto.googleLongitude }),
      marcador: punto.direccionMarcador || punto.distritoMarcador ? { direccion: punto.direccionMarcador, distrito: punto.distritoMarcador } : null }) }));
  }

  async crear(contexto: Contexto, clienteId: number, datos: DatosPunto): Promise<number> {
    // Una foto antes que la dirección crea el punto vacío: para eso basta poder agregar fotos
    await this.cartera.exigirEdicion(contexto.yo, clienteId, 'UBI_CREAR', ...(datos.punto === null ? ['FOTO_AGREGAR' as const] : []));
    this.exigirCoincidencia(datos);
    // Otro punto del vendedor no le quita el lugar al principal, que ya está guardado
    if (contexto.yo.rol === 'VENDEDOR' && datos.principal && (await this.puntos.deCliente(clienteId)).length > 0) datos = { ...datos, principal: false };
    return this.puntos.crear(datos, {
      ...contexto, clienteId, operacion: 'CREAR', anteriores: null, nuevos: datos, puntoGoogle: datos.google, puntoNuevo: datos.punto });
  }

  async actualizar(contexto: Contexto, clienteId: number, id: number, version: Buffer, datos: DatosPunto): Promise<void> {
    const antes = await this.punto(contexto.yo, clienteId, id);
    // Completar un punto que todavía no tiene ubicación es registrarla, no cambiarla
    await this.cartera.exigirEdicion(contexto.yo, clienteId, antes.latitude === null ? 'UBI_CREAR' : 'UBI_CAMBIAR');
    this.exigirAbierta(contexto.yo, antes);
    this.exigirCoincidencia(datos);
    // Al vendedor le pueden quedar otros apartados por corregir: sigue observado hasta que avise que terminó
    const faltaMas = contexto.yo.rol === 'VENDEDOR' && antes.apartados.some((uno) => uno !== 'ubicacion');
    const estado = faltaMas ? 'OBSERVADO' : estadoAlGuardar(datos.punto !== null, antes.fotos);
    const confirma = estado === 'CONFIRMADO' && (antes.estado === 'BORRADOR' || antes.estado === 'OBSERVADO');
    if (!await this.puntos.actualizar(id, version, datos, estado, {
      ...contexto, clienteId, operacion: confirma ? 'CONFIRMAR' : 'MODIFICAR', anteriores: antes, nuevos: { ...datos, estado },
      puntoAnterior: lugar(antes), puntoGoogle: datos.google, puntoNuevo: datos.punto })) throw new ConflictException(CAMBIADO);
  }

  async confirmar(contexto: Contexto, clienteId: number, id: number, version: Buffer): Promise<void> {
    const antes = await this.editable(contexto.yo, clienteId, id, ...REGISTRO as [Permiso, ...Permiso[]]);
    // Lo enviado o aprobado no vuelve a revisión porque el vendedor lo reenvíe
    if (contexto.yo.rol === 'VENDEDOR' && (antes.estado === 'CONFIRMADO' || antes.estado === 'VALIDADO')) throw new ConflictException('Este registro ya fue enviado. Solo se puede cambiar cuando te pidan una corrección.');
    const falta = faltaParaConfirmar(lugar(antes) !== null, antes.fotos);
    if (falta) throw new ConflictException(falta);
    if (!await this.puntos.confirmar(id, version, {
      ...contexto, clienteId, operacion: 'CONFIRMAR', anteriores: { estado: antes.estado }, nuevos: { estado: 'CONFIRMADO' },
      puntoNuevo: lugar(antes) })) throw new ConflictException(CAMBIADO);
  }

  /** Una foto nueva o retirada: el borrador ya puede confirmarse, y lo aprobado se revisa otra vez. */
  async alCambiarFotos(contexto: Contexto, clienteId: number, id: number): Promise<void> {
    const punto = await this.punto(contexto.yo, clienteId, id);
    if ((punto.estado === 'BORRADOR' || punto.estado === 'VALIDADO') && !faltaParaConfirmar(lugar(punto) !== null, punto.fotos)) {
      await this.confirmar(contexto, clienteId, id, Buffer.from(punto.version, 'hex'));
    }
  }

  async retirar(contexto: Contexto, clienteId: number, id: number): Promise<void> {
    const antes = await this.editable(contexto.yo, clienteId, id, 'UBI_QUITAR');
    this.exigirAbierta(contexto.yo, antes);
    await this.puntos.retirar(id, { ...contexto, clienteId, operacion: 'RETIRAR', anteriores: antes, nuevos: null, puntoAnterior: lugar(antes) });
  }

  async revisar(contexto: Contexto, clienteId: number, id: number, version: Buffer, valida: boolean, observacion: string | null, apartados: Apartado[]): Promise<void> {
    const permiso = valida ? 'APROBAR' : 'CORREGIR';
    if (!puede(contexto.yo, permiso)) throw new ForbiddenException(sinPermiso(permiso));
    const antes = await this.punto(contexto.yo, clienteId, id);
    if (antes.estado === 'BORRADOR') throw new ConflictException('El punto todavía no está confirmado.');
    if (!await this.puntos.revisar(id, version, valida, observacion, apartados, {
      ...contexto, motivo: observacion && textoCorreccion(apartados, observacion), clienteId, operacion: valida ? 'VALIDAR' : 'OBSERVAR',
      anteriores: { estado: antes.estado }, nuevos: { estado: valida ? 'VALIDADO' : 'OBSERVADO' }, puntoNuevo: lugar(antes),
    })) throw new ConflictException(CAMBIADO);
  }

  /** El punto, si la persona tiene alguno de estos permisos sobre ese cliente. */
  async editable(yo: Persona, clienteId: number, id: number, ...permisos: [Permiso, ...Permiso[]]): Promise<PuntoGuardado> {
    await this.cartera.exigirEdicion(yo, clienteId, ...permisos);
    return this.punto(yo, clienteId, id);
  }

  /** Un borrador que nació de una foto todavía no tiene ubicación: esa sí se completa. Es un 409 para que un reenvío reconozca lo que ya había llegado. */
  private exigirAbierta(yo: Persona, punto: PuntoGuardado): void {
    if (punto.latitude !== null && cerrado(yo.rol, 'ubicacion', [punto])) throw new ConflictException(CERRADA);
  }

  private exigirCoincidencia(datos: DatosPunto): void {
    const { estado, motivos } = evaluarUbicacion(datos);
    if (estado === 'REVISAR' && !datos.diferenciaAceptada) {
      throw new ConflictException(`El marcador no coincide con la dirección. ${motivos.join(' ')} Corrige uno de los dos o confirma que el marcador está bien.`);
    }
  }

  private async punto(yo: Persona, clienteId: number, id: number): Promise<PuntoGuardado> {
    const punto = (await this.listar(yo, clienteId)).find((item) => item.id === id);
    if (!punto) throw new NotFoundException('El punto de entrega ya no existe.');
    return punto;
  }
}
