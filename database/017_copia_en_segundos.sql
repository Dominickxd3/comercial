/*
  017 - Los cambios de clientes del ERP llegan en segundos. Requiere 006 y 008.
  Da a la cuenta de la aplicación un solo permiso: adelantar la misma copia que la tarea hace cada 5 minutos.
  No cambia datos, no toca la tarea ni escribe en el ERP. Se puede ejecutar más de una vez.
  Para deshacerlo: REVOKE EXECUTE ON dbo.sp_SincronizarClientesERP FROM app_gp_comercial;
*/
USE DB_GP_Comercial;
GO
GRANT EXECUTE ON dbo.sp_SincronizarClientesERP TO app_gp_comercial;
GO
-- Comprobación
SELECT permission_name AS permiso, state_desc AS estado FROM sys.database_permissions
WHERE major_id = OBJECT_ID(N'dbo.sp_SincronizarClientesERP') AND grantee_principal_id = DATABASE_PRINCIPAL_ID(N'app_gp_comercial');
