# Skills usadas

Una skill es una guía escrita que el asistente de código (Claude Code) lee antes de trabajar en un tema. Así respeta siempre las mismas reglas.

## Propias del proyecto

Están en `.claude/skills/` y llegan al clonar el repositorio.

| Skill | Cuándo se usa |
| --- | --- |
| [diseno-pantallas](../.claude/skills/diseno-pantallas/SKILL.md) | Antes de crear o rediseñar una pantalla. Adaptada de la de RutasGP |
| [gp-comercial-architect](../.claude/skills/gp-comercial-architect/SKILL.md) | Al agregar un módulo o cambiar reglas del negocio |
| [nestjs-security](../.claude/skills/nestjs-security/SKILL.md) | Al tocar rutas, permisos, ingreso o subida de archivos |
| [sql-server-specialist](../.claude/skills/sql-server-specialist/SKILL.md) | Al escribir scripts o consultas para SQL Server 2014 |

## Generales

No están en el repositorio: se instalan en cada PC o vienen con Claude Code.

| Skill | Para qué se usó |
| --- | --- |
| frontend-design | Diseño de la pantalla de ingreso, el Inicio y los avisos |
| dataviz | Gráficos del Inicio: composición de la cartera, barras de avance e indicadores |
| graphify | Mapa del código, para encontrar qué toca cada cambio |

El mapa de graphify se genera en cada PC y no se sube a GitHub:

```powershell
graphify update .
```

`.claude/settings.json` le recuerda al asistente consultar ese mapa. Necesita tener `graphify` instalado.
