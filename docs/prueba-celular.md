# Prueba del visor compartido en un celular físico

Objetivo: comprobar que un comprador pueda abrir un enlace público `/ver/:token` **sin iniciar sesión** y recorrer el plano en 3D desde un teléfono real. Esta prueba la ejecuta el estudiante: el entorno de desarrollo no tiene un dispositivo físico y la verificación previa en navegador headless de escritorio no la sustituye.

Sitio desplegado: `https://delightful-plant-05955d71e.4.azurestaticapps.net`

## Preparación (en la computadora)

1. Inicia sesión en el sitio desplegado.
2. Abre un proyecto que tenga al menos una habitación y un mueble. Si no hay uno, crea un proyecto de prueba desde **Inicio → Nuevo proyecto** o desde una plantilla.
3. Pulsa **Compartir** (disponible en Inicio y en los editores 2D y 3D) y luego **Crear enlace**. Si ya existe un enlace activo, usa ese.
4. Copia la URL generada. Debe tener la forma `https://delightful-plant-05955d71e.4.azurestaticapps.net/ver/<token>`.
5. Envía esa URL al celular (mensaje, correo o nota) y ten a mano el modal de **Compartir** para revocar el enlace al terminar si fue creado solo para la prueba.

> No pegues tokens reales en el repositorio, en capturas públicas ni en estos documentos. El token se muestra una sola vez al crear el enlace.

## Ejecución (en el celular)

1. Abre la URL en el navegador del teléfono (Chrome, Safari o Edge actualizado). Para simular a un visitante nuevo, usa una ventana de incógnito/privada o un perfil sin cookies de la app.
2. **Carga:** debe aparecer el nombre de la propiedad y la escena 3D. No debe redirigir a `/login` ni mostrar un error.
3. **Modo Orbital** (botón *Orbital*): pellizca para acercar y alejar; arrastra con un dedo para girar la cámara.
4. **Primera persona** (botón *Primera persona*): debe aparecer el joystick y el aviso «Joystick: moverse · Arrastra: mirar».
   - Mueve con el joystick en la esquina inferior.
   - Arrastra con otro dedo sobre la escena para mirar alrededor.
   - Comprueba que la cámara mantiene la altura de los ojos y no atraviesa los muros.
   - Pulsa **Volver al inicio** para regresar al punto de partida.
5. **Etiquetas:** pulsa *Etiquetas ocultas* / *Etiquetas visibles* y comprueba que el nombre de las habitaciones aparece y desaparece.
6. **Señal de error:** comprueba que no haya mensajes de «enlace no disponible», «sin conexión» ni pantallas en blanco.
7. **Opcional:** gira el teléfono a horizontal y repite los pasos 3 a 6.
8. Si el enlace era solo de prueba, vuelve a la computadora y pulsa **Revocar** en el modal de **Compartir**.

## Registro del resultado

Anota lo siguiente en el entregable o en el canal que indique el docente:

- Modelo del teléfono, sistema operativo y versión.
- Navegador y versión.
- Fecha y hora de la prueba.
- URL probada **sin el token completo** (basta con `/ver/…` y los últimos 4 caracteres, o la etiqueta «enlace válido»).
- Resultado de cada comprobación: carga, Orbital, Primera persona, joystick, arrastre para mirar, etiquetas y rotación.
- Si hubo un fallo: mensaje exacto, paso en que ocurrió y captura de pantalla.

Estado previo real: el 19-11-2026 se verificó por HTTP (`200` con `no-store`) y en navegador headless de escritorio que el enlace válido muestra el nombre de la propiedad y el lienzo 3D sin errores de consola. **Queda pendiente únicamente esta prueba en dispositivo físico.**
