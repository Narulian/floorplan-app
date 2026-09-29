# Bitácora de decisiones

## 2026-09-29 — Estructura inicial del monorepo

- **Decisión:** mantener pnpm y organizar web, API y móvil en `apps/`, con tipos comunes en `packages/shared/`.
- **Alternativas evaluadas:** repositorios separados por plataforma; npm como gestor de paquetes.
- **Motivo:** un único historial facilita la entrega académica y pnpm comparte dependencias sin cambiar el stack ya iniciado.
- **Resultado o incidencia:** el prototipo inicial estaba dentro de una carpeta anidada. Se reubicaron `apps/`, `db/` y `docs/` a la raíz GitHub, preservando sus archivos.
- **Pendiente:** crear PostgreSQL en Azure y agregar los enlaces reales de documentos y demostración.

## 2026-09-29 — Prototipo navegable de editores 2D y 3D

- **Decisión:** usar `react-router-dom` para separar onboarding, editor 2D y editor 3D; compartir el plano y el mobiliario entre editores mediante React Context.
- **Alternativas evaluadas:** mantener la demo 3D en el punto de entrada; duplicar el estado de ejemplo por pantalla. Se eligieron pantallas independientes y estado compartido en memoria para que los cambios del plano se reflejen en la vista 3D durante la sesión.
- **Decisión:** construir el lienzo 2D con `react-konva` y ajustar cada segmento a incrementos de 45° (incluidos 0°, 45° y 90°). Cerrar el perímetro haciendo clic a menos de 0,25 m del primer vértice cuando hay al menos tres vértices.
- **Motivo:** el ajuste da una dirección predecible a cada muro y el cierre por proximidad hace posible completar un contorno sin depender de un botón aparte. Las medidas de los segmentos y el área se calculan a partir de los vértices en metros.
- **Decisión:** conservar `react-three-fiber` y `drei` para la escena 3D. Generar un tramo de muro por segmento del perímetro como caja de 2,5 m de alto y 0,14 m de espesor (alto parametrizable en el componente); ofrecer cámara orbital y controles en primera persona.
- **Alternativas evaluadas:** añadir geometrías/activos externos para muebles en el prototipo. Se mantuvieron muebles de ejemplo como cajas para evitar activos adicionales y habilitar selección y edición de color, nota y foto.
- **Resultado o incidencia:** se implementaron tres pantallas navegables, datos de ejemplo y visualización compartida 2D/3D. La compilación de producción y las comprobaciones funcionales en navegador finalizaron correctamente. Vite conserva una advertencia no bloqueante de tamaño del bundle 3D.
- **Alcance y limitación:** los datos viven en estado React durante la sesión; el botón Guardar solo actualiza el indicador de estado. No hay persistencia en backend ni almacenamiento permanente de imágenes en esta fase.
- **Herramientas:** los cambios de código de esta implementación se realizaron con GitHub Copilot en Visual Studio Code.
