const entero = (value: string | undefined, defecto: number): number => {
  const numero = Number.parseInt(value ?? '', 10);
  return Number.isFinite(numero) && numero > 0 ? numero : defecto;
};
const logico = (value: string | undefined, defecto: boolean): boolean =>
  (value?.trim() ? !['0', 'false', 'no', 'off'].includes(value.trim().toLowerCase()) : defecto);
const lista = (value: string | undefined): string[] => (value ?? '').split(',').map((item) => item.trim()).filter(Boolean);

export default () => {
  const produccion = process.env.NODE_ENV === 'production';
  return {
    produccion,
    port: entero(process.env.PORT, 3100),
    host: process.env.HOST?.trim() || '127.0.0.1',
    serveWeb: logico(process.env.SERVE_WEB, produccion),
    // La documentación de la API queda cerrada en producción
    swaggerEnabled: logico(process.env.SWAGGER_ENABLED, !produccion),
    auth: {
      secret: process.env.AUTH_SECRET?.trim() || '',
      googleClientIds: lista(process.env.GOOGLE_CLIENT_IDS),
      googleAllowedDomains: lista(process.env.GOOGLE_ALLOWED_DOMAINS).map((dominio) => dominio.toLowerCase()),
    },
    database: {
      host: process.env.DB_HOST?.trim() || '',
      port: entero(process.env.DB_PORT, 1433),
      name: process.env.DB_NAME?.trim() || 'DB_GP_Comercial',
      user: process.env.DB_USER?.trim() || '',
      password: process.env.DB_PASSWORD || '',
      encrypt: logico(process.env.DB_ENCRYPT, false),
      trustServerCertificate: logico(process.env.DB_TRUST_SERVER_CERTIFICATE, true),
    },
    // Sin él, los clientes se actualizan solo con la tarea de cada 5 minutos
    erp: { servidorEnlazado: process.env.ERP_SERVIDOR_ENLAZADO?.trim() || '' },
    fotosDir: process.env.FOTOS_DIR?.trim() || '',
  };
};
