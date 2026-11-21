# Mapa del producto — Floorplan Studio

![Mapa del producto de Floorplan Studio](./mapa-producto.png)

*Figura 1. Mapa del producto: pantallas, puntos de partida y relación entre los editores 2D y 3D.*

## Propuesta de valor

Floorplan Studio ayuda a diseñadores de interiores y corredores de propiedades a armar en minutos el plano de un espacio, editable en 2D y navegable en 3D, sin escáneres ni conocimientos de dibujo técnico, para evaluar distribuciones y comunicarlas con confianza a sus clientes.

## Personas objetivo

| Persona | Necesidad principal | Cómo la resuelve la app |
|---|---|---|
| Diseñador de interiores (cliente principal, hipótesis de partida) | Evaluar espacio y distribución antes de proponer una remodelación | Arma un piso con varias habitaciones, coloca muebles de referencia, les asigna color y notas, y lo revisa en 3D |
| Corredor de propiedades (segundo segmento) | Comunicar la distribución y las dimensiones de una vivienda | Revisa un piso con múltiples ambientes, sus medidas y una representación 3D |

La elección del cliente principal se confirmará con las entrevistas y pruebas con usuarios (ver `docs/plan-validacion-usuarios.md`).

## Recorrido del usuario

```mermaid
flowchart TB
    A["Home"] --> B["Tutorial<br/>página provisoria"]
    A --> C["Empezar"]
    C --> D["Generar desde<br/>una imagen"]
    C --> E["Canvas en blanco"]
    C --> F["Plano de ejemplo<br/>(enlace de demo)"]
    D --> G["Detección y revisión<br/>de muebles"]
    G --> H["Vista 3D"]
    E --> I["Editor 2D"]
    F --> I
    I <--> H
    H --> L["Detalle del mueble<br/>color, nota y foto"]
```

## Pantallas del prototipo

1. **Home** — presenta las dos entradas principales: Tutorial y Empezar.
2. **Tutorial** — página provisoria con acceso para volver a Home; su contenido se escribirá cuando la aplicación esté terminada.
3. **Empezar** — permite generar a partir de una imagen (con detección y revisión de muebles) o abrir un canvas en blanco. El plano de ejemplo queda como enlace secundario de demo. Si una opción reemplaza habitaciones o muros existentes, se pide confirmación.
4. **Editor 2D** — el canvas en blanco abre con el modo de dibujo activo; también se puede cargar el piso de demo (living, cocina, dormitorio y baño). Cada habitación tiene un contorno y muebles asociados, y los muros se representan una vez y pueden ser exteriores, compartidos o segmentos abiertos. Muestra el largo de los muros y las superficies, permite seleccionar y eliminar muros y recintos, y dibujar muros con ajuste angular en incrementos de 45° y a esquinas o muros cercanos. Un trazo cerrado puede dividir un recinto, y los muros abiertos no crean habitaciones por sí solos. Al quitar un muro compartido se fusionan los recintos que ya no tienen un muro entre ellos, conservando el de mayor superficie cuando hay varias fusiones posibles.
5. **Vista 3D** — extruye los muros y muestra los muebles como geometrías de referencia. Permite alternar cámara orbital y primera persona, arrastrar muebles dentro de los límites de su habitación y abrir un panel para editar su color, nota y foto. Si se suelta un mueble sobre otro de la misma habitación, vuelve a su posición anterior. Muestra etiquetas con el nombre y el tipo de cada habitación, que se pueden ocultar.
6. **Clasificación de habitaciones** — el tipo de recinto (por ejemplo baño o dormitorio) se deduce de los muebles que contiene y se muestra en el panel de detalle de la habitación y en las etiquetas 3D.
7. **Modos y bloqueo** — en el editor 2D, Q selecciona y W activa el dibujo de muro; Enter confirma y Escape cancela el trazo en curso. E bloquea o desbloquea el muro seleccionado. Los elementos bloqueados no se pueden mover ni eliminar. Un muro bloqueado puede recibir la unión de un muro nuevo, pero no se fragmenta para conectarlo. Los atajos no se activan mientras el foco está en un campo de texto.

Las vistas comparten el estado del plano y el historial en memoria mediante `ProjectContext`. La web usa la API autenticada para la persistencia normal de proyectos y planos, con autosave confirmado por el servidor. `localStorage` queda como fuente de proyectos antiguos para importar y como repositorio del modo de prueba de desarrollo. El flujo completo (registro, creación, autoguardado, recarga y aislamiento entre cuentas) se verificó en navegador el 17-11-2026 contra la API en ejecución.

## Alcance por hito

| Hito | Qué entra | Qué NO entra todavía |
|---|---|---|
| Hito 1 | Prototipo navegable con datos de ejemplo, piso con varias habitaciones, editores 2D y 3D, operaciones de muros y recintos, detección de muebles desde foto, documentación de producto y arquitectura | Backend conectado, base de datos persistente, autenticación y despliegue de producción |
| Hito 2 | Backend con CRUD real, modelo de datos, autenticación y persistencia en MySQL | Integración de producción con todos los clientes |
| Hito 3 | Web integrada con la API y la base de datos (flujo principal completo y persistente), despliegue, manual y video; cliente móvil si el tiempo lo permite | Cobro real y reconstrucción de la geometría desde fotografías |

## Fuera de alcance (por ahora)

- **Medición automática con el celular** — no está conectada; el prototipo trabaja con datos de ejemplo y trazado manual.
- **Verificación de persistencia remota desde la web** — Se recorrió en navegador el CRUD, el autoguardado y el aislamiento entre cuentas contra una API activa, y se repitió la suite de 56 comprobaciones contra el dominio desplegado el 18-11-2026. No queda pendiente repetirla tras el despliegue.
- **Cobro real** — el modelo de negocio (suscripción con plan gratuito) se diseña y se justifica en la propuesta, pero no se implementa durante el semestre.
- **Reconstrucción de la geometría desde fotografías** — la foto identifica muebles, pero no entrega medidas ni posiciones; estimar la geometría exige profundidad calibrada y queda como posibilidad posterior.
- **AR y LiDAR** — no forman parte del prototipo.

## Entregables visuales

- Mapa del producto: `docs/mapa-producto.png` (pendiente de exportar desde esta página).
- Diagrama de arquitectura: `docs/diagrama-arquitectura.png` (pendiente de exportar).
- Video de demostración: pendiente de realizar.
- Prueba del visor en celular físico: pendiente de ejecutar; procedimiento en `docs/prueba-celular.md`.
