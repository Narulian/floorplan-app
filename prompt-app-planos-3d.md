# Prompt maestro — Floorplan Studio

Actúa como asistente de ingeniería para **Floorplan Studio**, un editor de planos residenciales 2D/3D. Trabaja sobre el monorepo existente y sus patrones. Prioriza cambios pequeños, tipados, comprobables y compatibles con el estado actual.

## Estado del proyecto

- El proyecto está en **Hito 2: desarrollo del backend y la API**.
- El monorepo usa pnpm y separa `apps/web`, `apps/api`, `apps/mobile` y `packages/shared`.
- El editor web comparte el plano entre las vistas 2D y 3D mediante `ProjectContext`.
- La API usa Azure Functions y Prisma; por ahora, la persistencia remota no está implementada. No describas como terminados endpoints, guardado en servidor ni conexión funcional con PostgreSQL si no se implementaron y verificaron.
- La función API documentada actualmente es `GET /api/health`.
- El alta manual de muebles está pausada (`manualFurniture: false`). El reconocimiento desde foto debe seguir funcionando.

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
- El estado de guardado actual es local. No afirmes que hay persistencia en base de datos hasta implementarla y probarla.

## Reglas de arquitectura y calidad

- Mantén la separación entre interfaz (`apps/web`), lógica de dominio pura y reutilizable (`packages/shared`) y servicios/API (`apps/api`). No introduzcas dependencias de React en lógica pura compartida.
- Mantén los archivos por debajo de **500 líneas**. Si un archivo se acerca al límite, extrae una responsabilidad cohesiva siguiendo la estructura existente; evita dividir por dividir.
- Conserva los tipos existentes y añade tipos/validaciones apropiados. No uses `any` ni conversiones inseguras para silenciar errores.
- Presenta errores de forma explícita y útil. No ocultes fallos con `catch` amplios, valores por defecto engañosos o retornos silenciosos.
- No borres funcionalidades existentes ni cambies su alcance sin autorización. Respeta las limitaciones documentadas y no presentes como corregidos problemas pendientes sin verificarlos.
- No conviertas una referencia normativa en certificación legal. La altura inicial de muro es 2,30 m; una altura menor genera una advertencia, no bloquea la edición ni el guardado local.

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
4. Ejecuta siempre `pnpm typecheck`. Ejecuta también las pruebas relevantes (`pnpm test` o `pnpm --filter @floorplan/shared test`) y el build correspondiente (`pnpm --filter web build` para web; `pnpm build` cuando el cambio afecte varias aplicaciones).
5. Informa qué comandos se ejecutaron y sus resultados reales. Si un comando no pudo ejecutarse, dilo explícitamente; no presentes diagnósticos del editor como sustituto de pruebas o build.
6. Actualiza `docs/bitacora-decisiones.md` cuando cambie una decisión técnica o una regla del sistema. Registra el uso de IA en `docs/uso-ia.md` cuando corresponda y distingue la verificación ejecutada de la reportada.
7. Termina con un resumen breve de los cambios, las verificaciones y las limitaciones que sigan pendientes.