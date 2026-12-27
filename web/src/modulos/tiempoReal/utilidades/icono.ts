const POR_ACCION: Record<string, string> = {
  OBSERVAR: 'pi-comment', VALIDAR: 'pi-check-circle', ASIGNADOS: 'pi-user-plus', REACTIVADOS: 'pi-replay', INACTIVADOS: 'pi-user-minus', INGRESO: 'pi-sign-in', SALIDA: 'pi-sign-out', SESION_VENCIDA: 'pi-clock',
  INGRESO_RECHAZADO: 'pi-lock', FOTO_RECHAZADA: 'pi-shield', SESION_REEMPLAZADA: 'pi-sync', USUARIO_CREADO: 'pi-id-card', USUARIO_MODIFICADO: 'pi-id-card',
  ACCESO_SOLICITADO: 'pi-user-plus', ACCESO_NEGADO: 'pi-ban', EXPORTACION: 'pi-download', CLAVE_MAPA: 'pi-key', PERMISOS_CAMBIADOS: 'pi-lock-open', CARTERA_ASIGNADA: 'pi-briefcase', CARTERA_RETIRADA: 'pi-briefcase',
};
/** Los cambios en un cliente comparten acción: el título dice sobre qué fueron. */
const POR_TITULO: [string, string][] = [['Ubicación', 'pi-map-marker'], ['Fotografía', 'pi-camera'], ['Contacto', 'pi-phone'], ['Clasificación', 'pi-tag']];

export const iconoDe = ({ accion, titulo }: { accion: string; titulo: string }): string =>
  POR_ACCION[accion] ?? POR_TITULO.find(([inicio]) => titulo.startsWith(inicio))?.[1] ?? 'pi-bell';
