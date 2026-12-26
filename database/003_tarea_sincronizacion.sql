/*
  003 - Primera copia de clientes del ERP y tarea del Agente SQL que la repite cada 5 minutos.
  Requiere 001 y 002. Escribir antes el nombre del servidor enlazado del ERP (no subirlo a GitHub).
  Se puede ejecutar más de una vez: si la tarea ya existe, no la cambia.
*/
USE DB_GP_Comercial;
GO
SET XACT_ABORT ON;
DECLARE @ServidorErp sysname = N'';
DECLARE @tarea sysname = N'Comercial - Clientes ERP cada 5 min';

IF @ServidorErp = N'' THROW 51003, 'Falta escribir el servidor enlazado del ERP en @ServidorErp.', 1;
EXEC dbo.sp_SincronizarClientesERP @ServidorErp = @ServidorErp;

IF NOT EXISTS (SELECT 1 FROM msdb.dbo.sysjobs WHERE name = @tarea)
BEGIN
    DECLARE @orden nvarchar(max) = N'EXEC dbo.sp_SincronizarClientesERP @ServidorErp = N'''
        + REPLACE(@ServidorErp, N'''', N'''''') + N''';';
    BEGIN TRANSACTION;
    EXEC msdb.dbo.sp_add_job @job_name = @tarea, @description = N'Copia clientes y carteras del ERP (solo lectura) a DB_GP_Comercial.';
    EXEC msdb.dbo.sp_add_jobstep @job_name = @tarea, @step_name = N'Sincronizar', @subsystem = N'TSQL',
        @database_name = N'DB_GP_Comercial', @command = @orden;
    EXEC msdb.dbo.sp_add_jobschedule @job_name = @tarea, @name = N'Cada 5 minutos', @freq_type = 4, @freq_interval = 1,
        @freq_subday_type = 4, @freq_subday_interval = 5;
    EXEC msdb.dbo.sp_add_jobserver @job_name = @tarea;
    COMMIT;
END;

-- Comprobación
SELECT TOP (1) estado, leidos, nuevos, modificados, retirados, error FROM dbo.Sincronizaciones ORDER BY id_sincronizacion DESC;
SELECT COUNT(*) AS clientes, COUNT(cod_vendedor) AS con_cartera, COUNT(latitud_erp) AS con_coordenadas
FROM dbo.ClientesERP WHERE activo = 1;
