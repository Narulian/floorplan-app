# Floorplan Studio

**Floorplan Studio** es una aplicaciÃ³n para personas que planifican una vivienda y necesitan editar su distribuciÃ³n en 2D y comprenderla en 3D, con apoyo para reconocer muebles desde una foto.

## Estado del proyecto

**Hito 2 â€” Desarrollo del backend y la API.** El editor web permite trabajar con un plano compartido entre las vistas 2D y 3D. La API y el esquema Prisma estÃ¡n en desarrollo: actualmente hay un endpoint de salud, pero la persistencia remota todavÃ­a no estÃ¡ implementada. La creaciÃ³n del servidor PostgreSQL en Azure estÃ¡ pendiente.

## Autor

- **Narulian** â€” desarrollador Ãºnico.

## Stack tecnolÃ³gico

- **Workspace:** pnpm 10.12.4; monorepo TypeScript.
- **Web:** React 19, TypeScript 5.8, Vite 6 y React Router 7.
- **Editor 2D:** Konva 9 y `react-konva`.
- **Editor 3D:** Three.js, React Three Fiber y Drei.
- **Reconocimiento desde foto:** TensorFlow.js y COCO-SSD; el procesamiento de la imagen ocurre en el navegador.
- **API:** Node.js, TypeScript, Azure Functions v4 y Prisma 6.
- **Base de datos:** PostgreSQL. El esquema Prisma define proyectos y planos; la persistencia remota estÃ¡ pendiente.
- **MÃ³vil:** Expo 53 y React Native 0.79.
- **CÃ³digo compartido:** TypeScript en `packages/shared`; pruebas con Vitest.

## Estructura del repositorio

```text
floorplan-app/
â”œâ”€â”€ .env.example
â”œâ”€â”€ README.md
â”œâ”€â”€ prompt-app-planos-3d.md
â”œâ”€â”€ iniciar-app.bat
â”œâ”€â”€ package.json
â”œâ”€â”€ pnpm-lock.yaml
â”œâ”€â”€ pnpm-workspace.yaml
â”œâ”€â”€ apps/
â”‚   â”œâ”€â”€ api/
â”‚   â”‚   â”œâ”€â”€ host.json
â”‚   â”‚   â”œâ”€â”€ local.settings.json.example
â”‚   â”‚   â”œâ”€â”€ package.json
â”‚   â”‚   â”œâ”€â”€ prisma/
â”‚   â”‚   â”‚   â””â”€â”€ schema.prisma
â”‚   â”‚   â””â”€â”€ src/functions/
â”‚   â”‚       â””â”€â”€ health.ts
â”‚   â”œâ”€â”€ mobile/
â”‚   â”‚   â”œâ”€â”€ App.tsx
â”‚   â”‚   â””â”€â”€ package.json
â”‚   â””â”€â”€ web/
â”‚       â”œâ”€â”€ package.json
â”‚       â””â”€â”€ src/
â”‚           â”œâ”€â”€ components/
â”‚           â”œâ”€â”€ config/
â”‚           â”œâ”€â”€ context/
â”‚           â”œâ”€â”€ features/
â”‚           â”œâ”€â”€ hooks/
â”‚           â””â”€â”€ routes/
â”‚               â”œâ”€â”€ editor-2d/
â”‚               â””â”€â”€ editor-3d/
â”œâ”€â”€ db/
â”‚   â””â”€â”€ README.md
â”œâ”€â”€ docs/
â”‚   â”œâ”€â”€ bitacora-decisiones.md
â”‚   â”œâ”€â”€ diagrama-arquitectura.md
â”‚   â”œâ”€â”€ instalacion-portatil.md
â”‚   â”œâ”€â”€ mapa-producto.md
â”‚   â””â”€â”€ uso-ia.md
â””â”€â”€ packages/
    â””â”€â”€ shared/
        â”œâ”€â”€ package.json
        â””â”€â”€ src/
            â”œâ”€â”€ floorplan/
            â”œâ”€â”€ geometry.ts
            â”œâ”€â”€ normativa.ts
            â”œâ”€â”€ roomClassification.ts
            â””â”€â”€ floorplan.test.ts
```

## InstalaciÃ³n y ejecuciÃ³n

### Requisitos

- Node.js LTS.
- Corepack, incluido con las versiones actuales de Node.js, para habilitar pnpm.
- Para ejecutar la API localmente: Azure Functions Core Tools v4.
- Para usar Prisma con una base de datos: PostgreSQL local o una instancia accesible. No se necesita PostgreSQL para iniciar el editor web.

### Preparar el workspace en Windows

Desde PowerShell, en la raÃ­z del repositorio:

```powershell
corepack enable pnpm
corepack prepare pnpm@10.12.4 --activate
pnpm install --frozen-lockfile
Copy-Item .env.example .env
```

Revisa `.env` y reemplaza los valores de ejemplo por valores locales cuando corresponda. No publiques `.env` ni `apps/api/local.settings.json`: pueden contener credenciales. Para la ejecuciÃ³n local de Azure Functions, prepara tambiÃ©n su configuraciÃ³n:

```powershell
Copy-Item apps/api/local.settings.json.example apps/api/local.settings.json
```

Configura `DATABASE_URL` con la direcciÃ³n de tu PostgreSQL cuando vayas a trabajar con Prisma. El archivo de configuraciÃ³n local de Azure Functions tambiÃ©n contiene su propio `DATABASE_URL`; mantenlo coherente con el entorno local.

### Ejecutar la aplicaciÃ³n web

```powershell
pnpm dev:web
```

Vite mostrarÃ¡ en la terminal la direcciÃ³n local de la aplicaciÃ³n, normalmente `http://localhost:5173`.

### Ejecutar la API local

Con Azure Functions Core Tools v4 instalado y `apps/api/local.settings.json` configurado:

```powershell
pnpm db:generate
pnpm dev:api
```

La funciÃ³n disponible actualmente es `GET http://localhost:7071/api/health`. La API aÃºn no implementa operaciones CRUD ni persistencia del plano.

### Ejecutar la aplicaciÃ³n mÃ³vil

```powershell
pnpm dev:mobile
```

### Verificaciones del proyecto

```powershell
pnpm test
pnpm typecheck
pnpm --filter web build
```

`pnpm test` ejecuta las pruebas del paquete compartido. El build puede mostrar una advertencia de Vite sobre el tamaÃ±o de algunos chunks; esa advertencia no equivale por sÃ­ sola a un fallo de compilaciÃ³n.

## Enlaces clave

- [Diagrama de arquitectura](docs/diagrama-arquitectura.md)
- [Mapa del producto](docs/mapa-producto.md)
- [BitÃ¡cora de decisiones](docs/bitacora-decisiones.md)
- [Registro de uso de IA](docs/uso-ia.md)
- [InstalaciÃ³n portÃ¡til en Windows](docs/instalacion-portatil.md)
- [Esquema de datos Prisma](apps/api/prisma/schema.prisma)
- **ColecciÃ³n de pruebas de API:** pendiente de creaciÃ³n. La API disponible actualmente solo incluye el endpoint de salud.

## Alcance y licencias

El estado del plano se guarda automaticamente en el navegador (localStorage) con un pequeno retraso tras cada cambio y se restaura al volver a abrir la app, soportando varios proyectos guardados (lista en la pantalla de inicio). El boton Guardar ahora fuerza el guardado inmediato. La deteccion desde foto identifica muebles de forma aproximada y no reconstruye automaticamente su posicion real. El primer uso del modelo puede requerir descargar sus pesos desde un host externo.

El paquete del proyecto declara `UNLICENSED`: este repositorio no concede una licencia abierta para el cÃ³digo propio. Las dependencias y recursos de terceros conservan sus licencias y avisos correspondientes.
