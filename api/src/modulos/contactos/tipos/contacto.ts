import type { Registro } from '../../auditoria/tipos/registro';

export interface DatosContacto {
  /** null = contacto general del cliente. */
  puntoId: number | null;
  nombre: string;
  cargo: string | null;
  telefono: string | null;
  whatsapp: string | null;
  correo: string | null;
}
export interface ContactoGuardado extends DatosContacto { id: number; clienteId: number }

export abstract class ContactosRepositorio {
  abstract deCliente(clienteId: number): Promise<ContactoGuardado[]>;
  abstract crear(datos: DatosContacto, registro: Registro): Promise<number>;
  abstract actualizar(id: number, datos: DatosContacto, registro: Registro): Promise<boolean>;
  abstract retirar(id: number, registro: Registro): Promise<boolean>;
}
