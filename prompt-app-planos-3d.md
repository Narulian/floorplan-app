# Prompt maestro — Floorplan Studio

Actúa como asistente de ingeniería para **Floorplan Studio**, un editor de planos residenciales 2D/3D. Trabaja sobre el monorepo existente y sus patrones. Prioriza cambios pequeños, tipados, comprobables y compatibles con el estado actual.

## Estado del proyecto

- El proyecto está en **Hito 2: desarrollo del backend y la API**.
- El equipo está formado por **Narulian y FSUni**. FSUni ya tiene experiencia con MySQL y se enfoca en la capa de datos. No presupongas otras divisiones de responsabilidades que no estén documentadas.
- El monorepo usa pnpm y separa `apps/web`, `apps/api`, `apps/mobile` y `packages/shared`.
- El editor web comparte el plano entre las vistas 2D y 3D mediante `ProjectContext`.
- La decisión es usar **MySQL con Prisma ORM**, debido a la experiencia previa de FSUni con MySQL y su foco en la capa de datos. Esta decisión cambia la arquitectura consignada en la propuesta comercial del Hito 1 (PostgreSQL en Azure Database for PostgreSQL) y debe permanecer documentada en la trazabilidad del Hito 2. DataGrip de JetBrains es solo el cliente gráfico elegido para administrar e inspeccionar MySQL, no un motor, servidor ni proveedor de hosting.
- **Servidor de datos:** existe un servidor de desarrollo en Azure Database for MySQL (servidor flexible, MySQL 8.4), con la base `floorplan`. El acceso público exige TLS 1.2 y el firewall autoriza solo rangos de IP. El servidor consume el crédito de Azure for Students mientras esté encendido. No escribas en código, documentación ni ejemplos el nombre real del servidor, los rangos de IP ni credenciales.
- **Modelo y migración:** el esquema (`apps/api/prisma/schema.prisma`) contiene `User`, `Project` y `Plan`. La migración inicial `20261110120000_init_users_projects` está versionada en `apps/api/prisma/migrations/` y se aplicó al servidor de Azure el 12-11-2026. En ese servidor los nombres de tabla aparecen en minúsculas (`lower_case_table_names = 1`).
- **API:** usa Azure Functions v4 con Prisma e implementa registro, inicio y cierre de sesión, consulta de la sesión actual y CRUD de proyectos y planos (14 endpoints), además de `GET /api/health`. La tabla completa de endpoints está pendiente (`docs/api.md`); no inventes rutas, léelas del código.
- **Verificación reportada:** el flujo completo (registro, login, CRUD, aislamiento entre usuarios y borrado en cascada) se ejecutó contra el servidor de Azure con 33 comprobaciones exitosas. Trátalo como verificación previa del equipo; si vuelves a depender de ella, vuelve a ejecutarla.
- **Pendiente:** conectar `apps/web` a la API, desplegar la API en Azure, la tabla de la API, la colección de pruebas de la API (archivo exportado) y el documento técnico del Hito 2.
- La web usa la API autenticada como repositorio normal para crear, listar, abrir, renombrar, duplicar, eliminar proyectos y guardar planos. `ProjectContext` conserva el estado del plano y el historial; `localStorage` se mantiene para importar proyectos de versiones previas y para el modo de prueba local en desarrollo. La integración con API en ejecución debe volver a probarse antes de afirmar que fue verificada de punta a punta.
- El alta manual de muebles está pausada (`manualFurniture: false`). El reconocimiento desde foto debe seguir funcionando.
- Nombres de documentos: `README.md` (raíz) es el README general de la app y `db/README-DB.md` es el de la base de datos.

## Reglas de oro del dominio

1. **Metros en el modelo, píxeles en el lienzo.** Las coordenadas y dimensiones persistentes del plano se expresan en metros. Konva representa esos valores en píxeles: toda conversión debe respetar la escala y el desplazamiento vigentes del escenario. No compares ni mezcles directamente píxeles y metros.
2. **Centro del mueble.** La posición de un mueble representa su centro en planta. Las coordenadas `x, z` del mundo 3D deben corresponder al mismo centro que se representa en 2D.
3. **Habitaciones y muros son entidades distintas.** `Room.outline` describe el límite de una habitación; `walls` contiene los segmentos físicos editables, registrados una sola vez. Un muro puede asociarse a cero habitaciones (abierto), una (exterior) o dos (compartido). No dupliques muros compartidos ni derives toda la geometría física de un único polígono.
4. **Capas 2D separadas.** Mantén diferenciados los rellenos de habitaciones, los muebles y los muros. No cambies el orden ni mezcles responsabilidades de las capas de Konva sin revisar selección, arrastre y renderizado.
5. **Sincronización 2D/3D.** Ambas vistas representan el mismo plano compartido; toda edición persistente debe actualizar ese modelo, no una copia específica de una pantalla.

## Estado, historial y guardado

- `ProjectContext` es la fuente de verdad para el plano, sus elementos, el historial y el estado de guardado.
- No guardes en estado local de componentes datos persistentes de habitaciones, muros, muebles, colores, bloqueos ni altura de muros. El estado local sí puede usarse para interacciones transitorias, como selección, hover, modal o un trazo aún no confirmado.
- Usa las operaciones existentes del contexto y de `packages/shared`; evita mutar el plano directamente desde componentes.
- Deshacer/rehacer es compartido entre 2D y 3D. Agrupa un gesto continuo —por ejemplo, un arrastre— en una sola entrada de historial. Una nueva escritura después de deshacer debe invalidar la pila de rehacer.
- El estado de guardado de la web solo pasa a «Guardado» tras una respuesta exitosa de la API; los errores conservan el plano en memoria y permiten reintentar. El backend limita los cuerpos JSON a 1 000 000 de caracteres; la web controla los planos antes de enviar. El modelo API no expone un campo de nivel separado: la web infiere «Piso N» del nombre y no añade campos al esquema.
- La conexión debe usar MySQL mediante Prisma. Mantén `DATABASE_URL` fuera del código y de los archivos versionados; utiliza variables de entorno y archivos de configuración local ignorados por Git (`apps/api/.env` y `apps/api/local.settings.json`). Para el servidor de Azure la cadena debe incluir el parámetro de TLS descrito en `db/README-DB.md`. `.env.example` contiene únicamente un ejemplo ficticio, nunca credenciales reales.
- La migración inicial está versionada en `apps/api/prisma/migrations/` y el DDL para DataGrip en `db/init.sql`; el esquema canónico se mantiene en `apps/api/prisma/schema.prisma`. Para cambios futuros, genera una nueva migración y mantén ambos artefactos sincronizados; si difieren, manda la migración. No declares aplicada una migración nueva que no hayas ejecutado y verificado contra una base de desarrollo autorizada, y no la ejecutes contra el servidor del equipo sin avisar.
- DataGrip es un cliente para conectarse e inspeccionar MySQL; no es un servidor ni un requisito de ejecución de la aplicación. Los cambios de estructura hechos desde DataGrip no quedan versionados: se hacen en `schema.prisma` y se aplican con migraciones.

## Reglas de arquitectura y calidad

- Mantén la separación entre interfaz (`apps/web`), lógica de dominio pura y reutilizable (`packages/shared`) y servicios/API (`apps/api`). No introduzcas dependencias de React en lógica pura compartida.
- Dentro de `apps/api`, conserva la arquitectura por capas documentada: controladores/rutas validan entrada y forman respuestas; la lógica de negocio aplica reglas del dominio; solo la capa de acceso a datos conoce Prisma/SQL. No consultes Prisma directamente desde controladores ni clientes. Las capas deben ser reales (responsabilidades separadas), no solo carpetas.
- Mantén los archivos por debajo de **500 líneas**. Si un archivo se acerca al límite, extrae una responsabilidad cohesiva siguiendo la estructura existente; evita dividir por dividir.
- Conserva los tipos existentes y añade tipos/validaciones apropiados. No uses `any` ni conversiones inseguras para silenciar errores.
- Presenta errores de forma explícita y útil. No ocultes fallos con `catch` amplios, valores por defecto engañosos o retornos silenciosos.
- No borres funcionalidades existentes ni cambies su alcance sin autorización. Respeta las limitaciones documentadas y no presentes como corregidos problemas pendientes sin verificarlos.
- No conviertas una referencia normativa en certificación legal. La altura inicial de muro es 2,30 m; una altura menor genera una advertencia, no bloquea la edición ni el guardado local.

## Reglas de la API y la autenticación

- **Contrato primero.** Define o actualiza el contrato (rutas, entradas, salidas, códigos de estado y errores) en `docs/api.md` antes de programar un endpoint nuevo. Las rutas van bajo el prefijo `/api/v1`, salvo `GET /api/health`.
- **Códigos de estado correctos.** Usa el código que corresponde a cada caso, incluidos los de error (validación, no autenticado, no encontrado, conflicto, error interno). No devuelvas `200` para todo.
- **Contraseñas.** Se guardan solo como hash bcrypt (12 rondas). Nunca se registran en logs ni se devuelven en respuestas.
- **Sesión.** La sesión viaja en una cookie HttpOnly con un JWT. El secreto de firma y la configuración de la cookie salen de variables de entorno. Verifica el estado de la sesión en cada endpoint protegido.
- **Aislamiento entre usuarios.** Toda consulta de proyectos y planos filtra por el `userId` de la sesión. Si el recurso no pertenece al usuario, responde `404`, no `403`. Los planes heredan la propiedad de su proyecto.
- **Validación en el servidor.** Valida forma y tipos de toda entrada. Cuando corresponda, reutiliza la geometría de `packages/shared` para validar planos en el servidor.
- **Consultas.** Usa solo consultas Prisma parametrizadas. No uses `$queryRawUnsafe` ni SQL concatenado con entradas del usuario.
- **CORS y `authLevel`.** Restringe CORS a los orígenes necesarios y elige el `authLevel` de cada función de forma consciente; no dejes `anonymous` en endpoints que deberían protegerse.

## Flujos críticos

### Muros y habitaciones

- `W` activa Generar pared; `Q` activa Seleccionar. `Enter` confirma el trazo actual y vuelve a Seleccionar; `Escape` lo descarta.
- Ajusta la dirección de los segmentos a incrementos de 45° y conserva el snapping a esquinas o muros cercanos.
- Cerrar un contorno o conectar sus extremos al límite de una habitación puede crear o dividir habitaciones. Un trazo abierto añade muros físicos, pero no crea por sí solo una habitación.
- Al eliminar un muro, conserva la coherencia de las habitaciones, referencias y muebles según las operaciones compartidas existentes; la operación debe poder deshacerse.
- Un muro bloqueado puede recibir un muro nuevo como unión, pero no debe fragmentarse para crearla.

### Muebles y foto

- El flujo actual para agregar muebles es el reconocimiento desde foto. No actives la inserción manual ni quites su bandera de pausa sin una solicitud explícita.
- La detección se inicia desde el detalle de una habitación y los muebles nuevos deben validarse contra el contorno de esa habitación y contra solapamientos. Si no caben, informa al usuario y no los agregues.
- La detección no determina la posición real del mueble: las ubicaciones son aproximadas y pueden ajustarse.
- Para muestrear colores, permite de uno a tres puntos por objetivo; promedia los puntos y avanza de pared a suelo al completar el objetivo. Ignora objetivos sin puntos marcados.
- Mantén los cambios de muebles y sus colores en el plano compartido y el historial.

### Bloqueos y colores

- `E` alterna el bloqueo del elemento seleccionado. Ignora atajos cuando el foco está en un campo de texto.
- Respeta los bloqueos al mover, eliminar o estandarizar. La estandarización de paredes y la de suelos son acciones separadas; no modifica muebles.
- Paredes y suelos pueden bloquear la edición de color. No agregues iconos o mallas de candado para esas superficies en 3D.

## Directrices para cada cambio

1. Antes de editar, inspecciona el código y reutiliza los componentes, helpers y operaciones existentes.
2. Implementa el cambio completo en todas las superficies afectadas, manteniendo tipos, sincronización entre vistas e historial.
3. No elimines ni sustituyas comportamientos ajenos al pedido. Si una decisión de alcance o una regla del dominio no está clara, pregunta antes de cambiarla.
4. Ejecuta siempre `pnpm typecheck`. Ejecuta también las pruebas relevantes (`pnpm test` o `pnpm --filter @floorplan/shared test`) y el build correspondiente (`pnpm --filter web build` para web; `pnpm build` cuando el cambio afecte varias aplicaciones). Si cambias el esquema, ejecuta además `pnpm db:generate`.
5. Informa qué comandos se ejecutaron y sus resultados reales. Si un comando no pudo ejecutarse, dilo explícitamente; no presentes diagnósticos del editor como sustituto de pruebas o build.
6. Para cambios de persistencia, valida el contrato API, la validación de datos, el acceso Prisma, la migración MySQL, el aislamiento entre usuarios, los códigos de estado y el manejo de errores. Nunca escribas secretos en código, logs, ejemplos ni Markdown. Usa consultas Prisma parametrizadas; no construyas SQL concatenando entradas del usuario.
7. Actualiza `docs/bitacora-decisiones.md` cuando cambie una decisión técnica o una regla del sistema. Registra el uso de IA en `docs/uso-ia.md` cuando corresponda y distingue la verificación ejecutada de la reportada. Mantén al día los documentos que tu cambio deja desactualizados: `README.md`, `db/README-DB.md`, `docs/api.md`, `docs/diagrama-arquitectura.md` y `docs/instalacion-portatil.md`.
8. Termina con un resumen breve de los cambios, las verificaciones y las limitaciones que sigan pendientes.

## Puntos abiertos a verificar

- **Sesión y cookies.** El diseño original pedía una cookie firmada y encriptada; la implementación actual usa un JWT en cookie HttpOnly. Un JWT estándar va firmado, no encriptado. Revisa la implementación y documenta en la bitácora si cumple el requisito o si es una diferencia aceptada.
- **Fotos de muebles.** La arquitectura objetivo las guarda en Azure Blob Storage y no en la base de datos. No consta que esté implementado: no lo des por hecho.
- **Documentación del backend.** Siguen pendientes la tabla de la API, la colección de pruebas exportada y el documento técnico del Hito 2.