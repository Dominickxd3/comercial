/*
  008 - Solo clientes con movimiento. Requiere 002, 003 y 007. Si se repite 002, ejecutar después este script.

  Un cliente se muestra si en el ERP (MA001090) es cliente, no está anulado y además:
    - tiene un pedido (FA001020) o una factura (FA001010) sin anular en los últimos 24 meses, o
    - se creó en los últimos 90 días, para que el vendedor vea al cliente nuevo antes de su primera compra.
  Se miran también las facturas porque hay ventas, como las de tienda, que no pasan por un pedido.
  Al que deja de cumplirlo se le oculta, no se borra: si vuelve a comprar, regresa solo con sus puntos y contactos.
  Una cartera sin clientes vigentes deja de aparecer.

  El ERP solo se lee. Compatible con SQL Server 2014. Se puede ejecutar más de una vez.
*/
SET NOCOUNT ON;
USE DB_GP_Comercial;
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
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
            FROM dbGP_2024_GP.dbo.MA001090 WHERE Ana_EsClien = ''''1'''' AND st_anulado = ''''0'''' AND Id_Analit > 0
                AND (crea_fec >= DATEADD(day, -90, GETDATE()) OR Id_Analit IN (
                    SELECT id_analit FROM dbGP_2024_GP.dbo.FA001020
                    WHERE st_anulado = ''''0'''' AND pvt_fecreg >= CONVERT(char(8), DATEADD(month, -24, GETDATE()), 112) AND id_analit IS NOT NULL
                    UNION SELECT id_analit FROM dbGP_2024_GP.dbo.FA001010
                    WHERE st_anulado = ''''0'''' AND fac_fecreg >= CONVERT(char(8), DATEADD(month, -24, GETDATE()), 112) AND id_analit IS NOT NULL))'');';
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

/* ---------- Aplicarlo ahora, sin esperar a la tarea ---------- */

DECLARE @orden nvarchar(max), @antes int = (SELECT COUNT(*) FROM dbo.ClientesERP WHERE activo = 1),
    @carteras int = (SELECT COUNT(DISTINCT cod_vendedor) FROM dbo.ClientesERP WHERE activo = 1);
SELECT @orden = s.command FROM msdb.dbo.sysjobs j INNER JOIN msdb.dbo.sysjobsteps s ON s.job_id = j.job_id
WHERE j.name = N'Comercial - Clientes ERP cada 5 min' AND s.step_id = 1;
IF @orden IS NULL OR @orden NOT LIKE N'EXEC dbo.sp[_]SincronizarClientesERP @ServidorErp = %'
    THROW 51007, 'No se encontró la tarea de clientes del ERP: ejecuta antes 003.', 1;
EXEC sys.sp_executesql @orden;

-- Comprobación
SELECT @antes AS clientes_antes, COUNT(*) AS clientes_ahora, @carteras AS carteras_antes, COUNT(DISTINCT cod_vendedor) AS carteras_ahora
FROM dbo.ClientesERP WHERE activo = 1;
GO
