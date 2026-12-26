/*
  007 - Todas las carteras de cada usuario, tal como están marcadas en el ERP. Requiere 004.
  Si alguna vez se repite 004, hay que ejecutar después este script.

  En el ERP se marcan en Administración de Usuarios, opción «Pedidos - GP», lista de vendedores, y se guardan en
  MA001023 (menu_id PB055008, empresa 003, alm_codigo = 025 + código de cartera). Es lo mismo que usa el ERP para
  decidir qué pedidos ve cada usuario. Antes se leía MA001020.CodSupervisor, que solo admite una.

  Nadie las elige en el portal: si las marcan o desmarcan en el ERP, aquí cambian solas en la siguiente copia (5 min).
  El ERP solo se lee. Compatible con SQL Server 2014. Se puede ejecutar más de una vez.
*/
SET NOCOUNT ON;
USE DB_GP_Comercial;
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
IF OBJECT_ID(N'dbo.UsuariosERPCarteras', N'U') IS NULL
    CREATE TABLE dbo.UsuariosERPCarteras (
        cuenta varchar(50) NOT NULL CONSTRAINT FK_UsuariosERPCarteras_Usuario REFERENCES dbo.UsuariosERP (cuenta),
        -- Sin referencia a CarterasERP: una cartera nueva puede llegar aquí unos minutos antes
        cod_cartera varchar(3) NOT NULL,
        CONSTRAINT PK_UsuariosERPCarteras PRIMARY KEY (cuenta, cod_cartera)
    );
GO

IF OBJECT_ID(N'dbo.sp_AplicarCarterasERP', N'P') IS NULL
    EXEC (N'CREATE PROCEDURE dbo.sp_AplicarCarterasERP AS RETURN;');
GO
-- Deja a cada vendedor o supervisor exactamente con las carteras del ERP. @id_usuario NULL = a todos.
-- Las cuentas de Google no existen en el ERP: conservan las que les dio un administrador.
ALTER PROCEDURE dbo.sp_AplicarCarterasERP @id_usuario int = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @cambios TABLE (id_usuario int NOT NULL, cod_cartera varchar(3) NOT NULL, accion varchar(20) NOT NULL);

    BEGIN TRANSACTION;
    SELECT u.id_usuario, k.cod_cartera INTO #debe
    FROM dbo.Usuarios u WITH (UPDLOCK, HOLDLOCK)
    INNER JOIN dbo.UsuariosERPCarteras e ON e.cuenta = u.cuenta
    INNER JOIN dbo.CarterasERP k ON k.cod_cartera = e.cod_cartera
    WHERE u.rol IN ('VENDEDOR', 'SUPERVISOR') AND (@id_usuario IS NULL OR u.id_usuario = @id_usuario);

    UPDATE a SET hasta_utc = sysutcdatetime(), retirado_por = N'ERP'
    OUTPUT inserted.id_usuario, inserted.cod_cartera, 'CARTERA_RETIRADA' INTO @cambios
    FROM dbo.UsuarioCarteras a INNER JOIN dbo.Usuarios u ON u.id_usuario = a.id_usuario
    WHERE a.hasta_utc IS NULL AND (@id_usuario IS NULL OR a.id_usuario = @id_usuario)
        AND (a.origen = 'ERP' OR EXISTS (SELECT 1 FROM dbo.UsuariosERP e WHERE e.cuenta = u.cuenta))
        AND NOT EXISTS (SELECT 1 FROM #debe d WHERE d.id_usuario = a.id_usuario AND d.cod_cartera = a.cod_cartera);

    UPDATE a SET origen = 'ERP'
    FROM dbo.UsuarioCarteras a INNER JOIN #debe d ON d.id_usuario = a.id_usuario AND d.cod_cartera = a.cod_cartera
    WHERE a.hasta_utc IS NULL AND a.origen = 'MANUAL';

    INSERT INTO dbo.UsuarioCarteras (id_usuario, cod_cartera, asignado_por, origen)
    OUTPUT inserted.id_usuario, inserted.cod_cartera, 'CARTERA_ASIGNADA' INTO @cambios
    SELECT d.id_usuario, d.cod_cartera, N'ERP', 'ERP' FROM #debe d
    WHERE NOT EXISTS (SELECT 1 FROM dbo.UsuarioCarteras a
        WHERE a.id_usuario = d.id_usuario AND a.cod_cartera = d.cod_cartera AND a.hasta_utc IS NULL);

    -- Un renglón por persona y acción; el detalle completo, con fechas, queda en UsuarioCarteras
    INSERT INTO dbo.Auditoria (accion, cuenta, id_usuario, detalle, realizado_por)
    SELECT c.accion, u.cuenta, u.id_usuario, CASE WHEN c.n > 20 THEN CAST(c.n AS nvarchar(10)) + N' carteras'
        ELSE STUFF((SELECT N', ' + x.cod_cartera FROM @cambios x WHERE x.id_usuario = c.id_usuario AND x.accion = c.accion
            ORDER BY x.cod_cartera FOR XML PATH('')), 1, 2, N'') END, N'ERP'
    FROM (SELECT id_usuario, accion, COUNT(*) AS n FROM @cambios GROUP BY id_usuario, accion) c
    INNER JOIN dbo.Usuarios u ON u.id_usuario = c.id_usuario;
    COMMIT;
END;
GO

IF OBJECT_ID(N'dbo.sp_SincronizarCarterasERP', N'P') IS NULL
    EXEC (N'CREATE PROCEDURE dbo.sp_SincronizarCarterasERP AS RETURN;');
GO
ALTER PROCEDURE dbo.sp_SincronizarCarterasERP @ServidorErp sysname
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF NOT EXISTS (SELECT 1 FROM sys.servers WHERE name = @ServidorErp AND is_linked = 1)
        THROW 51002, 'El servidor enlazado del ERP no existe.', 1;

    DECLARE @turno int;
    EXEC @turno = sys.sp_getapplock @Resource = N'SincronizarUsuariosERP', @LockMode = 'Exclusive',
        @LockOwner = 'Session', @LockTimeout = 0;
    IF @turno < 0 RETURN;

    BEGIN TRY
        CREATE TABLE #marcadas (
            cuenta varchar(50) COLLATE DATABASE_DEFAULT NOT NULL,
            cod_cartera varchar(3) COLLATE DATABASE_DEFAULT NOT NULL,
            PRIMARY KEY (cuenta, cod_cartera));
        DECLARE @q nvarchar(max) = N'
            SELECT DISTINCT LOWER(LTRIM(RTRIM(u.User_Logon))) AS cuenta, SUBSTRING(p.alm_codigo, 4, 3) AS cartera
            FROM dbGP_2024_GP.dbo.MA001023 p INNER JOIN dbGP_2024_GP.dbo.MA001020 u ON u.User_id = p.user_id
            WHERE p.menu_id = ''PB055008'' AND p.emp_codigo = ''003'' AND p.alm_codigo LIKE ''025%''
                AND RTRIM(ISNULL(u.User_Logon, '''')) <> '''' AND RTRIM(SUBSTRING(p.alm_codigo, 4, 3)) <> ''''';
        DECLARE @sql nvarchar(max) = N'INSERT INTO #marcadas (cuenta, cod_cartera)
            SELECT cuenta, RTRIM(cartera) FROM OPENQUERY(' + QUOTENAME(@ServidorErp) + N', '''
            + REPLACE(@q, N'''', N'''''') + N''');';
        EXEC sys.sp_executesql @sql;

        -- Una lectura incompleta dejaría a la gente sin clientes
        IF NOT EXISTS (SELECT 1 FROM #marcadas)
            OR (SELECT COUNT(*) FROM #marcadas) < (SELECT COUNT(*) FROM dbo.UsuariosERPCarteras) * 0.8
            THROW 51008, 'El ERP devolvió muchas menos carteras asignadas que la última vez; no se aplicó ningún cambio.', 1;

        BEGIN TRANSACTION;
        DELETE d FROM dbo.UsuariosERPCarteras d
        WHERE NOT EXISTS (SELECT 1 FROM #marcadas o WHERE o.cuenta = d.cuenta AND o.cod_cartera = d.cod_cartera);
        INSERT INTO dbo.UsuariosERPCarteras (cuenta, cod_cartera)
        SELECT o.cuenta, o.cod_cartera FROM #marcadas o INNER JOIN dbo.UsuariosERP e ON e.cuenta = o.cuenta
        WHERE NOT EXISTS (SELECT 1 FROM dbo.UsuariosERPCarteras d WHERE d.cuenta = o.cuenta AND d.cod_cartera = o.cod_cartera);
        EXEC dbo.sp_AplicarCarterasERP;
        COMMIT;
        EXEC sys.sp_releaseapplock @Resource = N'SincronizarUsuariosERP', @LockOwner = 'Session';
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        EXEC sys.sp_releaseapplock @Resource = N'SincronizarUsuariosERP', @LockOwner = 'Session';
        THROW;
    END CATCH;
END;
GO

/* ---------- Primera copia, y a la misma tarea de cada 5 minutos ---------- */

DECLARE @tarea sysname = N'Comercial - Usuarios ERP cada 5 min', @usuarios nvarchar(max), @carteras nvarchar(max);
SELECT @usuarios = s.command FROM msdb.dbo.sysjobs j INNER JOIN msdb.dbo.sysjobsteps s ON s.job_id = j.job_id
WHERE j.name = @tarea AND s.step_id = 1;
IF @usuarios IS NULL OR @usuarios NOT LIKE N'EXEC dbo.sp[_]SincronizarUsuariosERP @ServidorErp = %'
    THROW 51009, 'No se encontró la tarea de usuarios del ERP: ejecuta antes 004.', 1;
IF CHARINDEX(N'sp_SincronizarCarterasERP', @usuarios) = 0
BEGIN
    SET @carteras = REPLACE(@usuarios, N'sp_SincronizarUsuariosERP', N'sp_SincronizarCarterasERP');
    EXEC sys.sp_executesql @carteras;
    SET @usuarios = RTRIM(@usuarios) + NCHAR(13) + NCHAR(10) + @carteras;
    EXEC msdb.dbo.sp_update_jobstep @job_name = @tarea, @step_id = 1, @command = @usuarios;
END
ELSE EXEC sys.sp_executesql @usuarios;

-- Comprobación
SELECT COUNT(DISTINCT c.cuenta) AS usuarios_activos_con_carteras, COUNT(*) AS carteras_marcadas,
    COUNT(DISTINCT c.cod_cartera) AS carteras_distintas
FROM dbo.UsuariosERPCarteras c INNER JOIN dbo.UsuariosERP e ON e.cuenta = c.cuenta WHERE e.activo = 1;
SELECT TOP (30) e.nombre, COUNT(DISTINCT c.cod_cartera) AS carteras, COUNT(k.id_cliente) AS clientes
FROM dbo.UsuariosERPCarteras c INNER JOIN dbo.UsuariosERP e ON e.cuenta = c.cuenta
LEFT JOIN dbo.ClientesERP k ON k.cod_vendedor = c.cod_cartera AND k.activo = 1
WHERE e.activo = 1 GROUP BY e.cuenta, e.nombre ORDER BY COUNT(DISTINCT c.cod_cartera), e.nombre;
GO
