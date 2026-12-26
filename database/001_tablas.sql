/*
  001 - Base DB_GP_Comercial: módulo web de los vendedores.

  Cada vendedor confirma los puntos de entrega, fotos y contactos de los clientes de su cartera.
  La cartera la manda el ERP (cod_vende); aquí solo se copia. El ERP nunca se modifica.

    ClientesERP, CarterasERP, ClienteCambiosERP, Sincronizaciones   copia del ERP (002)
    Usuarios, UsuarioCarteras, Sesiones, Auditoria                  quién entra y qué cartera ve
    PuntosEntrega, Contactos, Fotos, Historial                      lo que registra el vendedor

  Historial y Auditoria solo aceptan filas nuevas: un trigger impide cambiarlas o borrarlas.
  Compatible con SQL Server 2014. Se puede ejecutar más de una vez.
*/
SET NOCOUNT ON;
IF DB_ID(N'DB_GP_Comercial') IS NULL
    EXEC (N'CREATE DATABASE DB_GP_Comercial COLLATE Modern_Spanish_CI_AS;');
GO
USE DB_GP_Comercial;
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

/* ---------- Copia del ERP ---------- */

IF OBJECT_ID(N'dbo.Sincronizaciones', N'U') IS NULL
    CREATE TABLE dbo.Sincronizaciones (
        id_sincronizacion bigint IDENTITY(1, 1) NOT NULL CONSTRAINT PK_Sincronizaciones PRIMARY KEY,
        inicio_utc datetime2(3) NOT NULL CONSTRAINT DF_Sincronizaciones_Inicio DEFAULT sysutcdatetime(),
        fin_utc datetime2(3) NULL,
        estado varchar(10) NOT NULL CONSTRAINT DF_Sincronizaciones_Estado DEFAULT 'EN_CURSO',
        leidos int NULL,
        nuevos int NULL,
        modificados int NULL,
        retirados int NULL,
        error nvarchar(2000) NULL,
        CONSTRAINT CK_Sincronizaciones_Estado CHECK (estado IN ('EN_CURSO', 'CORRECTA', 'ERROR'))
    );
GO
-- Catálogo de vendedores del ERP (grupo 025): personas, sectores y canales. También trae a los supervisores.
IF OBJECT_ID(N'dbo.CarterasERP', N'U') IS NULL
    CREATE TABLE dbo.CarterasERP (
        cod_cartera varchar(3) NOT NULL CONSTRAINT PK_CarterasERP PRIMARY KEY,
        nombre nvarchar(100) NOT NULL,
        activo bit NOT NULL,
        sincronizado_utc datetime2(3) NOT NULL CONSTRAINT DF_CarterasERP_Sincronizado DEFAULT sysutcdatetime()
    );
GO
IF OBJECT_ID(N'dbo.ClientesERP', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ClientesERP (
        -- Correlativo propio, el que ve el vendedor. En la primera carga sigue el orden alfabético.
        id_cliente int NOT NULL CONSTRAINT PK_ClientesERP PRIMARY KEY,
        -- Id_Analit: solo para enlazar con el ERP, no se muestra
        id_cliente_erp int NOT NULL CONSTRAINT UQ_ClientesERP_Erp UNIQUE,
        codigo varchar(15) NULL,
        nombre nvarchar(100) NOT NULL,
        abreviatura nvarchar(50) NULL,
        ruc varchar(15) NULL,
        -- 210001 directo, 210002 tercero, 210003 principal, 210004 otros; NULL o 210000 = sin clasificar
        tipo_codigo varchar(6) NULL,
        -- Titular del que depende (id_cliente_erp); muchos terceros no lo tienen en el ERP
        id_titular_erp int NULL,
        cod_vendedor varchar(3) NULL,
        cod_supervisor varchar(3) NULL,
        direccion_fiscal nvarchar(120) NULL,
        direccion_guia nvarchar(120) NULL,
        telefono1 varchar(12) NULL,
        telefono2 varchar(12) NULL,
        correo1 varchar(100) NULL,
        correo2 varchar(100) NULL,
        contacto1 nvarchar(50) NULL,
        contacto2 nvarchar(50) NULL,
        -- Referencia del ERP: nunca vale como punto confirmado
        latitud_erp decimal(9, 6) NULL,
        longitud_erp decimal(9, 6) NULL,
        creado_erp datetime NULL,
        modificado_erp datetime NULL,
        -- 0 = anulado en el ERP o dejó de ser cliente: sale de la cartera y conserva su historial
        activo bit NOT NULL,
        -- 1 = ya existía al crear esta base; 0 = cliente nuevo que apareció después
        carga_inicial bit NOT NULL,
        registrado_utc datetime2(3) NOT NULL CONSTRAINT DF_ClientesERP_Registrado DEFAULT sysutcdatetime(),
        actualizado_utc datetime2(3) NOT NULL CONSTRAINT DF_ClientesERP_Actualizado DEFAULT sysutcdatetime()
    );
    CREATE INDEX IX_ClientesERP_Cartera ON dbo.ClientesERP (cod_vendedor, activo, nombre);
    CREATE INDEX IX_ClientesERP_Supervisor ON dbo.ClientesERP (cod_supervisor, activo, nombre);
    CREATE INDEX IX_ClientesERP_Nombre ON dbo.ClientesERP (nombre);
END;
GO
-- Lo que cambió en el ERP desde la última copia: alimenta «clientes nuevos» y las alertas del vendedor.
IF OBJECT_ID(N'dbo.ClienteCambiosERP', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ClienteCambiosERP (
        id_cambio bigint IDENTITY(1, 1) NOT NULL CONSTRAINT PK_ClienteCambiosERP PRIMARY KEY,
        id_cliente int NOT NULL CONSTRAINT FK_ClienteCambiosERP_Cliente REFERENCES dbo.ClientesERP (id_cliente),
        id_sincronizacion bigint NOT NULL
            CONSTRAINT FK_ClienteCambiosERP_Sincronizacion REFERENCES dbo.Sincronizaciones (id_sincronizacion),
        tipo varchar(15) NOT NULL,
        valor_anterior nvarchar(500) NULL,
        valor_nuevo nvarchar(500) NULL,
        fecha_utc datetime2(3) NOT NULL CONSTRAINT DF_ClienteCambiosERP_Fecha DEFAULT sysutcdatetime(),
        CONSTRAINT CK_ClienteCambiosERP_Tipo CHECK (tipo IN
            ('NUEVO', 'NOMBRE', 'CARTERA', 'SUPERVISOR', 'CLASIFICACION', 'DIRECCION', 'CONTACTO', 'RETIRADO', 'REACTIVADO'))
    );
    CREATE INDEX IX_ClienteCambiosERP_Cliente ON dbo.ClienteCambiosERP (id_cliente, fecha_utc DESC);
    CREATE INDEX IX_ClienteCambiosERP_Fecha ON dbo.ClienteCambiosERP (fecha_utc DESC);
END;
GO

/* ---------- Acceso ---------- */

-- Aquí no se guarda ninguna contraseña: la identidad la comprueba el ingreso (Google o usuario del ERP).
IF OBJECT_ID(N'dbo.Usuarios', N'U') IS NULL
    CREATE TABLE dbo.Usuarios (
        id_usuario int IDENTITY(1, 1) NOT NULL CONSTRAINT PK_Usuarios PRIMARY KEY,
        cuenta varchar(150) NOT NULL CONSTRAINT UQ_Usuarios_Cuenta UNIQUE,
        nombre nvarchar(150) NOT NULL,
        rol varchar(12) NOT NULL,
        activo bit NOT NULL CONSTRAINT DF_Usuarios_Activo DEFAULT 1,
        creado_por nvarchar(150) NOT NULL,
        creado_utc datetime2(3) NOT NULL CONSTRAINT DF_Usuarios_Creado DEFAULT sysutcdatetime(),
        modificado_por nvarchar(150) NULL,
        modificado_utc datetime2(3) NULL,
        CONSTRAINT CK_Usuarios_Rol CHECK (rol IN ('VENDEDOR', 'SUPERVISOR', 'DISTRIBUCION', 'ADMIN'))
    );
GO
-- Una persona puede llevar varias carteras. Quitarla cierra la fila con fecha; no se borra.
IF OBJECT_ID(N'dbo.UsuarioCarteras', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.UsuarioCarteras (
        id_asignacion int IDENTITY(1, 1) NOT NULL CONSTRAINT PK_UsuarioCarteras PRIMARY KEY,
        id_usuario int NOT NULL CONSTRAINT FK_UsuarioCarteras_Usuario REFERENCES dbo.Usuarios (id_usuario),
        cod_cartera varchar(3) NOT NULL CONSTRAINT FK_UsuarioCarteras_Cartera REFERENCES dbo.CarterasERP (cod_cartera),
        asignado_por nvarchar(150) NOT NULL,
        desde_utc datetime2(3) NOT NULL CONSTRAINT DF_UsuarioCarteras_Desde DEFAULT sysutcdatetime(),
        retirado_por nvarchar(150) NULL,
        hasta_utc datetime2(3) NULL
    );
    CREATE UNIQUE INDEX UX_UsuarioCarteras_Vigente ON dbo.UsuarioCarteras (id_usuario, cod_cartera) WHERE hasta_utc IS NULL;
END;
GO
-- El índice único garantiza una sola sesión abierta por persona, entre desde donde entre.
IF OBJECT_ID(N'dbo.Sesiones', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Sesiones (
        id_sesion uniqueidentifier NOT NULL CONSTRAINT PK_Sesiones PRIMARY KEY NONCLUSTERED,
        id_usuario int NOT NULL CONSTRAINT FK_Sesiones_Usuario REFERENCES dbo.Usuarios (id_usuario),
        inicio_utc datetime2(3) NOT NULL CONSTRAINT DF_Sesiones_Inicio DEFAULT sysutcdatetime(),
        ultima_actividad_utc datetime2(3) NOT NULL CONSTRAINT DF_Sesiones_Actividad DEFAULT sysutcdatetime(),
        cerrada_utc datetime2(3) NULL,
        motivo_cierre varchar(12) NULL,
        ip varchar(45) NULL,
        navegador nvarchar(300) NULL,
        CONSTRAINT CK_Sesiones_Cierre CHECK (
            (cerrada_utc IS NULL AND motivo_cierre IS NULL)
            OR (cerrada_utc IS NOT NULL AND motivo_cierre IS NOT NULL
                AND motivo_cierre IN ('SALIDA', 'REEMPLAZADA', 'VENCIDA', 'REVOCADA')))
    );
    CREATE CLUSTERED INDEX IX_Sesiones_Inicio ON dbo.Sesiones (inicio_utc);
    CREATE UNIQUE INDEX UX_Sesiones_Abierta ON dbo.Sesiones (id_usuario) WHERE cerrada_utc IS NULL;
END;
GO
-- Ingresos y administración. Los cambios de datos del cliente van en Historial.
IF OBJECT_ID(N'dbo.Auditoria', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Auditoria (
        id_auditoria bigint IDENTITY(1, 1) NOT NULL CONSTRAINT PK_Auditoria PRIMARY KEY,
        fecha_utc datetime2(3) NOT NULL CONSTRAINT DF_Auditoria_Fecha DEFAULT sysutcdatetime(),
        -- INGRESO, INGRESO_RECHAZADO, SALIDA, SESION_REEMPLAZADA, USUARIO_CREADO, USUARIO_MODIFICADO,
        -- CARTERA_ASIGNADA, CARTERA_RETIRADA
        accion varchar(20) NOT NULL,
        -- La cuenta tal como se escribió; id_usuario NULL = no existe
        cuenta varchar(150) NULL,
        id_usuario int NULL CONSTRAINT FK_Auditoria_Usuario REFERENCES dbo.Usuarios (id_usuario),
        id_sesion uniqueidentifier NULL,
        detalle nvarchar(300) NULL,
        realizado_por nvarchar(150) NULL,
        ip varchar(45) NULL,
        navegador nvarchar(300) NULL,
        -- Punto que dio el navegador, solo si la persona lo permitió
        latitud decimal(9, 6) NULL,
        longitud decimal(9, 6) NULL,
        precision_m int NULL
    );
    CREATE INDEX IX_Auditoria_Fecha ON dbo.Auditoria (fecha_utc DESC);
    CREATE INDEX IX_Auditoria_Usuario ON dbo.Auditoria (id_usuario, fecha_utc DESC);
END;
GO

/* ---------- Lo que registra el vendedor ---------- */

-- Un cliente puede tener varios puntos (almacén, tienda, puesto de mercado).
IF OBJECT_ID(N'dbo.PuntosEntrega', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.PuntosEntrega (
        id_punto int IDENTITY(1, 1) NOT NULL CONSTRAINT PK_PuntosEntrega PRIMARY KEY,
        id_cliente int NOT NULL CONSTRAINT FK_PuntosEntrega_Cliente REFERENCES dbo.ClientesERP (id_cliente),
        nombre nvarchar(100) NOT NULL,
        direccion nvarchar(250) NOT NULL,
        departamento nvarchar(60) NULL,
        provincia nvarchar(60) NULL,
        distrito nvarchar(60) NULL,
        -- Por dónde entra el camión, número de puesto, puerta
        referencia nvarchar(500) NULL,
        horario nvarchar(200) NULL,
        -- Punto exacto que confirmó el vendedor
        latitud decimal(9, 6) NULL,
        longitud decimal(9, 6) NULL,
        -- Punto que devolvió Google antes de moverlo; NULL = se marcó a mano
        latitud_google decimal(9, 6) NULL,
        longitud_google decimal(9, 6) NULL,
        google_place_id varchar(300) NULL,
        principal bit NOT NULL CONSTRAINT DF_PuntosEntrega_Principal DEFAULT 0,
        estado varchar(12) NOT NULL CONSTRAINT DF_PuntosEntrega_Estado DEFAULT 'BORRADOR',
        observacion nvarchar(500) NULL,
        revisado_por int NULL CONSTRAINT FK_PuntosEntrega_Revisor REFERENCES dbo.Usuarios (id_usuario),
        revisado_utc datetime2(3) NULL,
        activo bit NOT NULL CONSTRAINT DF_PuntosEntrega_Activo DEFAULT 1,
        creado_por int NOT NULL CONSTRAINT FK_PuntosEntrega_Creador REFERENCES dbo.Usuarios (id_usuario),
        creado_utc datetime2(3) NOT NULL CONSTRAINT DF_PuntosEntrega_Creado DEFAULT sysutcdatetime(),
        modificado_por int NOT NULL CONSTRAINT FK_PuntosEntrega_Editor REFERENCES dbo.Usuarios (id_usuario),
        modificado_utc datetime2(3) NOT NULL CONSTRAINT DF_PuntosEntrega_Modificado DEFAULT sysutcdatetime(),
        -- Evita que dos personas se pisen: la API la compara al guardar
        version_fila rowversion NOT NULL,
        CONSTRAINT UQ_PuntosEntrega_Cliente UNIQUE (id_punto, id_cliente),
        -- CONFIRMADO: lo confirmó el vendedor. VALIDADO: Distribución lo aprobó y ya sirve para la geocerca.
        CONSTRAINT CK_PuntosEntrega_Estado CHECK (estado IN ('BORRADOR', 'CONFIRMADO', 'OBSERVADO', 'VALIDADO')),
        CONSTRAINT CK_PuntosEntrega_Coordenadas CHECK (
            (latitud IS NULL AND longitud IS NULL AND estado = 'BORRADOR')
            OR (latitud IS NOT NULL AND longitud IS NOT NULL
                AND latitud BETWEEN -90 AND 90 AND longitud BETWEEN -180 AND 180))
    );
    CREATE INDEX IX_PuntosEntrega_Cliente ON dbo.PuntosEntrega (id_cliente, activo) INCLUDE (estado);
    CREATE UNIQUE INDEX UX_PuntosEntrega_Principal ON dbo.PuntosEntrega (id_cliente) WHERE principal = 1 AND activo = 1;
END;
GO
IF OBJECT_ID(N'dbo.Contactos', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Contactos (
        id_contacto int IDENTITY(1, 1) NOT NULL CONSTRAINT PK_Contactos PRIMARY KEY,
        id_cliente int NOT NULL CONSTRAINT FK_Contactos_Cliente REFERENCES dbo.ClientesERP (id_cliente),
        -- NULL = contacto general del cliente
        id_punto int NULL,
        nombre nvarchar(150) NOT NULL,
        cargo nvarchar(80) NULL,
        telefono varchar(20) NULL,
        whatsapp varchar(20) NULL,
        correo varchar(150) NULL,
        activo bit NOT NULL CONSTRAINT DF_Contactos_Activo DEFAULT 1,
        creado_por int NOT NULL CONSTRAINT FK_Contactos_Creador REFERENCES dbo.Usuarios (id_usuario),
        creado_utc datetime2(3) NOT NULL CONSTRAINT DF_Contactos_Creado DEFAULT sysutcdatetime(),
        modificado_por int NOT NULL CONSTRAINT FK_Contactos_Editor REFERENCES dbo.Usuarios (id_usuario),
        modificado_utc datetime2(3) NOT NULL CONSTRAINT DF_Contactos_Modificado DEFAULT sysutcdatetime(),
        -- El punto tiene que ser del mismo cliente
        CONSTRAINT FK_Contactos_Punto FOREIGN KEY (id_punto, id_cliente) REFERENCES dbo.PuntosEntrega (id_punto, id_cliente),
        CONSTRAINT CK_Contactos_Medio CHECK (telefono IS NOT NULL OR whatsapp IS NOT NULL OR correo IS NOT NULL)
    );
    CREATE INDEX IX_Contactos_Cliente ON dbo.Contactos (id_cliente, activo);
END;
GO
-- La imagen se guarda como archivo en el servidor; aquí queda a qué punto pertenece y su huella.
IF OBJECT_ID(N'dbo.Fotos', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Fotos (
        id_foto uniqueidentifier NOT NULL CONSTRAINT PK_Fotos PRIMARY KEY NONCLUSTERED,
        id_punto int NOT NULL CONSTRAINT FK_Fotos_Punto REFERENCES dbo.PuntosEntrega (id_punto),
        tipo varchar(10) NOT NULL,
        -- GALERIA: no se asume que se tomó en el lugar
        origen varchar(8) NOT NULL,
        tamano_bytes int NOT NULL,
        sha256 char(64) NOT NULL,
        activo bit NOT NULL CONSTRAINT DF_Fotos_Activo DEFAULT 1,
        subida_por int NOT NULL CONSTRAINT FK_Fotos_Usuario REFERENCES dbo.Usuarios (id_usuario),
        subida_utc datetime2(3) NOT NULL CONSTRAINT DF_Fotos_Subida DEFAULT sysutcdatetime(),
        retirada_por int NULL CONSTRAINT FK_Fotos_Retiro REFERENCES dbo.Usuarios (id_usuario),
        retirada_utc datetime2(3) NULL,
        CONSTRAINT CK_Fotos_Tipo CHECK (tipo IN ('FACHADA', 'ACCESO', 'INTERIOR', 'OTRA')),
        CONSTRAINT CK_Fotos_Origen CHECK (origen IN ('CAMARA', 'GALERIA'))
    );
    CREATE CLUSTERED INDEX IX_Fotos_Punto ON dbo.Fotos (id_punto, subida_utc);
END;
GO
-- Una fila por cada guardado: quién, cuándo, qué había, qué quedó y desde dónde se guardó.
IF OBJECT_ID(N'dbo.Historial', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Historial (
        id_historial bigint IDENTITY(1, 1) NOT NULL CONSTRAINT PK_Historial PRIMARY KEY,
        fecha_utc datetime2(3) NOT NULL CONSTRAINT DF_Historial_Fecha DEFAULT sysutcdatetime(),
        id_cliente int NOT NULL CONSTRAINT FK_Historial_Cliente REFERENCES dbo.ClientesERP (id_cliente),
        id_punto int NULL,
        id_contacto int NULL CONSTRAINT FK_Historial_Contacto REFERENCES dbo.Contactos (id_contacto),
        id_foto uniqueidentifier NULL CONSTRAINT FK_Historial_Foto REFERENCES dbo.Fotos (id_foto),
        operacion varchar(12) NOT NULL,
        id_usuario int NOT NULL CONSTRAINT FK_Historial_Usuario REFERENCES dbo.Usuarios (id_usuario),
        id_sesion uniqueidentifier NULL,
        -- Cartera del cliente en ese momento: luego puede cambiar en el ERP
        cod_vendedor varchar(3) NULL,
        motivo nvarchar(300) NULL,
        datos_anteriores nvarchar(max) NULL,
        datos_nuevos nvarchar(max) NULL,
        latitud_anterior decimal(9, 6) NULL,
        longitud_anterior decimal(9, 6) NULL,
        latitud_google decimal(9, 6) NULL,
        longitud_google decimal(9, 6) NULL,
        latitud_nueva decimal(9, 6) NULL,
        longitud_nueva decimal(9, 6) NULL,
        -- Dónde estaba el equipo al presionar Guardar, según el navegador
        gps_estado varchar(13) NOT NULL,
        latitud_usuario decimal(9, 6) NULL,
        longitud_usuario decimal(9, 6) NULL,
        precision_m int NULL,
        gps_utc datetime2(3) NULL,
        -- Entre el equipo y el punto confirmado
        distancia_m int NULL,
        ip varchar(45) NULL,
        navegador nvarchar(300) NULL,
        CONSTRAINT FK_Historial_Punto FOREIGN KEY (id_punto, id_cliente) REFERENCES dbo.PuntosEntrega (id_punto, id_cliente),
        CONSTRAINT CK_Historial_Operacion CHECK (operacion IN
            ('CREAR', 'MODIFICAR', 'CONFIRMAR', 'OBSERVAR', 'VALIDAR', 'RETIRAR', 'RESTAURAR')),
        CONSTRAINT CK_Historial_Gps CHECK (
            (gps_estado = 'OBTENIDA' AND latitud_usuario IS NOT NULL AND longitud_usuario IS NOT NULL)
            OR (gps_estado IN ('DENEGADA', 'NO_DISPONIBLE') AND latitud_usuario IS NULL AND longitud_usuario IS NULL))
    );
    CREATE INDEX IX_Historial_Cliente ON dbo.Historial (id_cliente, fecha_utc DESC);
    CREATE INDEX IX_Historial_Usuario ON dbo.Historial (id_usuario, fecha_utc DESC);
    CREATE INDEX IX_Historial_Fecha ON dbo.Historial (fecha_utc DESC);
END;
GO

/* ---------- Historial y Auditoria no se alteran ---------- */

IF OBJECT_ID(N'dbo.TR_Historial_SoloAgregar', N'TR') IS NULL
    EXEC (N'CREATE TRIGGER dbo.TR_Historial_SoloAgregar ON dbo.Historial INSTEAD OF UPDATE, DELETE AS RETURN;');
GO
ALTER TRIGGER dbo.TR_Historial_SoloAgregar ON dbo.Historial INSTEAD OF UPDATE, DELETE AS
BEGIN
    SET NOCOUNT ON;
    THROW 51000, 'El historial no se puede modificar ni borrar.', 1;
END;
GO
IF OBJECT_ID(N'dbo.TR_Auditoria_SoloAgregar', N'TR') IS NULL
    EXEC (N'CREATE TRIGGER dbo.TR_Auditoria_SoloAgregar ON dbo.Auditoria INSTEAD OF UPDATE, DELETE AS RETURN;');
GO
ALTER TRIGGER dbo.TR_Auditoria_SoloAgregar ON dbo.Auditoria INSTEAD OF UPDATE, DELETE AS
BEGIN
    SET NOCOUNT ON;
    THROW 51000, 'La auditoría no se puede modificar ni borrar.', 1;
END;
GO

/* ---------- Qué le falta a cada cliente ---------- */

IF OBJECT_ID(N'dbo.vw_ClientesCartera', N'V') IS NULL
    EXEC (N'CREATE VIEW dbo.vw_ClientesCartera AS SELECT 1 AS x;');
GO
-- Una fila por cliente activo. La API filtra por las carteras de la persona y ordena por nombre.
ALTER VIEW dbo.vw_ClientesCartera AS
SELECT c.id_cliente, c.id_cliente_erp, c.codigo, c.nombre, c.ruc, c.cod_vendedor, v.nombre AS cartera,
       c.cod_supervisor, s.nombre AS supervisor,
       CASE c.tipo_codigo WHEN '210001' THEN 'DIRECTO' WHEN '210002' THEN 'TERCERO'
            WHEN '210003' THEN 'PRINCIPAL' WHEN '210004' THEN 'OTRO' ELSE 'SIN_CLASIFICAR' END AS tipo,
       t.id_cliente AS id_titular, t.nombre AS titular,
       p.puntos, f.fotos, k.contactos,
       CAST(CASE WHEN c.carga_inicial = 0 AND p.listos = 0 THEN 1 ELSE 0 END AS bit) AS es_nuevo,
       CAST(CASE WHEN p.puntos = 0 THEN 1 ELSE 0 END AS bit) AS sin_punto,
       CAST(CASE WHEN p.borradores > 0 THEN 1 ELSE 0 END AS bit) AS por_confirmar,
       CAST(CASE WHEN p.observados > 0 THEN 1 ELSE 0 END AS bit) AS observado,
       CAST(CASE WHEN f.puntos_sin_foto > 0 THEN 1 ELSE 0 END AS bit) AS sin_foto,
       CAST(CASE WHEN k.contactos = 0 THEN 1 ELSE 0 END AS bit) AS sin_contacto,
       -- Completo: todos sus puntos confirmados o validados, con foto, y al menos un contacto
       CAST(CASE WHEN p.puntos > 0 AND p.listos = p.puntos AND f.puntos_sin_foto = 0 AND k.contactos > 0
            THEN 1 ELSE 0 END AS bit) AS completo,
       h.ultimo_cambio_utc
FROM dbo.ClientesERP c
LEFT JOIN dbo.CarterasERP v ON v.cod_cartera = c.cod_vendedor
LEFT JOIN dbo.CarterasERP s ON s.cod_cartera = c.cod_supervisor
LEFT JOIN dbo.ClientesERP t ON t.id_cliente_erp = c.id_titular_erp
CROSS APPLY (
    SELECT COUNT(*) AS puntos,
           ISNULL(SUM(CASE WHEN estado IN ('CONFIRMADO', 'VALIDADO') THEN 1 ELSE 0 END), 0) AS listos,
           ISNULL(SUM(CASE WHEN estado = 'BORRADOR' THEN 1 ELSE 0 END), 0) AS borradores,
           ISNULL(SUM(CASE WHEN estado = 'OBSERVADO' THEN 1 ELSE 0 END), 0) AS observados
    FROM dbo.PuntosEntrega WHERE id_cliente = c.id_cliente AND activo = 1) p
CROSS APPLY (
    SELECT ISNULL(SUM(x.n), 0) AS fotos, ISNULL(SUM(CASE WHEN x.n = 0 THEN 1 ELSE 0 END), 0) AS puntos_sin_foto
    FROM dbo.PuntosEntrega q
    CROSS APPLY (SELECT COUNT(*) AS n FROM dbo.Fotos WHERE id_punto = q.id_punto AND activo = 1) x
    WHERE q.id_cliente = c.id_cliente AND q.activo = 1) f
CROSS APPLY (SELECT COUNT(*) AS contactos FROM dbo.Contactos WHERE id_cliente = c.id_cliente AND activo = 1) k
CROSS APPLY (SELECT MAX(fecha_utc) AS ultimo_cambio_utc FROM dbo.Historial WHERE id_cliente = c.id_cliente) h
WHERE c.activo = 1;
GO

-- Comprobación: 12 tablas
SELECT COUNT(*) AS tablas FROM sys.tables;
