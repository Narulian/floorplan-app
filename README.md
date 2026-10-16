# Floorplan App

Prototipo para explorar un piso residencial de varias habitaciones, editar sus muros en 2D y revisar la distribución en una vista 3D navegable.

## Inicio de la app

Al abrir `/`, elige **Tutorial** (actualmente un placeholder) o **Empezar**. En **Empezar** puedes generar a partir de una imagen para detectar muebles, o abrir un **Canvas en blanco** que inicia directamente en el editor 2D con el modo de dibujo activo. El plano residencial precargado está disponible como enlace secundario **Cargar plano de ejemplo (demo)**. Si ya hay habitaciones o muros, la app pide confirmación antes de reemplazar el plano.

## Integrante

- Narulian: [@Narulian](https://github.com/Narulian)

## Estructura

- `apps/web`: aplicación web React y TypeScript con React Router, editor 2D en Konva y escena 3D con Three.js.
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

También puedes iniciar el prototipo web haciendo doble clic en `iniciar-app.bat`, sin ejecutar los comandos manualmente en la terminal.

Para iniciar otros servicios, usa `pnpm dev:api` o `pnpm dev:mobile`. Configura las variables de `.env` solo con credenciales locales/de desarrollo; no subas ese archivo al repositorio.

## Documentación

- [Bitácora de decisiones](docs/bitacora-decisiones.md)
- [Uso de herramientas de IA](docs/uso-ia.md)
- [Mapa del producto](docs/mapa-producto.md) — alcance del prototipo multi-habitación y sus limitaciones actuales.
- [Diagrama de arquitectura por capas](docs/diagrama-arquitectura.md)
- [Instalación portátil en Windows](docs/instalacion-portatil.md)
- Video de demostración: pendiente de realizar.

## Licencias

El paquete de la aplicación declara `UNLICENSED` en `package.json`: el código propio no se ofrece bajo una licencia abierta ni se concede por este README permiso de redistribución. Las dependencias de terceros conservan sus licencias y avisos correspondientes; las dependencias principales del editor web verificadas para el Hito 1 —React, React DOM, React Router DOM, Konva, react-konva, Three.js, `@react-three/fiber` y `@react-three/drei`— declaran MIT. Antes de distribuir, conserva los avisos de copyright y revisa las licencias de las dependencias transitivas y los recursos externos, incluidas las fuentes cargadas desde Google Fonts.