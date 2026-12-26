import { useState } from 'react';

import { useDatos } from '../../../compartido/api/useDatos';
import { usePendientesDe } from '../../sinConexion/contexto/SinConexionContext';
import type { Cliente, Contacto, Foto, Punto } from '../tipos/cliente';

/** Todo lo de un cliente, con lo que está en este equipo sin subir. */
export function useFichaCliente(id: string) {
  const ruta = `/clientes/${encodeURIComponent(id)}`;
  const cliente = useDatos<Cliente>(ruta);
  const puntos = useDatos<{ puntos: Punto[] }>(`${ruta}/puntos`);
  const contactos = useDatos<{ contactos: Contacto[] }>(`${ruta}/contactos`);
  const fotos = useDatos<{ fotos: Foto[] }>(`${ruta}/fotos`);
  const combinar = usePendientesDe(ruta);
  const [version, setVersion] = useState(0);
  const partes = [cliente, puntos, contactos, fotos];
  const listo = cliente.datos && puntos.datos && contactos.datos && fotos.datos;
  return {
    ruta, version,
    error: partes.find((parte) => parte.error && !parte.datos)?.error ?? null,
    recargar: () => { setVersion((antes) => antes + 1); partes.forEach((parte) => parte.recargar()); },
    datos: listo ? { cliente: cliente.datos!, ...combinar({ puntos: puntos.datos!.puntos, contactos: contactos.datos!.contactos, fotos: fotos.datos!.fotos }) } : null,
  };
}
