import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

import type { Coordenadas, Persona } from '../../../comun/tipos/persona';
import type { Contexto } from '../../auditoria/tipos/registro';
import { CarteraService } from '../../cartera/servicios/cartera.service';
import { puedeRevisar } from '../../cartera/utilidades/alcance';
import { type DatosPunto, type PuntoGuardado, PuntosRepositorio } from '../tipos/punto';
import { evaluarUbicacion } from '../utilidades/evaluar-ubicacion';
import { estadoAlGuardar, faltaParaConfirmar } from '../utilidades/estado-punto';

const CAMBIADO = 'Otra persona cambió este punto mientras lo editabas. Ábrelo de nuevo para ver la versión actual.';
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
    await this.cartera.exigirEdicion(contexto.yo, clienteId);
    this.exigirCoincidencia(datos);
    return this.puntos.crear(datos, {
      ...contexto, clienteId, operacion: 'CREAR', anteriores: null, nuevos: datos, puntoGoogle: datos.google, puntoNuevo: datos.punto });
  }

  async actualizar(contexto: Contexto, clienteId: number, id: number, version: Buffer, datos: DatosPunto): Promise<void> {
    const antes = await this.editable(contexto.yo, clienteId, id);
    this.exigirCoincidencia(datos);
    const estado = estadoAlGuardar(datos.punto !== null, antes.fotos);
    const confirma = estado === 'CONFIRMADO' && (antes.estado === 'BORRADOR' || antes.estado === 'OBSERVADO');
    if (!await this.puntos.actualizar(id, version, datos, estado, {
      ...contexto, clienteId, operacion: confirma ? 'CONFIRMAR' : 'MODIFICAR', anteriores: antes, nuevos: { ...datos, estado },
      puntoAnterior: lugar(antes), puntoGoogle: datos.google, puntoNuevo: datos.punto })) throw new ConflictException(CAMBIADO);
  }

  async confirmar(contexto: Contexto, clienteId: number, id: number, version: Buffer): Promise<void> {
    const antes = await this.editable(contexto.yo, clienteId, id);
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
    const antes = await this.editable(contexto.yo, clienteId, id);
    await this.puntos.retirar(id, { ...contexto, clienteId, operacion: 'RETIRAR', anteriores: antes, nuevos: null, puntoAnterior: lugar(antes) });
  }

  async revisar(contexto: Contexto, clienteId: number, id: number, version: Buffer, valida: boolean, observacion: string | null): Promise<void> {
    if (!puedeRevisar(contexto.yo.rol)) throw new ForbiddenException('Tu rol no permite revisar puntos.');
    const antes = await this.punto(contexto.yo, clienteId, id);
    if (antes.estado === 'BORRADOR') throw new ConflictException('El punto todavía no está confirmado.');
    if (!await this.puntos.revisar(id, version, valida, observacion, {
      ...contexto, motivo: observacion, clienteId, operacion: valida ? 'VALIDAR' : 'OBSERVAR',
      anteriores: { estado: antes.estado }, nuevos: { estado: valida ? 'VALIDADO' : 'OBSERVADO' }, puntoNuevo: lugar(antes),
    })) throw new ConflictException(CAMBIADO);
  }

  /** El punto, si la persona puede registrar datos de ese cliente. */
  async editable(yo: Persona, clienteId: number, id: number): Promise<PuntoGuardado> {
    await this.cartera.exigirEdicion(yo, clienteId);
    return this.punto(yo, clienteId, id);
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
