# Floorplan App

Editor para diseñar y dimensionar habitaciones con planos 2D y una vista 3D navegable.

## Integrante

- Narulian: [@Narulian](https://github.com/Narulian)

## Estructura

- `apps/web`: editor web React, TypeScript, Vite y Three.js.
- `apps/api`: API monolítica con Azure Functions, TypeScript y Prisma.
- `apps/mobile`: aplicación Expo para Android e iOS.
- `packages/shared`: tipos compartidos entre las aplicaciones.
- `db`: esquema y recursos de base de datos.
- `docs`: decisiones, uso de IA y entregables del ramo.

## Requisitos

- Node.js LTS y pnpm.
- Azure Functions Core Tools para ejecutar la API localmente.
- PostgreSQL local o un servidor PostgreSQL de Azure. El servidor Azure aún está pendiente de creación.

## Instalación y desarrollo

```bash
pnpm install
Copy-Item .env.example .env
pnpm dev:web
```

Para iniciar otros servicios, usa `pnpm dev:api` o `pnpm dev:mobile`. Configura las variables de `.env` solo con credenciales locales/de desarrollo; no subas ese archivo al repositorio.

## Documentación

- [Bitácora de decisiones](docs/bitacora-decisiones.md)
- [Uso de herramientas de IA](docs/uso-ia.md)
- Mapa del producto: pendiente para el Hito 1.
- Diagrama de arquitectura por capas: pendiente para el Hito 1.
- Video de demostración: pendiente.