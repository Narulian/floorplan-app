# Floorplan Studio

**Floorplan Studio** ayuda a quienes diseñan o planifican una vivienda a editar su distribución en 2D y explorarla en 3D, con reconocimiento de muebles desde fotografías.

## Estado del proyecto

**Hito 2 — Desarrollo del backend y la API.** El editor web permite crear y editar planos en vistas 2D y 3D y guardar varios proyectos en el almacenamiento local del navegador (`localStorage`). La persistencia local no reemplaza la persistencia real requerida para el Hito 2: la API todavía no guarda ni recupera proyectos desde la base de datos.

La decisión actual para datos remotos es **MySQL, accedido mediante Prisma ORM** y administrado desde DataGrip de JetBrains como cliente gráfico. Esto modifica la arquitectura declarada en la propuesta comercial del Hito 1, que especificaba PostgreSQL en Azure Database for PostgreSQL. El motivo del cambio es que FSUni ya tiene experiencia con MySQL y se enfocará en la capa de datos; la decisión y su trazabilidad se registran en la bitácora. DataGrip no aloja la base de datos: el proveedor/servidor MySQL todavía está por definir. El esquema Prisma y la migración inicial de usuarios, proyectos y planes ya están versionados; falta definir el servidor MySQL y conectar la API. Las operaciones de persistencia del backend aún deben implementarse. El endpoint disponible actualmente es una comprobación de salud.

## Equipo

- [Narulian](https://github.com/Narulian)
- [FSUni](https://github.com/FSUni) — integrante del equipo; cuenta con experiencia en MySQL y se enfocará en la capa de datos.

## Stack tecnológico

- **Workspace:** pnpm 10.12.4 y TypeScript.
- **Web:** React 19, Vite 6 y React Router 7.
- **Editor 2D:** Konva 9 y `react-konva`.
- **Editor 3D:** Three.js, React Three Fiber y Drei.
- **Reconocimiento de muebles desde foto:** TensorFlow.js y COCO-SSD; el análisis de la imagen se ejecuta en el navegador.
- **API:** Node.js, TypeScript y Azure Functions v4.
- **Datos remotos (arquitectura objetivo del Hito 2):** MySQL y Prisma ORM. El esquema actual define proyectos y planos; conexión, proveedor, migraciones y persistencia de la API están pendientes. Se cambia desde PostgreSQL porque FSUni ya tiene experiencia con MySQL y se enfocará en la capa de datos; véase la bitácora de decisiones.
- **Persistencia disponible en el cliente:** `localStorage`, con autosave y gestión de varios proyectos en el navegador actual.
- **Aplicación móvil:** Expo 53 y React Native 0.79.
- **Código compartido:** paquete TypeScript `@floorplan/shared`, con pruebas Vitest.

## Estructura del repositorio

```text
floorplan-app/
├── .env.example
├── README.md
├── prompt-app-planos-3d.md
├── iniciar-app.bat
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── apps/
│   ├── api/
│   │   ├── host.json
│   │   ├── local.settings.json.example
│   │   ├── package.json
│   │   ├── prisma/
│   │   │   ├── migrations/
│   │   │   │   ├── 20261110120000_init_users_projects/
│   │   │   │   │   └── migration.sql
│   │   │   │   └── migration_lock.toml
│   │   │   └── schema.prisma
│   │   └── src/functions/
│   │       └── health.ts
│   ├── mobile/
│   │   ├── App.tsx
│   │   └── package.json
│   └── web/
│       ├── package.json
│       └── src/
│           ├── components/
│           ├── config/
│           ├── context/
│           ├── features/
│           ├── hooks/
│           ├── lib/
│           └── routes/
│               ├── editor-2d/
│               └── editor-3d/
├── db/
│   ├── README.md
│   ├── init.sql
│   └── .gitkeep
├── docs/
│   ├── bitacora-decisiones.md
│   ├── diagrama-arquitectura.md
│   ├── instalacion-portatil.md
│   ├── mapa-producto.md
│   └── uso-ia.md
└── packages/
    └── shared/
        ├── package.json
        └── src/
            ├── floorplan/
            ├── geometry.ts
            ├── normativa.ts
            ├── roomClassification.ts
            └── floorplan.test.ts
```

`apps/api/prisma/schema.prisma` contiene el modelo canónico de datos (`User`, `Project`, `Plan`). La migración inicial está en `apps/api/prisma/migrations/` y la copia ejecutable desde DataGrip está en `db/init.sql`; los pasos detallados están en [`db/README.md`](db/README.md).

## Instalación y ejecución

### Requisitos

- Node.js LTS y Corepack.
- pnpm 10.12.4 (se puede activar con Corepack).
- Azure Functions Core Tools v4 para ejecutar la API localmente.
- Un servidor MySQL accesible para aplicar migraciones y probar la persistencia del backend. El editor web puede ejecutarse sin un servidor MySQL.

### Preparar el entorno en Windows

Desde PowerShell, en la raíz del repositorio:

```powershell
corepack enable pnpm
corepack prepare pnpm@10.12.4 --activate
pnpm install --frozen-lockfile
Copy-Item .env.example .env
Copy-Item .env.example apps/api/.env
Copy-Item apps/api/local.settings.json.example apps/api/local.settings.json
```

Configura `DATABASE_URL` con la cadena MySQL del servidor de desarrollo; para Prisma, el archivo local es `apps/api/.env`. El formato local de ejemplo es `mysql://USER:PASSWORD@HOST:3306/DATABASE`; codifica los caracteres reservados de usuario o contraseña según el formato URL. No copies credenciales a código, documentación ni al repositorio; `.env` y `apps/api/local.settings.json` son archivos locales y no deben versionarse. DataGrip de JetBrains es un cliente opcional para conectarse e inspeccionar MySQL; no es el servidor de base de datos.

El esquema Prisma actual puede generar el cliente y aplicar la migración inicial:

```powershell
pnpm db:generate
pnpm db:migrate
```

**Migraciones:** la migración inicial de usuarios, proyectos y planes está versionada en `apps/api/prisma/migrations/`. La copia para ejecutar manualmente desde DataGrip está en `db/init.sql`; los pasos y la elección entre ambas rutas están en [`db/README.md`](db/README.md). `pnpm db:migrate` requiere un servidor MySQL accesible y una base `floorplan` ya creada. No ejecutes una migración en una base compartida sin autorización y respaldo.

### Ejecutar la aplicación web

```powershell
pnpm dev:web
```

Vite muestra la dirección local en la terminal, normalmente `http://localhost:5173`.

### Ejecutar la API

Con Azure Functions Core Tools v4 instalado y `apps/api/local.settings.json` configurado:

```powershell
pnpm dev:api
```

La función disponible actualmente es `GET http://localhost:7071/api/health`. No hay todavía operaciones de lectura/escritura de proyectos contra MySQL.

### Ejecutar la aplicación móvil

```powershell
pnpm dev:mobile
```

### Verificaciones

```powershell
pnpm test
pnpm typecheck
pnpm --filter web build
```

`pnpm test` ejecuta las pruebas del paquete compartido. El build web puede advertir sobre chunks grandes; una advertencia no bloqueante no significa por sí sola que la compilación haya fallado.

## Enlaces clave

- [Diagrama de arquitectura](docs/diagrama-arquitectura.md)
- [Mapa del producto](docs/mapa-producto.md)
- [Bitácora de decisiones](docs/bitacora-decisiones.md)
- [Registro de uso de IA](docs/uso-ia.md)
- [Guía de instalación portátil en Windows](docs/instalacion-portatil.md)
- [Esquema de datos Prisma](apps/api/prisma/schema.prisma)
- [Carpeta de entregables de base de datos](db/)
- [Historial de contribuciones de FSUni](https://github.com/Narulian/floorplan-app/commits?author=FSUni)
- **Colección de pruebas de API:** pendiente de creación.

## Alcance y licencias

Los proyectos se guardan automáticamente en el `localStorage` del navegador y se restauran al abrir la aplicación en ese mismo navegador. Este almacenamiento no sincroniza datos entre dispositivos ni sustituye la persistencia en MySQL. El reconocimiento desde foto propone muebles y ubicaciones aproximadas; no reconstruye automáticamente el espacio.

El paquete declara `UNLICENSED`: este repositorio no concede una licencia abierta para el código propio. Las dependencias y recursos de terceros conservan sus licencias y avisos.
