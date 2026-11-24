# Prompt maestro — Floorplan Studio

Actúa como asistente de ingeniería para **Floorplan Studio**, un editor de planos residenciales 2D/3D. Trabaja sobre el monorepo existente y sus patrones. Prioriza cambios pequeños, tipados, comprobables y compatibles con el estado actual.

## Estado del proyecto

- El proyecto está en el **cierre del Hito 3** (entrega y presentación del 24-11-2026). **El código está congelado:** solo se aceptan correcciones de errores encontrados al probar; no se agregan funciones nuevas ni se cambia el alcance. Existe la API de Azure Functions v4 con autenticación, CRUD de proyectos y planos, gestión de enlaces públicos y análisis de fotos (19 rutas de negocio y 21 funciones registradas); existe CORS con lista explícita de orígenes para el desarrollo local y la web usa la API como repositorio normal. API y web están desplegadas bajo el mismo origen en Azure desde el 18-11-2026 (Static Web Apps con una Function App vinculada). El documento técnico del Hito 2 se integró a la documentación final (`docs/documentacion-final.pdf`).
- El equipo está formado por **Narulian y FSUni**. FSUni ya tiene experiencia con MySQL y se enfoca en la capa de datos. No presupongas otras divisiones de responsabilidades que no estén documentadas.
- El monorepo usa pnpm y separa `apps/web`, `apps/api`, `apps/mobile` y `packages/shared`.
- El editor web comparte el plano entre las vistas 2D y 3D mediante `ProjectContext`.
- La decisión es usar **MySQL con Prisma ORM**, debido a la experiencia previa de FSUni con MySQL y su foco en la capa de datos. Esta decisión cambia la arquitectura consignada en la propuesta comercial del Hito 1 (PostgreSQL en Azure Database for PostgreSQL) y debe permanecer documentada en la trazabilidad del Hito 2. DataGrip de JetBrains es solo el cliente gráfico elegido para administrar e inspeccionar MySQL, no un motor, servidor ni proveedor de hosting.
- **Servidor de datos:** existe un servidor de desarrollo en Azure Database for MySQL (servidor flexible, MySQL 8.4), con la base `floorplan`. El acceso público exige TLS 1.2 y el firewall autoriza solo rangos de IP. El servidor consume el crédito de Azure for Students mientras esté encendido. No escribas en código, documentación ni ejemplos el nombre real del servidor, los rangos de IP ni credenciales.
- **Modelo y migraciones:** el esquema (`apps/api/prisma/schema.prisma`) contiene `User`, `Project`, `Plan` y `ShareLink`. Las migraciones `20261110120000_init_users_projects` y `20261117120000_add_share_links` están versionadas en `apps/api/prisma/migrations/`. Solo FSUni modifica el esquema Prisma y las migraciones; la web nunca modifica archivos, modelos ni migraciones Prisma.
- **API:** usa Azure Functions v4 con Prisma y existe la autenticación (registro, inicio y cierre de sesión y sesión actual), el CRUD de proyectos y planos y CORS con lista explícita de orígenes. Consulta `docs/api.md` y el código antes de usar una ruta; no inventes endpoints, campos ni códigos.
- **Persistencia web:** la API autenticada es el repositorio normal para crear, listar, abrir, renombrar, duplicar, eliminar proyectos y guardar planos. `ProjectContext` conserva el plano, el historial y el estado de guardado; `localStorage` queda limitado a importar proyectos de versiones previas y al modo local de desarrollo. El despliegue se verificó el 18-11-2026. No afirmes una integración punta a punta ejecutada si no la has ejecutado tú en esta sesión o si no consta como verificada en `docs/bitacora-decisiones.md`.
- **Producto:** Floorplan Studio se orienta a inmobiliarias. Un comprador remoto debe poder abrir un enlace público de solo lectura y recorrer la propiedad principalmente desde el celular, en una experiencia 3D clara y táctil. La edición de muros se conserva como herramienta avanzada de autoría para casos no estándar, ampliaciones y ajustes especiales. Las tipologías nuevas parten desde plantillas inmobiliarias, no desde un lienzo vacío sin guía.
- **Hoja de ruta:** el modo calco y un segundo piso real con niveles conectados siguen como trabajo futuro. No los combines con el editor 2D ni con el modelo actual hasta que exista una decisión adicional y una implementación verificable. Los enlaces públicos compartibles ya están implementados como una funcionalidad separada del editor, con contrato propio en `docs/api.md`; no los mezcles con el estado editable.
- El alta manual de muebles está pausada (`manualFurniture: false`). El reconocimiento desde foto debe seguir funcionando.
- Nombres de documentos: `README.md` (raíz) es el README general de la app y `db/README-DB.md` es el de la base de datos.

## Reglas de oro del dominio

1. **Metros en el modelo, píxeles en el lienzo.** Las coordenadas y dimensiones persistentes del plano se expresan en metros. Konva representa esos valores en píxeles: toda conversión debe respetar la escala y el desplazamiento vigentes del escenario. No compares ni mezcles directamente píxeles y metros.
2. **Centro del mueble.** La posición de un mueble representa su centro en planta. Las coordenadas `x, z` del mundo 3D deben corresponder al mismo centro que se representa en 2D.
3. **Habitaciones y muros son entidades distintas.** `Room.outline` describe el límite de una habitación; `walls` contiene los segmentos físicos editables, registrados una sola vez. Un muro puede asociarse a cero habitaciones (abierto), una (exterior) o dos (compartido). No dupliques muros compartidos ni derives toda la geometría física de un único polígono.
4. **Capas 2D separadas.** Mantén diferenciados los rellenos de habitaciones, los muebles y los muros. No cambies el orden ni mezcles responsabilidades de las capas de Konva sin revisar selección, arrastre y renderizado.
5. **Sincronización 2D/3D.** Ambas vistas representan el mismo plano compartido; toda edición persistente debe actualizar ese modelo, no una copia específica de una pantalla.

## Estado, historial y guardado

- `ProjectContext` es la fuente de verdad para el plano editable, sus elementos, el historial y el estado de guardado.
- No guardes en estado local de componentes datos persistentes de habitaciones, muros, muebles, colores, bloqueos ni altura de muros. El estado local sí puede usarse para interacciones transitorias, como selección, hover, modal o un trazo aún no confirmado.
- Usa las operaciones existentes del contexto y de `packages/shared`; evita mutar el plano directamente desde componentes.
- Deshacer/rehacer es compartido entre 2D y 3D. Agrupa un gesto continuo —por ejemplo, un arrastre— en una sola entrada de historial. Una nueva escritura después de deshacer debe invalidar la pila de rehacer.
- El estado de guardado de la web solo pasa a «Guardado» tras una respuesta exitosa de la API; los errores conservan el plano en memoria y permiten reintentar. El backend limita los cuerpos JSON a 1 000 000 de caracteres; la web controla los planos antes de enviar. El modelo API no expone un campo de nivel separado: la web infiere «Piso N» del nombre y no añade campos al esquema.
- La conexión debe usar MySQL mediante Prisma. Mantén `DATABASE_URL` fuera del código y de los archivos versionados; utiliza variables de entorno y archivos de configuración local ignorados por Git (`apps/api/.env` y `apps/api/local.settings.json`). Para el servidor de Azure la cadena debe incluir el parámetro de TLS descrito en `db/README-DB.md`. `.env.example` contiene únicamente un ejemplo ficticio, nunca credenciales reales.
- Solo FSUni modifica el esquema Prisma canónico (`apps/api/prisma/schema.prisma`), las migraciones versionadas y el DDL sincronizado en `db/init.sql`. La web nunca modifica archivos, modelos ni migraciones Prisma. Cualquier cambio de persistencia requiere coordinación previa y una migración aplicada y verificada contra una base de desarrollo autorizada antes de documentarla como aplicada.
- DataGrip es un cliente para conectarse e inspeccionar MySQL; no es un servidor ni un requisito de ejecución de la aplicación. Los cambios hechos desde DataGrip no quedan versionados; deben expresarse en `schema.prisma` y aplicarse con migraciones.
- El visor público de solo lectura es independiente del estado editable: no usa `ProjectContext` como fuente persistente, no ofrece historial, autosave, selección ni arrastre. No escribe ni lee datos del plano, preferencias ni enlaces en `localStorage`. Puede compartir geometría pura y componentes de visualización reutilizables, pero no activa mutaciones del editor ni flujos de autenticación privada.
- El control táctil del recorrido público debe implementarse como componente reutilizable, usable desde celular y con gestos claros de rotación, acercamiento y movimiento cuando el flujo 3D lo permita. Debe mantenerse separado de los controles de edición y no puede guardar preferencias ni estado del plano en `localStorage`.
- El enlace público se obtiene desde la API mediante el contrato correspondiente y se usa solo para abrir el visor. Nunca se genera, persiste ni reutiliza desde `localStorage`; no entregues datos privados ni un plano editable por una ruta pública. Consulta primero `docs/api.md` antes de implementar o usar el contrato de enlaces.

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
- **Estado del reconocimiento.** El análisis con Gemini quedó desactivado por configuración (`PHOTO_ANALYSIS_ENABLED=false`) tras la prueba del 22-11-2026 (2 de 5 muestras utilizables, errores 5xx y tiempos de 33 a 35 s). La versión entregada usa COCO-SSD en el navegador y la foto no sale del dispositivo. No reactives Gemini, ni cambies su modelo, sin autorización y sin repetir la prueba. Las categorías `ventana`, `puerta` y `modulo-cocina` solo las propone Gemini.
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
6. Para cambios de persistencia, valida el contrato API, la validación de datos, el acceso Prisma, la migración MySQL, el aislamiento entre usuarios, los códigos de estado y el manejo de errores. Nunca escribas secretos en código, logs, ejemplos ni Markdown, y no imprimas los valores de la configuración de la Function App en terminales ni chats: si ocurre, esa credencial se rota. Usa consultas Prisma parametrizadas; no construyas SQL concatenando entradas del usuario.
7. Actualiza `docs/bitacora-decisiones.md` cuando cambie una decisión técnica o una regla del sistema. Registra el uso de IA en `docs/uso-ia.md` cuando corresponda y distingue la verificación ejecutada de la reportada. Mantén al día los documentos que tu cambio deja desactualizados: `README.md`, `db/README-DB.md`, `docs/api.md`, `docs/diagrama-arquitectura.md`, `docs/instalacion-portatil.md`, el manual y la documentación final. No toques `docs/historico/`: conserva documentos de hitos anteriores sin cambios.
8. Termina con un resumen breve de los cambios, las verificaciones y las limitaciones que sigan pendientes.

## Puntos abiertos a verificar

- **Sesión y cookies.** El diseño original pedía una cookie firmada y encriptada; la implementación actual usa un JWT en cookie HttpOnly. Un JWT estándar va firmado, no encriptado. Revisa la implementación y documenta en la bitácora si cumple el requisito o si es una diferencia aceptada.
- **Fotos de muebles.** Azure Blob Storage **no se implementó**. Las fotos de referencia y los recortes viajan incrustados como imagen dentro de `plan.data` (límite de 1 MB) y quien tenga un enlace compartido las puede ver. Cualquier cambio requiere coordinación con FSUni y un contrato nuevo en `docs/api.md`.
- **Visor público compartible.** Ya está implementado y verificado: contrato en `docs/api.md`, ruta pública `/ver/:token` con cliente sin cookies y vista 3D de solo lectura; sigue siendo una integración separada del editor. La verificación del 19-11-2026 con un plano real quedó registrada en `docs/bitacora-decisiones.md`. La prueba en un celular físico solo se da por hecha cuando queda registrada en `docs/bitacora-decisiones.md` con modelo, red y resultado.
- **Despliegue y entregables:** el despliegue de API y web quedó verificado el 18-11-2026 y la suite HTTP versionada en `scripts/api-smoke.ps1` pasa 56/56. Siguen pendientes la colección exportada de pruebas de API y el documento técnico del Hito 2. No los presentes como completados sin evidencia ejecutada y registrada.

## Entrega del Hito 3

- **Entregables:** producto publicado en `https://delightful-plant-05955d71e.4.azurestaticapps.net`, repositorio, `docs/documentacion-final.pdf`, manual de uso e instalación, video promocional de hasta 2 minutos, anexo de uso de IA (`docs/uso-ia.md`) y análisis de datos personales (Ley 21.719) dentro de la documentación final.
- **Congelamiento:** último despliegue el 23-11-2026; después solo se despliega ante una emergencia avisada. Al terminar se crea la etiqueta `hito-3` sobre el commit entregado y se comprueba que coincide con lo desplegado.
- **Declaraciones:** distingue siempre lo verificado (comando, fecha y resultado real) de lo reportado o supuesto. No afirmes como hecho lo que figura como pendiente en el README o en la bitácora.
- **Datos:** usa solo datos ficticios en pruebas, ejemplos y demostraciones; no subas datos personales reales ni credenciales al repositorio.