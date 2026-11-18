# Diagrama de arquitectura — floorplan-app

Arquitectura cliente-servidor, con el backend organizado en capas dentro de un **monolito** (un solo Azure Function App, un solo despliegue). Se descartó dividir en microservicios porque, para el alcance y plazo del proyecto, un Function App por recurso multiplicaría la complejidad de despliegue y coordinación sin una necesidad de escalar cada recurso por separado.

```mermaid
flowchart TB
    subgraph CLIENTES["Clientes"]
        WEB["Cliente Web<br/>React + Vite + react-three-fiber (Three.js)"]
        MOB["Cliente Móvil<br/>Expo / React Native"]
    end

    SHARED["package: shared<br/>Tipos TypeScript comunes<br/>(Proyecto, Pared, Objeto)"]

    subgraph API["API — Azure Functions (monolito, /api/v1/...)"]
        direction TB
        RUTAS["Capa de Rutas / Controladores<br/>recibe request, valida entrada, arma response"]
        NEGOCIO["Capa de Lógica de Negocio<br/>reglas del dominio, cálculo de áreas, permisos"]
        DATOS["Capa de Acceso a Datos<br/>Prisma ORM"]
        RUTAS --> NEGOCIO
        NEGOCIO --> DATOS
    end

    DB[("Azure Database for MySQL 8.4<br/>(servidor flexible, Chile Central)<br/>usuarios, proyectos, planos y enlaces compartidos")]
    BLOB[("Azure Blob Storage<br/>fotos adjuntas a cada mueble")]

    WEB -- "HTTPS / JSON" --> RUTAS
    MOB -- "HTTPS / JSON" --> RUTAS
    WEB -.->|"usa tipos"| SHARED
    MOB -.->|"usa tipos"| SHARED
    DATOS --> DB
    NEGOCIO -- "URL firmada" --> BLOB
```

## Regla de capas (no negociable)

- La capa de **Rutas/Controladores** nunca contiene lógica de negocio ni consultas a la base de datos.
- La capa de **Lógica de Negocio** nunca se salta hacia el cliente directamente; siempre responde a través de Rutas.
- La capa de **Acceso a Datos** es la única que conoce Prisma/SQL; ninguna otra capa importa el cliente de base de datos.

### Implementación en el repositorio

| Capa | Carpeta | Responsabilidad |
|---|---|---|
| Rutas / Controladores | `apps/api/src/functions/` | Registro de la ruta en Azure Functions, lectura y validación de la petición, armado de la respuesta HTTP y de la cookie de sesión |
| Lógica de Negocio | `apps/api/src/services/` | Credenciales, reglas de propiedad (404 si el recurso es ajeno), unicidad de correo, operaciones sobre proyectos, planos y enlaces compartidos |
| Acceso a Datos | `apps/api/src/repositories/` | Único lugar que importa `prisma`; devuelve datos o `null`, sin conocer códigos HTTP |

Los módulos transversales (`errors`, `http`, `session`, `validation`, `prisma`) viven en `apps/api/src/lib/` y no consultan la base por sí mismos, salvo `prisma.ts`, que solo expone el cliente.

## Notas de la decisión

| Aspecto | Decisión | Motivo |
|---|---|---|
| Estilo de despliegue | Monolito (un Function App) | Alcance del proyecto y menor complejidad operativa |
| Versionado de API | Prefijo `/api/v1/...` desde el día uno | Aunque no se llegue a v2, dejar la puerta abierta a evolución sin romper clientes existentes |
| Autenticación | Cookie `HttpOnly` con JWT firmado (HS256) y contraseñas en bcrypt | El token nunca llega al JavaScript del cliente; conecta con el requisito de Ley 21.719 sobre datos personales |
| Fotos de muebles | Azure Blob Storage, no la base de datos | Mantener el motor relacional liviano; los binarios van a almacenamiento de objetos |

## Cambio de motor de base de datos

La propuesta comercial del Hito 1 definió Azure Database for PostgreSQL. Para el Hito 2, el equipo decidió cambiar a **MySQL** porque FSUni ya tiene experiencia con ese motor y se enfocará en la capa de datos. **DataGrip** de JetBrains es el cliente de administración, no el motor ni el proveedor de hosting.

El proveedor quedó definido como **Azure Database for MySQL 8.4, servidor flexible** (`floorplan-dev-fsuni`, Chile Central, Burstable B1ms, 20 GiB, alta disponibilidad desactivada). La base `floorplan` tiene aplicadas la migración inicial de `User`, `Project` y `Plan` y la de `ShareLink` (17-11-2026), y la API ya persiste y recupera datos reales: las 56 comprobaciones de integración se ejecutaron contra ese servidor. La decisión y su trazabilidad quedan registradas en la bitácora de decisiones y en la tabla de trazabilidad del Hito 2.

*Este diagrama refleja la arquitectura construida. El flujo Cliente ↔ API ↔ Base de Datos se verificó de extremo a extremo: en local el 17-11-2026 y en Azure el 18-11-2026, con 56/56 comprobaciones contra la URL pública. La web se sirve desde un Static Web App que proxya `/api/*` a la Function App vinculada, todo bajo el mismo origen. Los enlaces públicos leen el plano más reciente sin cookie y guardan solo el hash del token. CORS sigue configurado con una lista explícita de orígenes para el desarrollo local, pero no se usa en producción al no cruzar orígenes.*
