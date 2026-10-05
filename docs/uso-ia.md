# Registro de uso de IA

## Fase 0 — 2026-09-29

- **Herramienta:** GitHub Copilot.
- **Solicitud:** preparar el monorepo pnpm para la app web de planos, Azure Functions/Prisma, app Expo y tipos compartidos; actualizar documentación inicial.
- **Generado o ajustado:** configuración de workspace, scaffold de Expo y `packages/shared`; reubicación del scaffold web/API existente; README, `.gitignore`, `.env.example`, bitácora y este registro.
- **Verificación:** pendiente ejecutar instalación, typecheck y build desde la raíz del repositorio.
- **Revisión del integrante:** Narulian debe revisar y poder explicar los archivos antes de incorporarlos a la entrega.

## Hito 1 — 2026-09-29

- **Herramienta:** GitHub Copilot en Visual Studio Code.
- **Solicitud:** convertir la demo web inicial en un prototipo navegable con onboarding, editores 2D y 3D, datos de ejemplo, documentación actualizada y licencias aclaradas.
- **Generado o ajustado:** rutas con `react-router-dom`; contexto React para compartir los datos de habitación y mobiliario; lienzo 2D con `react-konva`; escena 3D con `react-three-fiber` y `drei`; onboarding; cotas, medidas y superficie; componentes reutilizables; controles de cámara y panel de detalles del mobiliario.
- **Decisiones técnicas documentadas:** snapping de los segmentos a incrementos de 45° y cierre del polígono por proximidad al primer vértice; generación de una caja de muro por segmento del contorno con altura de ejemplo de 2,5 m. La justificación y los límites se registran en la [bitácora de decisiones](./bitacora-decisiones.md).
- **Verificación:** `pnpm --filter web build` pasó, incluidos el chequeo de TypeScript y la compilación Vite; se verificaron manualmente en el navegador el onboarding y las rutas, el cálculo de área y longitudes al dibujar un recinto, y la selección de muebles para abrir su panel de detalle. Vite mostró una advertencia no bloqueante por el tamaño del bundle 3D; no se observaron errores de JavaScript en las comprobaciones del navegador.
- **Licencias:** el paquete del proyecto declara `UNLICENSED`. Las dependencias principales verificadas —React, React DOM, React Router DOM, Konva, react-konva, Three.js, `@react-three/fiber` y `@react-three/drei`— declaran MIT; se deben respetar también los avisos y licencias de sus dependencias transitivas y recursos de terceros.
- **Revisión del integrante:** revisar la documentación y confirmar que las decisiones y limitaciones reflejen el alcance académico acordado.

## Continuación del Hito 1 — 2026-10-04 y 2026-10-05

- **Herramienta:** GitHub Copilot en Visual Studio Code.
- **Solicitudes:** ampliar el prototipo de una habitación a un piso de varias habitaciones; permitir editar, dividir y fusionar recintos mediante muros; añadir selección, bloqueo, deshacer y atajos; permitir reposicionar muebles; corregir la fusión de habitaciones; y mantener integridad al editar elementos bloqueados o muebles superpuestos.
- **Generado o ajustado:** modelo compartido de piso, habitaciones, muros y muebles; datos de ejemplo; operaciones del editor 2D; interacción de arrastre en 3D; reglas de bloqueo y solapamiento; bitácora de decisiones y mapa del producto.
- **Verificación registrada:** se ejecutaron builds/typechecks y comprobaciones de formato en distintas etapas. Durante una reproducción autorizada en navegador se identificó que contornos con vértices duplicados podían impedir fusionar recintos. En cambios posteriores el usuario pidió expresamente no ejecutar tests; el typecheck fue ejecutado y pasó para los cambios indicados en esas solicitudes. No se declara validación visual completa de todas las reglas.
- **Revisión del integrante:** Narulian debe revisar las decisiones, el código y las limitaciones, y confirmar que los registros representen fielmente el trabajo asistido por IA antes de la entrega.

Este archivo registra las solicitudes y los cambios reflejados en la bitácora disponible; no sustituye cualquier declaración adicional por sesión que exija la política de integridad académica del curso.
