# Diagrama de arquitectura — floorplan-app

Arquitectura cliente-servidor, con el backend organizado en capas dentro de un **monolito** (un solo Azure Function App, un solo despliegue). Se descartó dividir en microservicios porque, con un equipo de una persona y el plazo de un semestre, un Function App por recurso multiplica la complejidad de despliegue y coordinación sin necesidad real: no hay carga esperada que justifique escalar cada recurso por separado, ni equipo para operar varios servicios en paralelo.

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

    DB[("Azure Database for PostgreSQL<br/>proyectos, plantas, paredes, objetos, usuarios")]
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
| Estilo de despliegue | Monolito (un Function App) | Equipo de 1 persona, sin carga que justifique escalar por separado, menor complejidad operativa |
| Versionado de API | Prefijo `/api/v1/...` desde el día uno | Aunque no se llegue a v2, dejar la puerta abierta a evolución sin romper clientes existentes |
| Autenticación | Sesión vía cookie firmada y encriptada | Nunca texto plano; conecta con el requisito de Ley 21.719 sobre datos personales |
| Fotos de muebles | Azure Blob Storage, no la base de datos | Postgres queda liviano y relacional; los binarios van a almacenamiento de objetos |

*Este diagrama corresponde al estado planeado para el Hito 1 (arquitectura completa) y al alcance real construido en la Fase 0 (setup del monolito y las carpetas por capas). La conexión real Cliente ↔ API ↔ Base de Datos se activa en el Hito 2.*
