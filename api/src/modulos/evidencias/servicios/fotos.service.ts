import { createHash, randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';

import type { Persona } from '../../../comun/tipos/persona';
import type { Contexto } from '../../auditoria/tipos/registro';
import { CarteraService } from '../../cartera/servicios/cartera.service';
import { puedeRevisar } from '../../cartera/utilidades/alcance';
import { ContactosService } from '../../contactos/servicios/contactos.service';
import { PuntosService } from '../../puntosEntrega/servicios/puntos.service';
import { cerrado, fotosCompletas } from '../../puntosEntrega/utilidades/correccion';
import { AnalizadorFotos, type DatosFoto, type FotoGuardada, FotosAlmacen, FotosRepositorio } from '../tipos/foto';
import { esImagen } from '../utilidades/firma-imagen';
import { normalizarFoto } from '../utilidades/normalizar-foto';

const MAX_POR_PUNTO = 12;
const NO_ES_FOTO = 'No se pudo leer la foto. Usa una imagen JPG, PNG o WebP.';

@Injectable()
export class FotosService {
  constructor(private readonly cartera: CarteraService, private readonly puntos: PuntosService, private readonly contactos: ContactosService,
    private readonly fotos: FotosRepositorio, private readonly almacen: FotosAlmacen, private readonly analizador: AnalizadorFotos) {}

  async listar(yo: Persona, clienteId: number): Promise<FotoGuardada[]> {
    await this.cartera.exigir(yo, clienteId);
    return this.fotos.deCliente(clienteId);
  }

  async versiones(yo: Persona, clienteId: number): Promise<FotoGuardada[]> {
    await this.cartera.exigir(yo, clienteId);
    return this.fotos.versiones(clienteId);
  }

  async subir(contexto: Contexto, clienteId: number, puntoId: number, datos: DatosFoto, contenido: Buffer, id: string = randomUUID()): Promise<string> {
    const punto = await this.puntos.editable(contexto.yo, clienteId, puntoId);
    // Se subió antes, pero la respuesta no llegó al celular: no se repite
    const previa = await this.fotos.foto(id);
    if (previa) {
      if (previa.puntoId !== puntoId) throw new ConflictException('Esta foto ya está en otro punto.');
      return id;
    }
    const [puntos, contactos] = await Promise.all([this.puntos.listar(contexto.yo, clienteId), this.contactos.listar(contexto.yo, clienteId)]);
    if (fotosCompletas(contexto.yo.rol, punto, puntos, contactos)) {
      throw new ConflictException('Las fotos de este registro ya están guardadas. Solo se pueden cambiar cuando te pidan corregir las fotografías.');
    }
    if (punto.fotos >= MAX_POR_PUNTO) throw new ConflictException(`Cada punto admite hasta ${MAX_POR_PUNTO} fotos. Quita una para subir otra.`);
    if (!esImagen(contenido)) throw new BadRequestException(NO_ES_FOTO);
    if (await this.analizador.analizar(contenido) === 'INFECTADA') {
      await this.fotos.anotarRechazo(contexto, `El antivirus detectó una amenaza en una foto del punto «${punto.nombre}»`);
      throw new UnprocessableEntityException('La foto no se aceptó: el antivirus encontró un archivo peligroso. Toma la foto de nuevo con la cámara.');
    }
    // Se guarda una imagen nueva hecha solo con los píxeles: cualquier código escondido en el original se pierde
    const imagen = await normalizarFoto(contenido);
    if (!imagen) throw new BadRequestException(NO_ES_FOTO);
    await this.almacen.guardar(id, imagen);
    try {
      await this.fotos.crear({ id, puntoId, ...datos, bytes: imagen.length, sha256: createHash('sha256').update(imagen).digest('hex') },
        { ...contexto, clienteId, operacion: 'CREAR', anteriores: null, nuevos: datos });
    } catch (error) {
      await this.almacen.quitar(id);
      throw error;
    }
    await this.puntos.alCambiarFotos(contexto, clienteId, puntoId);
    return id;
  }

  async leer(yo: Persona, id: string): Promise<Buffer> {
    // Las versiones anteriores solo las ve quien revisa
    const foto = await this.foto(id, puedeRevisar(yo.rol));
    await this.cartera.exigir(yo, foto.clienteId);
    const imagen = await this.almacen.leer(id);
    if (!imagen) throw new NotFoundException('La foto no está disponible.');
    return imagen;
  }

  /** Deja de mostrarse, pero el archivo se conserva para el historial. */
  async retirar(contexto: Contexto, id: string): Promise<void> {
    const { clienteId, puntoId, tipo, origen } = await this.foto(id);
    const punto = await this.puntos.editable(contexto.yo, clienteId, puntoId);
    if (cerrado(contexto.yo.rol, 'fotografias', [punto])) throw new ConflictException('Esta foto ya está guardada. Solo se puede cambiar cuando te pidan corregir las fotografías.');
    if (punto.fotos <= 1 && punto.estado !== 'BORRADOR') {
      throw new ConflictException('Es la única foto de un punto confirmado. Sube otra antes de quitarla.');
    }
    await this.fotos.retirar(id, puntoId, { ...contexto, clienteId, operacion: 'RETIRAR', anteriores: { tipo, origen }, nuevos: null });
    await this.puntos.alCambiarFotos(contexto, clienteId, puntoId);
  }

  private async foto(id: string, anteriores = false): Promise<FotoGuardada> {
    const foto = await this.fotos.foto(id);
    if (!foto || (!foto.activa && !anteriores)) throw new NotFoundException('La foto no está disponible.');
    return foto;
  }
}
