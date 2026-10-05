# Mapa del producto — Floorplan Studio

## Propuesta de valor

Crear y revisar un plano residencial desde un piso con varias habitaciones, dimensiones visibles, muros editables y una vista 3D navegable. El prototipo permite explorar la distribución y ubicar muebles a escala de referencia antes de conectar medición móvil, persistencia o servicios de producción.

## Personas objetivo

| Persona | Necesidad principal | Cómo la resuelve la app |
|---|---|---|
| Corredor de propiedades | Comunicar la distribución y dimensiones aproximadas de una vivienda | Revisa un piso con múltiples ambientes, sus medidas y una representación 3D |
| Diseñador de interiores | Evaluar espacio y distribución antes de proponer una remodelación | Revisa habitaciones relacionadas, coloca muebles de referencia y agrega notas a cada mueble |

## Recorrido del usuario (user journey)

```mermaid
flowchart LR
    A["Onboarding"] --> B["Abrir plano de ejemplo<br/>piso con living, cocina,<br/>dormitorio y baño"]
    B --> C["Editor 2D<br/>seleccionar y borrar muros,<br/>dibujar, dividir y fusionar recintos"]
    C --> D["Editor 3D<br/>vista orbital / primera persona,<br/>mover muebles en el plano"]
    D --> E["Detalle de mueble<br/>color, nota y foto"]
    E --> F["Guardar estado local<br/>en la interfaz"]
```

## Pantallas del prototipo

1. **Onboarding** — presenta la propuesta del producto y permite entrar a los editores.
2. **Editor 2D** — abre un piso de ejemplo de un nivel con living, cocina, dormitorio y baño. Cada habitación tiene un contorno y muebles asociados; los muros se representan una vez y pueden ser exteriores, compartidos o segmentos abiertos. El editor muestra medidas y superficies, permite seleccionar/eliminar muros y recintos y dibujar muros con snapping angular en incrementos de 45° y ajuste a esquinas o muros cercanos. Un trazo cerrado puede dividir un recinto; los muros abiertos no crean habitaciones por sí solos. Al quitar una pared compartida se intenta fusionar los recintos que ya no tienen un muro entre ellos, conservando el de mayor superficie cuando hay varias fusiones posibles.
3. **Vista 3D** — extruye los muros y muestra los muebles como geometrías de referencia. Permite alternar cámara orbital y primera persona, arrastrar muebles en el plano XZ dentro de los límites de su habitación y abrir un panel para editar su color, nota y foto. Si se suelta un mueble superpuesto a otro mueble de la misma habitación, vuelve a su posición anterior.
4. **Modos y bloqueo** — en el editor 2D, Q selecciona y W activa el dibujo de muro; Enter confirma y Escape cancela el trazo en curso. E bloquea o desbloquea el muro seleccionado. Los elementos bloqueados no se pueden mover ni eliminar. Un muro bloqueado puede recibir la unión de un muro nuevo, pero no se fragmenta para conectarlo. Los atajos no se activan mientras el foco está en un campo de texto.

Las vistas comparten el estado del plano en memoria mediante React Context. El botón Guardar solo actualiza el indicador local de la interfaz; todavía no hay persistencia remota ni backend conectado.

## Alcance por hito

| Hito | Qué entra | Qué NO entra todavía |
|---|---|---|
| Hito 1 | Prototipo navegable, datos de ejemplo de piso con varias habitaciones, editores 2D/3D, operaciones de muros y recintos, mobiliario de referencia, documentación de producto y arquitectura | Medición móvil real, backend conectado, base de datos persistente, autenticación y despliegue de producción |
| Hito 2 | Backend/API con CRUD real, modelo de datos y autenticación | Integración de producción con todos los clientes y aplicación móvil completa |
| Hito 3 | Integración web, móvil y backend; persistencia real y despliegue | Monetización y reconocimiento automático por foto |

## Fuera de alcance (por ahora)

- **Medición automática con el celular** — el prototipo actual abre datos de ejemplo; la medición manual asistida y la captura automática no están conectadas.
- **Persistencia remota** — Guardar no envía los cambios a una API o base de datos.
- **Monetización** — se prioriza validar la experiencia antes de definir el modelo de negocio.
- **Reconstrucción 3D desde fotografías** — se considera una posibilidad posterior a validar el MVP con usuarios.
- **AR/LiDAR** — no forma parte del prototipo actual.

## Entregables visuales

- Mapa de producto y arquitectura: ver los recursos disponibles en `docs/`.
- Video de demostración: pendiente de realizar.
