# Bitácora de decisiones

## 2026-09-29 — Estructura inicial del monorepo

- **Decisión:** mantener pnpm y organizar web, API y móvil en `apps/`, con tipos comunes en `packages/shared/`.
- **Alternativas evaluadas:** repositorios separados por plataforma; npm como gestor de paquetes.
- **Motivo:** un único historial facilita la entrega académica y pnpm comparte dependencias sin cambiar el stack ya iniciado.
- **Resultado o incidencia:** el prototipo inicial estaba dentro de una carpeta anidada. Se reubicaron `apps/`, `db/` y `docs/` a la raíz GitHub, preservando sus archivos.
- **Pendiente:** crear PostgreSQL en Azure y agregar los enlaces reales de documentos y demostración.
