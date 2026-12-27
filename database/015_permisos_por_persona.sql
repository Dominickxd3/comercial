-- 015: permisos por persona. Cada rol trae los suyos; aquí se guarda solo lo que un administrador cambió.
-- Se puede ejecutar más de una vez: si ya se ejecutó con la lista corta de permisos, la amplía. No cambia ninguna tabla existente.
USE DB_GP_Comercial;
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO
IF OBJECT_ID(N'dbo.PermisosUsuario', N'U') IS NULL
    CREATE TABLE dbo.PermisosUsuario (
        id_usuario int NOT NULL,
        permiso varchar(12) NOT NULL,
        permitido bit NULL, -- 1 = se le dio, 0 = se le quitó, NULL = lo de su rol
        modificado_por nvarchar(150) NOT NULL,
        modificado_utc datetime2(3) NOT NULL CONSTRAINT DF_PermisosUsuario_Fecha DEFAULT (sysutcdatetime()),
        CONSTRAINT PK_PermisosUsuario PRIMARY KEY (id_usuario, permiso),
        CONSTRAINT FK_PermisosUsuario_Usuario FOREIGN KEY (id_usuario) REFERENCES dbo.Usuarios (id_usuario)
    );
GO
IF OBJECT_ID(N'dbo.CK_PermisosUsuario_Permiso', N'C') IS NOT NULL ALTER TABLE dbo.PermisosUsuario DROP CONSTRAINT CK_PermisosUsuario_Permiso;
IF OBJECT_ID(N'dbo.CK_PermisosUsuario_Detalle', N'C') IS NULL
    ALTER TABLE dbo.PermisosUsuario ADD CONSTRAINT CK_PermisosUsuario_Detalle CHECK (permiso IN (
        'MAPA', 'REVISION', 'REPORTES', 'HISTORIAL', 'UBI_CREAR', 'UBI_CAMBIAR', 'UBI_QUITAR', 'FOTO_AGREGAR', 'FOTO_QUITAR',
        'CONT_CREAR', 'CONT_CAMBIAR', 'CONT_QUITAR', 'CLASIFICAR', 'APROBAR', 'CORREGIR', 'XLS_CLIENTES', 'XLS_REPORTES', 'AVISOS', 'EN_VIVO',
        'EDITAR', 'REVISAR', 'EXPORTAR')); -- Los tres últimos son los de la lista corta
GO
IF DATABASE_PRINCIPAL_ID(N'app_gp_comercial') IS NOT NULL
    GRANT SELECT, INSERT, UPDATE ON dbo.PermisosUsuario TO app_gp_comercial;
GO
-- Comprobación: debe decir LISTO
SELECT CASE WHEN OBJECT_ID(N'dbo.CK_PermisosUsuario_Detalle', N'C') IS NOT NULL THEN 'LISTO' ELSE 'REVISAR' END AS permisos_por_persona;
GO
