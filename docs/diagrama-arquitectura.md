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

    DB[("MySQL (proveedor por definir)<br/>usuarios, proyectos y planos")]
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

## Notas de la decisión

| Aspecto | Decisión | Motivo |
|---|---|---|
| Estilo de despliegue | Monolito (un Function App) | Alcance del proyecto y menor complejidad operativa |
| Versionado de API | Prefijo `/api/v1/...` desde el día uno | Aunque no se llegue a v2, dejar la puerta abierta a evolución sin romper clientes existentes |
| Autenticación | Sesión vía cookie firmada y encriptada | Nunca texto plano; conecta con el requisito de Ley 21.719 sobre datos personales |
| Fotos de muebles | Azure Blob Storage, no la base de datos | Mantener el motor relacional liviano; los binarios van a almacenamiento de objetos |

## Cambio de motor de base de datos

La propuesta comercial del Hito 1 definió Azure Database for PostgreSQL. Para el Hito 2, el equipo decidió cambiar a **MySQL** porque FSUni ya tiene experiencia con ese motor y se enfocará en la capa de datos. **DataGrip** de JetBrains será el cliente de administración, no el servidor ni el proveedor de hosting. El proveedor MySQL aún no está definido. La decisión debe quedar reflejada en la documentación y tabla de trazabilidad del Hito 2. El esquema Prisma y la migración inicial de `User`, `Project` y `Plan` ya están versionados; el servidor MySQL, la conexión real y la persistencia de la API siguen pendientes y deben verificarse antes de considerar implementada la arquitectura.

*Este diagrama refleja la arquitectura objetivo y el alcance real construido hasta ahora. La conexión real Cliente ↔ API ↔ Base de Datos está pendiente.*
