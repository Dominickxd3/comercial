/* 016 - Velocidad: índices para las consultas que más se usan.
   Base: DB_GP_Comercial (SQL Server 2014 o posterior). Se puede ejecutar más de una vez. No cambia ni borra ningún dato. */
USE DB_GP_Comercial;
GO
SET QUOTED_IDENTIFIER ON; SET ANSI_NULLS ON; SET NOCOUNT ON;
GO
-- Bandeja de revisión y tiempo de espera: la última confirmación u observación de cada ubicación
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Historial_Punto' AND object_id = OBJECT_ID(N'dbo.Historial'))
    CREATE INDEX IX_Historial_Punto ON dbo.Historial (id_punto, operacion, id_historial DESC) INCLUDE (fecha_utc);
GO
-- Avance del equipo: cuándo quedó completo cada cliente
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Historial_Operacion' AND object_id = OBJECT_ID(N'dbo.Historial'))
    CREATE INDEX IX_Historial_Operacion ON dbo.Historial (id_cliente, operacion) INCLUDE (fecha_utc, id_contacto);
GO
-- Clientes repetidos: el mismo documento en otro cliente
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ClientesERP_Documento' AND object_id = OBJECT_ID(N'dbo.ClientesERP'))
    CREATE INDEX IX_ClientesERP_Documento ON dbo.ClientesERP (ruc, activo) INCLUDE (cod_vendedor);
GO
-- Vista de clientes: ubicaciones, fotos y contactos sin ir a buscar cada fila
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_PuntosEntrega_Resumen' AND object_id = OBJECT_ID(N'dbo.PuntosEntrega'))
    CREATE INDEX IX_PuntosEntrega_Resumen ON dbo.PuntosEntrega (id_cliente, activo, estado) INCLUDE (latitud);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Fotos_Vigentes' AND object_id = OBJECT_ID(N'dbo.Fotos'))
    CREATE INDEX IX_Fotos_Vigentes ON dbo.Fotos (id_punto, activo);
GO
-- Ingreso y lista de usuarios: la última sesión de cada persona
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Sesiones_Usuario' AND object_id = OBJECT_ID(N'dbo.Sesiones'))
    CREATE INDEX IX_Sesiones_Usuario ON dbo.Sesiones (id_usuario, inicio_utc DESC);
GO
-- Quién lleva cada cartera
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_UsuarioCarteras_Cartera' AND object_id = OBJECT_ID(N'dbo.UsuarioCarteras'))
    CREATE INDEX IX_UsuarioCarteras_Cartera ON dbo.UsuarioCarteras (cod_cartera, id_usuario) INCLUDE (hasta_utc);
GO
SELECT OBJECT_NAME(object_id) AS tabla, name AS indice FROM sys.indexes
WHERE name IN (N'IX_Historial_Punto', N'IX_Historial_Operacion', N'IX_ClientesERP_Documento', N'IX_PuntosEntrega_Resumen', N'IX_Fotos_Vigentes', N'IX_Sesiones_Usuario', N'IX_UsuarioCarteras_Cartera')
ORDER BY tabla, indice;
GO
