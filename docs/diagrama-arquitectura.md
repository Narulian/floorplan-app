# Diagrama de arquitectura — Floorplan Studio

Arquitectura cliente-servidor con el backend organizado en capas dentro de un **monolito**: un solo Azure Function App con todas las rutas bajo `/api/v1`. Se descartó dividirlo en microservicios porque, con dos integrantes y un semestre, cada servicio adicional multiplicaría el trabajo de despliegue y coordinación sin una necesidad de escalar partes por separado. El trazo continuo indica lo construido y desplegado; el discontinuo, lo previsto o desactivado.

## Vista general

```mermaid
flowchart TB
    subgraph CLIENTES["Clientes (navegador)"]
        WEB["Web: React 19 + Vite 6<br/>Konva 2D · Three.js y R3F 3D<br/>COCO-SSD local para fotos"]
        VISOR["Visor público /ver/:token<br/>solo lectura · control táctil"]
        MOB["Cliente móvil Expo<br/>esqueleto, no entregado"]:::previsto
    end

    SHARED["packages/shared<br/>tipos · geometría · clasificación<br/>navegación 3D · validaciones"]

    subgraph AZURE["Azure"]
        SWA["Static Web Apps (plan Standard)<br/>sirve la web y proxya /api/*<br/>un solo origen"]
        subgraph API["Function App: monolito /api/v1<br/>Linux · Node 22 · Consumption · West US 2"]
            direction TB
            RUTAS["Rutas / controladores<br/>functions/<br/>validan entrada y arman la respuesta"]
            NEGOCIO["Lógica de negocio<br/>services/<br/>propiedad de recursos · sesión · enlaces"]
            DATOS["Acceso a datos<br/>repositories/<br/>único que usa Prisma"]
            RUTAS --> NEGOCIO --> DATOS
        end
        DB[("Azure Database for MySQL 8.4<br/>Chile Central<br/>User · Project · Plan · ShareLink")]
    end

    GEMINI["Gemini Flash (proveedor externo)<br/>integración desactivada<br/>por configuración"]:::previsto
    BLOB[("Azure Blob Storage<br/>fotos de muebles<br/>no implementado")]:::previsto

    WEB -- "HTTPS" --> SWA
    VISOR -- "HTTPS, sin cookie" --> SWA
    SWA -- "/api/*" --> RUTAS
    DATOS -- "TLS" --> DB
    WEB -.->|"usa"| SHARED
    VISOR -.->|"usa"| SHARED
    RUTAS -.->|"reutiliza validaciones"| SHARED
    NEGOCIO -.-> GEMINI
    NEGOCIO -.-> BLOB

    classDef previsto stroke-dasharray: 5 5,fill:#ffffff,stroke:#888888,color:#555555
```

## Flujo de un enlace compartido

```mermaid
sequenceDiagram
    actor Inm as Inmobiliaria
    actor Cmp as Comprador
    participant Web as Web (Static Web Apps)
    participant API as Function App
    participant DB as MySQL

    Inm->>Web: pulsa Compartir
    Web->>API: POST /api/v1/projects/{id}/share con cookie de sesión
    API->>DB: guarda el hash SHA-256 del token y revoca el enlace anterior
    API-->>Web: 201 con el token, que se muestra una sola vez
    Inm->>Cmp: envía la dirección /ver/token
    Cmp->>Web: abre /ver/token sin cuenta
    Web->>API: GET /api/v1/shared/token sin cookie
    API->>DB: busca el hash y el plano más reciente
    API-->>Web: 200 con proyecto y plano, sin caché
    Web-->>Cmp: recorrido 3D de solo lectura
```

Si el token es malformado, responde 400. Si no existe, fue revocado, venció o el proyecto no tiene planos, responde el mismo 404 con el mismo mensaje.

## Regla de capas (no negociable)

- La capa de **rutas** nunca contiene lógica de negocio ni consultas a la base de datos.
- La capa de **lógica de negocio** aplica las reglas del dominio y responde siempre a través de las rutas.
- La capa de **acceso a datos** es la única que conoce Prisma y SQL; ninguna otra capa importa el cliente de base de datos.

### Implementación en el repositorio

| Capa | Carpeta | Responsabilidad |
|---|---|---|
| Rutas / controladores | `apps/api/src/functions/` | Registro de la ruta en Azure Functions, lectura y validación de la petición, respuesta HTTP y cookie de sesión |
| Lógica de negocio | `apps/api/src/services/` | Credenciales, reglas de propiedad (404 si el recurso es ajeno), unicidad de correo, operaciones sobre proyectos, planos y enlaces compartidos |
| Acceso a datos | `apps/api/src/repositories/` | Único lugar que importa `prisma`; devuelve datos o `null`, sin conocer códigos HTTP |
| Transversal | `apps/api/src/lib/` | Errores, respuestas HTTP, sesión, validación, CORS y cliente Prisma; no consulta la base salvo `prisma.ts`, que solo expone el cliente |

En la web, la interfaz (`routes` y `components`) usa el estado de `ProjectContext`, que depende de la interfaz `ProjectRepository` (con implementaciones para la API y para `localStorage`) y de un cliente HTTP. La lógica pura vive en `packages/shared`, sin dependencias de React.

## Decisiones de arquitectura

| Aspecto | Decisión | Motivo |
|---|---|---|
| Estilo de despliegue | Monolito: una Function App | Alcance del proyecto, tamaño del equipo y menor complejidad operativa |
| Origen | Web y API bajo el mismo dominio: Static Web Apps proxya `/api/*` a la Function App vinculada | Evita CORS entre dominios y cookies de terceros; las peticiones directas a la Function App se rechazan |
| Versionado de API | Prefijo `/api/v1` desde el primer día | Permite evolucionar el contrato sin romper a los clientes |
| Autenticación | Cookie `HttpOnly` con JWT firmado (HS256), `SameSite=Lax` y `Secure` en Azure; contraseñas con bcrypt de 12 rondas | El token nunca llega al JavaScript del cliente |
| Enlaces compartidos | Token aleatorio de 32 bytes del que solo se guarda el hash SHA-256; revocables y con caducidad opcional | Un acceso de solo lectura sin cuenta que no expone datos privados |
| Fotos de muebles | Se guardan incrustadas en el JSON del plano, dentro del límite de 1 MB; Azure Blob Storage **no se implementó** | Evitó un servicio adicional dentro del plazo [confirmar el motivo]. Consecuencia: quien tenga el enlace compartido puede ver esas fotos |
| Reconocimiento de fotos | COCO-SSD en el navegador; Gemini Flash implementado pero desactivado por configuración | La prueba del 22-11-2026 dio 2 de 5 muestras utilizables, con errores 500 y 502 y tiempos de 33 a 35 s |
| Cliente móvil | El uso móvil se resuelve con el visor web responsivo; Expo queda como esqueleto | Se priorizó cerrar un flujo completo |

## Cambio de motor de base de datos

La propuesta del Hito 1 definió Azure Database for PostgreSQL. Para el Hito 2 el equipo cambió a **MySQL** porque FSUni ya tenía experiencia con ese motor y se enfocó en la capa de datos. DataGrip de JetBrains es el cliente de administración, no el motor ni el proveedor de hosting.

El servidor es Azure Database for MySQL 8.4 (servidor flexible, Chile Central, Burstable B1ms, 20 GiB, sin alta disponibilidad, TLS obligatorio y firewall por rangos de IP). La base `floorplan` tiene aplicadas la migración inicial (12-11-2026) y la de `ShareLink` (17-11-2026). La decisión está registrada en la bitácora de decisiones.

## Qué está verificado

- Flujo cliente ↔ API ↔ base de datos de extremo a extremo: en local el 17-11-2026 y en Azure el 18-11-2026, con 56 de 56 comprobaciones de `scripts/api-smoke.ps1` contra la dirección pública, repetidas el 21-11-2026.
- Despliegue de la API el 22-11-2026: 21 funciones registradas y `/api/health` con respuesta 200.
- Lectura pública del enlace compartido: respuesta 200 sin sesión y sin caché, verificada en navegador el 19-11-2026.

## Qué no está construido

Azure Blob Storage, la aplicación móvil nativa, el segundo piso real en 3D, el modo calco y la integración continua con pruebas automáticas de la API. CORS sigue configurado con una lista explícita de orígenes para el desarrollo local, pero en producción no se usa porque no se cruzan orígenes.

*Las imágenes `docs/diagrama-arquitectura.png` y `docs/mapa-producto.png` se exportan a partir de este archivo y del mapa del producto; si cambia la arquitectura, hay que volver a exportarlas.*