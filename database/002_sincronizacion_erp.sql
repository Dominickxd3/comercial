/*
  002 - Copia de clientes y carteras del ERP a DB_GP_Comercial. Requiere 001.

  El ERP solo se lee. Lo que registran los vendedores está en otras tablas y no se toca.
    sp_SincronizarClientesERP @ServidorErp   lee el ERP por el servidor enlazado y aplica los cambios
    sp_AplicarClientesERP                    compara lo leído (#clientes, #carteras) con la copia

  008 cambia qué clientes se leen: si se repite este script, ejecutar después 008.
  Compatible con SQL Server 2014. Se puede ejecutar más de una vez.
*/
USE DB_GP_Comercial;
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
IF OBJECT_ID(N'dbo.sp_AplicarClientesERP', N'P') IS NULL
    EXEC (N'CREATE PROCEDURE dbo.sp_AplicarClientesERP AS RETURN;');
GO
ALTER PROCEDURE dbo.sp_AplicarClientesERP @id_sincronizacion bigint
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @leidos int = (SELECT COUNT(*) FROM #clientes),
            @vigentes int = (SELECT COUNT(*) FROM dbo.ClientesERP WHERE activo = 1),
            @inicial bit = CASE WHEN EXISTS (SELECT 1 FROM dbo.ClientesERP) THEN 0 ELSE 1 END,
            @ahora datetime2(3) = sysutcdatetime(),
            @nuevos int, @modificados int, @retirados int;

    -- Una lectura incompleta retiraría clientes de todas las carteras
    IF @leidos = 0 OR NOT EXISTS (SELECT 1 FROM #carteras) OR @leidos < @vigentes * 0.8
        THROW 51001, 'El ERP devolvió muchos menos clientes que la última vez; no se aplicó ningún cambio.', 1;

    BEGIN TRANSACTION;

    UPDATE d SET nombre = o.nombre, activo = o.activo, sincronizado_utc = @ahora
    FROM dbo.CarterasERP d INNER JOIN #carteras o ON o.cod_cartera = d.cod_cartera
    WHERE d.nombre <> o.nombre OR d.activo <> o.activo;
    INSERT INTO dbo.CarterasERP (cod_cartera, nombre, activo)
    SELECT o.cod_cartera, o.nombre, o.activo FROM #carteras o
    WHERE NOT EXISTS (SELECT 1 FROM dbo.CarterasERP d WHERE d.cod_cartera = o.cod_cartera);

    -- Qué cambió, antes de pisar los valores anteriores
    INSERT INTO dbo.ClienteCambiosERP (id_cliente, id_sincronizacion, tipo, valor_anterior, valor_nuevo, fecha_utc)
    SELECT d.id_cliente, @id_sincronizacion, x.tipo, x.anterior, x.nuevo, @ahora
    FROM dbo.ClientesERP d
    INNER JOIN #clientes o ON o.id_cliente_erp = d.id_cliente_erp
    CROSS APPLY (VALUES
        ('NOMBRE', d.nombre, o.nombre),
        ('CARTERA', CAST(d.cod_vendedor AS nvarchar(500)), CAST(o.cod_vendedor AS nvarchar(500))),
        ('SUPERVISOR', d.cod_supervisor, o.cod_supervisor),
        ('CLASIFICACION', d.tipo_codigo, o.tipo_codigo),
        ('DIRECCION', CONCAT(d.direccion_guia, N' | ', d.direccion_fiscal), CONCAT(o.direccion_guia, N' | ', o.direccion_fiscal)),
        ('CONTACTO',
            CONCAT(d.contacto1, N' | ', d.contacto2, N' | ', d.telefono1, N' | ', d.telefono2, N' | ', d.correo1, N' | ', d.correo2),
            CONCAT(o.contacto1, N' | ', o.contacto2, N' | ', o.telefono1, N' | ', o.telefono2, N' | ', o.correo1, N' | ', o.correo2)),
        ('REACTIVADO', CASE WHEN d.activo = 0 THEN N'0' ELSE N'1' END, N'1')
    ) x (tipo, anterior, nuevo)
    WHERE ISNULL(x.anterior, N'') <> ISNULL(x.nuevo, N'');

    UPDATE d SET codigo = o.codigo, nombre = o.nombre, abreviatura = o.abreviatura, ruc = o.ruc, tipo_codigo = o.tipo_codigo,
        id_titular_erp = o.id_titular_erp, cod_vendedor = o.cod_vendedor, cod_supervisor = o.cod_supervisor,
        direccion_fiscal = o.direccion_fiscal, direccion_guia = o.direccion_guia,
        telefono1 = o.telefono1, telefono2 = o.telefono2, correo1 = o.correo1, correo2 = o.correo2,
        contacto1 = o.contacto1, contacto2 = o.contacto2, latitud_erp = o.latitud_erp, longitud_erp = o.longitud_erp,
        creado_erp = o.creado_erp, modificado_erp = o.modificado_erp, activo = 1, actualizado_utc = @ahora
    FROM dbo.ClientesERP d
    INNER JOIN #clientes o ON o.id_cliente_erp = d.id_cliente_erp
    -- EXCEPT compara también los NULL
    WHERE d.activo = 0 OR EXISTS (
        SELECT o.codigo, o.nombre, o.abreviatura, o.ruc, o.tipo_codigo, o.id_titular_erp, o.cod_vendedor, o.cod_supervisor,
            o.direccion_fiscal, o.direccion_guia, o.telefono1, o.telefono2, o.correo1, o.correo2, o.contacto1, o.contacto2,
            o.latitud_erp, o.longitud_erp, o.creado_erp, o.modificado_erp
        EXCEPT
        SELECT d.codigo, d.nombre, d.abreviatura, d.ruc, d.tipo_codigo, d.id_titular_erp, d.cod_vendedor, d.cod_supervisor,
            d.direccion_fiscal, d.direccion_guia, d.telefono1, d.telefono2, d.correo1, d.correo2, d.contacto1, d.contacto2,
            d.latitud_erp, d.longitud_erp, d.creado_erp, d.modificado_erp);
    SET @modificados = @@ROWCOUNT;

    DECLARE @salen TABLE (id_cliente int NOT NULL PRIMARY KEY);
    UPDATE d SET activo = 0, actualizado_utc = @ahora
    OUTPUT inserted.id_cliente INTO @salen
    FROM dbo.ClientesERP d
    WHERE d.activo = 1 AND NOT EXISTS (SELECT 1 FROM #clientes o WHERE o.id_cliente_erp = d.id_cliente_erp);
    SET @retirados = @@ROWCOUNT;
    INSERT INTO dbo.ClienteCambiosERP (id_cliente, id_sincronizacion, tipo, fecha_utc)
    SELECT id_cliente, @id_sincronizacion, 'RETIRADO', @ahora FROM @salen;

    -- El correlativo sigue al último, por orden alfabético y sin saltos
    DECLARE @entran TABLE (id_cliente int NOT NULL PRIMARY KEY, cartera varchar(3) NULL);
    DECLARE @ultimo int = (SELECT ISNULL(MAX(id_cliente), 0) FROM dbo.ClientesERP);
    INSERT INTO dbo.ClientesERP (id_cliente, id_cliente_erp, codigo, nombre, abreviatura, ruc, tipo_codigo, id_titular_erp,
        cod_vendedor, cod_supervisor, direccion_fiscal, direccion_guia, telefono1, telefono2, correo1, correo2,
        contacto1, contacto2, latitud_erp, longitud_erp, creado_erp, modificado_erp, activo, carga_inicial)
    OUTPUT inserted.id_cliente, inserted.cod_vendedor INTO @entran
    SELECT @ultimo + ROW_NUMBER() OVER (ORDER BY o.nombre, o.id_cliente_erp), o.id_cliente_erp, o.codigo, o.nombre,
        o.abreviatura, o.ruc, o.tipo_codigo, o.id_titular_erp, o.cod_vendedor, o.cod_supervisor, o.direccion_fiscal,
        o.direccion_guia, o.telefono1, o.telefono2, o.correo1, o.correo2, o.contacto1, o.contacto2,
        o.latitud_erp, o.longitud_erp, o.creado_erp, o.modificado_erp, 1, @inicial
    FROM #clientes o
    WHERE NOT EXISTS (SELECT 1 FROM dbo.ClientesERP d WHERE d.id_cliente_erp = o.id_cliente_erp);
    SET @nuevos = @@ROWCOUNT;
    IF @inicial = 0
        INSERT INTO dbo.ClienteCambiosERP (id_cliente, id_sincronizacion, tipo, valor_nuevo, fecha_utc)
        SELECT id_cliente, @id_sincronizacion, 'NUEVO', cartera, @ahora FROM @entran;

    UPDATE dbo.Sincronizaciones SET estado = 'CORRECTA', fin_utc = sysutcdatetime(), leidos = @leidos,
        nuevos = @nuevos, modificados = @modificados, retirados = @retirados
    WHERE id_sincronizacion = @id_sincronizacion;

    COMMIT;
END;
GO
IF OBJECT_ID(N'dbo.sp_SincronizarClientesERP', N'P') IS NULL
    EXEC (N'CREATE PROCEDURE dbo.sp_SincronizarClientesERP AS RETURN;');
GO
ALTER PROCEDURE dbo.sp_SincronizarClientesERP @ServidorErp sysname
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF NOT EXISTS (SELECT 1 FROM sys.servers WHERE name = @ServidorErp AND is_linked = 1)
        THROW 51002, 'El servidor enlazado del ERP no existe.', 1;

    -- Dos copias a la vez darían correlativos repetidos
    DECLARE @turno int, @id bigint;
    EXEC @turno = sys.sp_getapplock @Resource = N'SincronizarClientesERP', @LockMode = 'Exclusive',
        @LockOwner = 'Session', @LockTimeout = 0;
    IF @turno < 0 RETURN;

    BEGIN TRY
        INSERT INTO dbo.Sincronizaciones DEFAULT VALUES;
        SET @id = SCOPE_IDENTITY();

        CREATE TABLE #carteras (
            cod_cartera varchar(3) COLLATE DATABASE_DEFAULT NOT NULL PRIMARY KEY,
            nombre nvarchar(100) COLLATE DATABASE_DEFAULT NOT NULL,
            activo bit NOT NULL);
        CREATE TABLE #clientes (
            id_cliente_erp int NOT NULL PRIMARY KEY,
            codigo varchar(15) COLLATE DATABASE_DEFAULT NULL,
            nombre nvarchar(100) COLLATE DATABASE_DEFAULT NOT NULL,
            abreviatura nvarchar(50) COLLATE DATABASE_DEFAULT NULL,
            ruc varchar(15) COLLATE DATABASE_DEFAULT NULL,
            tipo_codigo varchar(6) COLLATE DATABASE_DEFAULT NULL,
            id_titular_erp int NULL,
            cod_vendedor varchar(3) COLLATE DATABASE_DEFAULT NULL,
            cod_supervisor varchar(3) COLLATE DATABASE_DEFAULT NULL,
            direccion_fiscal nvarchar(120) COLLATE DATABASE_DEFAULT NULL,
            direccion_guia nvarchar(120) COLLATE DATABASE_DEFAULT NULL,
            telefono1 varchar(12) COLLATE DATABASE_DEFAULT NULL,
            telefono2 varchar(12) COLLATE DATABASE_DEFAULT NULL,
            correo1 varchar(100) COLLATE DATABASE_DEFAULT NULL,
            correo2 varchar(100) COLLATE DATABASE_DEFAULT NULL,
            contacto1 nvarchar(50) COLLATE DATABASE_DEFAULT NULL,
            contacto2 nvarchar(50) COLLATE DATABASE_DEFAULT NULL,
            coordenadas nvarchar(50) COLLATE DATABASE_DEFAULT NULL,
            latitud_erp decimal(9, 6) NULL,
            longitud_erp decimal(9, 6) NULL,
            creado_erp datetime NULL,
            modificado_erp datetime NULL);

        DECLARE @erp nvarchar(300) = QUOTENAME(@ServidorErp), @sql nvarchar(max);
        SET @sql = N'INSERT INTO #carteras (cod_cartera, nombre, activo)
            SELECT cod, ISNULL(nombre, cod), activo FROM OPENQUERY(' + @erp + N', ''
            SELECT RTRIM(tab_codigo) AS cod, NULLIF(LTRIM(RTRIM(tab_descri)), '''''''') AS nombre,
                CASE WHEN st_anulado = ''''1'''' THEN 0 ELSE 1 END AS activo
            FROM dbGP_2024_GP.dbo.MA001160 WHERE tab_grupo = ''''025'''' AND RTRIM(tab_codigo) <> '''''''''');';
        EXEC sys.sp_executesql @sql;

        SET @sql = N'INSERT INTO #clientes (id_cliente_erp, codigo, nombre, abreviatura, ruc, tipo_codigo, id_titular_erp,
                cod_vendedor, cod_supervisor, direccion_fiscal, direccion_guia, telefono1, telefono2, correo1, correo2,
                contacto1, contacto2, coordenadas, creado_erp, modificado_erp)
            SELECT id, codigo, COALESCE(nombre, abreviatura, N''(SIN NOMBRE)''), abreviatura, ruc, tipo, titular,
                vendedor, supervisor, dirfac, dirgui, telef1, telef2, email1, email2,
                contac1, contac2, coordenadas, crea_fec, modi_fec
            FROM OPENQUERY(' + @erp + N', ''
            SELECT Id_Analit AS id, NULLIF(LTRIM(RTRIM(Ana_Codigo)), '''''''') AS codigo,
                NULLIF(LTRIM(RTRIM(Ana_Descri)), '''''''') AS nombre, NULLIF(LTRIM(RTRIM(Ana_Abrevi)), '''''''') AS abreviatura,
                NULLIF(LTRIM(RTRIM(ana_Ruc)), '''''''') AS ruc, NULLIF(RTRIM(CodTipoCliente), '''''''') AS tipo,
                NULLIF(IdAnalitVendedorCliente, 0) AS titular,
                NULLIF(RTRIM(cod_vende), '''''''') AS vendedor, NULLIF(RTRIM(cod_vende2), '''''''') AS supervisor,
                NULLIF(LTRIM(RTRIM(Ana_DirFac)), '''''''') AS dirfac, NULLIF(LTRIM(RTRIM(Ana_DirGui)), '''''''') AS dirgui,
                NULLIF(LTRIM(RTRIM(Ana_Telef1)), '''''''') AS telef1, NULLIF(LTRIM(RTRIM(Ana_Telef2)), '''''''') AS telef2,
                NULLIF(LTRIM(RTRIM(Ana_email)), '''''''') AS email1, NULLIF(LTRIM(RTRIM(ana_email2)), '''''''') AS email2,
                NULLIF(LTRIM(RTRIM(ana_contac1)), '''''''') AS contac1, NULLIF(LTRIM(RTRIM(ana_contac2)), '''''''') AS contac2,
                NULLIF(REPLACE(COORDENADAS, '''' '''', ''''''''), '''''''') AS coordenadas, crea_fec, modi_fec
            FROM dbGP_2024_GP.dbo.MA001090 WHERE Ana_EsClien = ''''1'''' AND st_anulado = ''''0'''' AND Id_Analit > 0'');';
        EXEC sys.sp_executesql @sql;

        -- «-11.95,-76.98»: lo que no se entienda o caiga fuera del Perú queda vacío
        UPDATE c SET latitud_erp = n.lat, longitud_erp = n.lon
        FROM #clientes c
        CROSS APPLY (SELECT CHARINDEX(N',', c.coordenadas) AS coma) p
        CROSS APPLY (SELECT
            TRY_CONVERT(decimal(9, 6), CASE WHEN p.coma > 1 THEN LEFT(c.coordenadas, p.coma - 1) END) AS lat,
            TRY_CONVERT(decimal(9, 6), CASE WHEN p.coma > 1 THEN NULLIF(SUBSTRING(c.coordenadas, p.coma + 1, 50), N'') END) AS lon) n
        WHERE n.lat BETWEEN -19 AND 1 AND n.lon BETWEEN -82 AND -68;

        EXEC dbo.sp_AplicarClientesERP @id_sincronizacion = @id;
        EXEC sys.sp_releaseapplock @Resource = N'SincronizarClientesERP', @LockOwner = 'Session';
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        UPDATE dbo.Sincronizaciones SET estado = 'ERROR', fin_utc = sysutcdatetime(), error = LEFT(ERROR_MESSAGE(), 2000)
        WHERE id_sincronizacion = @id;
        EXEC sys.sp_releaseapplock @Resource = N'SincronizarClientesERP', @LockOwner = 'Session';
        THROW;
    END CATCH;
END;
GO
