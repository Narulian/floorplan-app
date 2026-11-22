# Ficha técnica del backend — Hito 3

> Fecha: **22-11-2026**. Estado: código congelado a las 18:00 del 22-11-2026; último deploy previsto el 23-11-2026 a las 20:00.
> Este documento solo registra hechos verificados o decisiones explícitas. No contiene credenciales, tokens ni secretos.

## Datos personales y cuenta de demostración

| Campo | Valor |
|---|---|
| Nombre | Fernando Sandoval |
| Correo institucional | fernando.sandoval@mayor.cl |
| Cuenta demo | **Pendiente de acordar con FSUni antes del martes 24-11-2026.** No crear otra cuenta con fines de prueba. |
| Usuarios de prueba | Quedan cuentas `@fsuni.test` de smokes anteriores. La limpieza está pendiente porque el firewall de MySQL rechaza la IP actual; ejecutar `apps/api/scripts/cleanup-test-users.mjs` desde una IP autorizada. |

La sesión se identifica con la cookie `fp_session`, JWT HS256 con `HttpOnly`, `SameSite=Lax`, `Path=/`, 7 días de vigencia y `Secure` en Azure. El cliente no lee el token. `POST /api/v1/auth/logout` borra la cookie, pero no revoca un token copiado: es una limitación conocida y no se agregó un endpoint nuevo durante el congelamiento.

Las credenciales se guardan como hash bcrypt de 12 rondas en `User.passwordHash`; la API nunca devuelve ese campo. `DATABASE_URL` y `SESSION_SECRET` viven solo en la Function App y en archivos locales ignorados por Git. En el repositorio aparecen únicamente nombres de variables y valores ficticios (`USER`, `PASSWORD`, `CONTRASEÑA`, `replace-with-...`). El 22-11-2026 se revisaron el árbol y el historial buscando patrones de claves reales: no aparecieron.

Sobre la rotación por los valores de app settings impresos sin querer en una comprobación anterior, FSUni **reportó el 22-11-2026** que `GEMINI_API_KEY` **ya fue rotada**. El estado de `SESSION_SECRET`, `DATABASE_URL` y `AzureWebJobsStorage` quedó **desconocido / sin confirmar**; FSUni debe verificarlo en Azure. No se piden ni se registran valores nuevos en este documento.

## Medidas y decisiones de la base de datos

- Motor: **MySQL 8.4** en Azure Database for MySQL, servidor flexible, B1ms (1 vCPU, 2 GiB), 20 GiB, región Chile Central, respaldos de 7 días, sin alta disponibilidad, TLS 1.2 obligatorio y firewall por IP.
- Se eligió MySQL por experiencia previa del equipo, no PostgreSQL como decía la propuesta del Hito 1. El cambio está en la bitácora del 10-11-2026 y en la tabla de trazabilidad del documento técnico del Hito 2.
- Base `floorplan`, `utf8mb4` / `utf8mb4_unicode_ci`. En Azure los nombres de tabla aparecen en minúsculas por `lower_case_table_names = 1`.
- Modelo: `User`, `Project`, `Plan` (JSON en `data`) y `ShareLink`. Prisma es el ORM; `db/init.sql` y las migraciones son el mismo esquema mandando las migraciones.
- Relaciones `ON DELETE CASCADE`: borrar usuario borra proyectos; borrar proyecto borra planos y enlaces compartidos. **No hace falta un endpoint nuevo para el borrado en cascada**: `DELETE /api/v1/projects/{projectId}` y `DELETE /api/v1/plans/{planId}` ya lo ejercen.
- `ShareLink` guarda `SHA-256(token)` en hexadecimal, nunca el token en claro. La revocación y la caducidad son lógicas (`revokedAt`, `expiresAt`).
- Aislamiento: cada consulta filtra por `userId` de la sesión; un recurso ajeno responde `404`, no `403`, para no revelar su existencia.
- Migraciones aplicadas en Azure: inicial el 12-11-2026 y `ShareLink` el 17-11-2026 tras respaldo. No ejecutar `db/init.sql` sobre una base ya migrada.

## Arquitectura en capas

1. **Web (Static Web App, plan Standard).** React/Vite. Sirve el editor 2D/3D y el visor público `/ver/:token`; `staticwebapp.config.json` redirige las rutas SPA al `index.html`.
2. **Mismo origen.** El SWA sirve la web y proxya `/api/*` a la Function App vinculada. No hay CORS en producción ni cookie de terceros. Las peticiones directas a `floorplan-api-fsuni.azurewebsites.net` devuelven `400` por la autenticación "Azure Static Web Apps (Linked)".
3. **API (Azure Functions v4, Node/TypeScript, Linux, Node 22, plan Consumption, `westus2`).** `apps/api/src/functions/*` son los triggers HTTP; `src/lib` concentra sesión, CORS y respuestas; `src/services` contiene la lógica de negocio. El build remoto de Oryx ejecuta `postinstall: prisma generate`; sin ese hook `tsc` falla porque falta el cliente Prisma de Linux.
4. **Datos.** La capa de acceso usa Prisma con `DATABASE_URL`. Los servicios reciben el `userId` de la sesión; los controladores no consultan Prisma directamente.
5. **Análisis de fotos.** El navegador reduce la imagen y quita EXIF antes de enviarla. `POST /api/v1/photo-analysis` exige sesión, lee `GEMINI_API_KEY` desde la Function App, envía la imagen al proveedor y normaliza la respuesta con el paquete compartido. El código propio valida recuadros, categorías y posiciones antes de mostrar la revisión humana; la web aplica solo lo confirmado en un único `commit`. No se guarda imagen ni resultado en la Function App ni en MySQL. Si falla el proveedor, la web usa COCO-SSD como respaldo. En el modo de prueba `VITE_AUTH_MODE=test` no se llama al proveedor.

La API expone 21 funciones y 19 rutas de negocio más `/api/health`: autenticación (4), proyectos (5), planos (5), enlaces compartidos (4) y análisis de fotos (1). El contrato completo está en `docs/api.md`; la colección de peticiones para la demo está en `apps/api/tests/`.

## Flujo del enlace compartido

1. El dueño, con sesión, pulsa *Compartir* en Inicio o en un editor. El modal llama `GET /api/v1/projects/{projectId}/share` para consultar el estado; la lectura nunca devuelve el token.
2. `POST /api/v1/projects/{projectId}/share` crea o regenera el enlace. Opcionalmente recibe `{ "expiresAt": "..." }` en ISO 8601 con zona horaria y futura; sin fecha, no caduca. Si ya había un enlace activo, se revoca antes de crear el nuevo. El token de 43 caracteres base64url (32 bytes aleatorios) se muestra **solo una vez** en esa respuesta.
3. La web compone `/ver/<token>` y lo copia. El token no se guarda en `localStorage` ni se imprime en consola.
4. El comprador abre la URL sin cuenta. `GET /api/v1/shared/<token>` valida el formato, busca el hash y devuelve el proyecto con el plano más reciente y `Cache-Control: no-store`. No expone correos, ids internos, hashes ni otros planos.
5. Token malformado → `400`; inexistente, revocado, vencido o proyecto sin planos → el mismo `404` con el mismo mensaje. `DELETE /api/v1/projects/{projectId}/share` revoca el enlace y es idempotente.
6. Si el dueño guarda cambios, el visitante los ve al recargar porque la lectura siempre toma el plano más reciente.

**Precaución:** si `plan.data` contiene fotos incrustadas como data URL, quien tenga el enlace podrá verlas. Para el martes 24 hay que dejar un enlace vigente y comprobarlo en el teléfono con el plano de la propiedad demo ya cargado.

## Problemas resueltos y estado de verificación

| Problema | Resolución | Evidencia ejecutada |
|---|---|---|
| El build local no generaba el cliente Prisma para Linux y la Function App no registraba funciones | Build remoto de Oryx desde carpeta temporal sin secretos, con `@floorplan/shared` precompilado como dependencia `file:` y `postinstall: prisma generate` | API `exit=0`, 21 funciones, `/api/health` → `200` (18-11 y 22-11-2026) |
| BOM UTF-8 en el `package.json` temporal del primer intento de deploy | Reescritura sin BOM y repetición del deploy | Segundo intento `exit=0` el 22-11-2026 |
| Cookie de sesión descartada en `localhost` cuando se apuntaba al backend desplegado | Proxy de Vite que elimina `Domain` y `Secure` solo en desarrollo; `iniciar-app.bat` detecta si hay API en `7071` y si no usa el backend desplegado | Registro, login y `/api/health` → `200` en `localhost:5173` |
| Sesión expirada en `/login` devolvía al mismo formulario tras iniciar sesión | Tratar `/login` y `/register` como destino inválido y volver a `/` | Navegador: login desde `/login` terminó en `/` con la sesión activa |
| Gemini devolvía `502` por JSON truncado (`MAX_TOKENS`) | Quitar `temperature`, subir `maxOutputTokens` a `8192`, filtrar partes de razonamiento y mejorar el prompt | Llamada directa a Gemini con la foto real: `200`/`STOP`, 6 objetos; `pnpm test` → 70/70 sobre el árbol integrado |
| La web no reconocía ventanas ni puertas | Backend y web publicados juntos el 22-11-2026 con categorías `ventana`, `puerta`, `modulo-cocina` y campo `pared` | Bundle remoto igual al local; `/api/health` → `200`; `POST /api/v1/photo-analysis` sin sesión → `401` |
| Muebles mal ubicados y sin orden en la foto | `nivel`, `profundidad` y `pared`, anclaje a muro, orden izquierda→derecha y capas separadas | Pruebas compartidas y verificación local; **revisión visual con Gemini desplegado pendiente** |

No se agregaron funciones nuevas durante el congelamiento. Fase 2 (huecos reales en muros, más categorías y ajustes finos de Gemini) queda como hoja de ruta.

## Resultado real de la prueba Gemini (22-11-2026)

Con sesión iniciada y las 2 fotos aportadas por FSUni se generaron 5 muestras: 4 recortes de `departamento estudio.jpg` y la foto `cocina.png`. No son 5 fotos independientes y **no hay foto real de baño**. Llamadas directas autenticadas a `POST /api/v1/photo-analysis`:

| Muestra | HTTP | Tiempo | Objetos, categorías y posiciones | Uso |
|---|---|---:|---|---|
| Cocina (recorte estudio) | 200 | 12,23 s | 6 objetos (`cama`, `puerta`, `mueble`, `puerta`, `mesa`, `encimera`) con `nivel`, `profundidad` y `pared`; etiquetas incongruentes con una cocina | Sí, con revisión |
| Living (recorte estudio) | 200 | 6,16 s | 0 objetos | No |
| Dormitorio (recorte estudio) | 200 | 10,59 s | 6 objetos (`cama`, `mueble`, `puerta`, `encimera`, `mesa`, `silla`) con posiciones válidas | Sí |
| Baño (recorte 48×207, no foto real) | 502 | 32,96 s | 0 objetos; «El proveedor de IA devolvió un JSON inválido» | No |
| Cocina aparte | 502 | 34,57 s | 0 objetos; «El proveedor de IA devolvió un JSON inválido» | No |

Además, el primer intento desde la interfaz con la muestra 1 devolvió `500` sin cuerpo tras 70,06 s y cayó a COCO. Resultado: **2/5 utilizables, con 5xx y tiempos fuera del límite**. No se conserva la beta: se desactiva con `PHOTO_ANALYSIS_ENABLED=false` y la web continúa con COCO-SSD mediante el fallback existente, sin error bloqueante.

Mejora diagnosticada el mismo día sin tocar la app: con el payload exacto, `gemini-3.1-flash-lite` devolvió JSON válido en **3,3–4,7 s** y 7–9 objetos con las fotos completas, frente a 19–43 s de `gemini-3.6-flash`. En 5 repeticiones, `3.1` tuvo 4/5 respuestas correctas y un `503`, mientras que `3.5` y el alias `latest` tuvieron 3/5 `503`. Se dejó `GEMINI_MODEL=gemini-3.1-flash-lite` en el ejemplo de configuración y se propone aplicarlo en Azure con el deploy del 23-11, junto con un timeout de 15 s y un reintento ante `503`. No se aplicó en producción para no reiniciar la Function App durante el congelamiento.

**Confirmación de FSUni (22-11-2026):** dejar Gemini desactivado para la demo del 24-11. Las pruebas continúan sin afectar al build entregado; la demostración usará COCO-SSD y la propiedad precargada/revisada.

## Verificación pendiente para el acta del martes 24

Estas acciones no se han ejecutado y no deben afirmarse como hechas:

1. ~~Prueba de Gemini con 5 fotos reales y decisión antes de las 16:00.~~ **Ejecutada el 22-11-2026**: solo 2/5 muestras utilizables, `500`/`502` y tiempos de 33-35 s; Gemini se desactiva por configuración. Detalle en la sección «Resultado real de la prueba Gemini» y en la bitácora. Sigue pendiente repetirla con 5 fotos independientes si FSUni las aporta, sin que eso retrase el cierre.
2. Borrado de cuentas `@fsuni.test` y creación de la única cuenta demo acordada, desde una IP autorizada en el firewall de MySQL.
3. Confirmar en Azure la rotación de `SESSION_SECRET`, `DATABASE_URL` y `AzureWebJobsStorage`; `GEMINI_API_KEY` ya fue rotada según reporte de FSUni del 22-11-2026. No mostrar valores.
4. Revisión del crédito de Azure for Students y del gasto diario; confirmar que MySQL, Function App y SWA siguen disponibles hasta el 04-12-2026. Intento del 22-11-2026: Azure CLI sí está autenticado y devolvió 86 filas de uso entre el 15-11 y el 22-11, pero sin costes ni fechas utilizables; el saldo de crédito requiere revisión en el portal.
5. Colección de peticiones y actualización final de `docs/api.md` y `db/README-DB.md` con el resultado del smoke posterior al último deploy del 23-11-2026 a las 20:00.
6. Ejecutar `scripts/api-smoke.ps1` contra `https://delightful-plant-05955d71e.4.azurestaticapps.net/api` y anotar el resultado real.
7. Crear la etiqueta `hito-3` sobre el commit final, verificar que coincide con lo desplegado y no hacer cambios la mañana del martes.
8. Prueba en clon limpio siguiendo solo `docs/instalacion-portatil.md` y `README.md`, reportando cada tropiezo aunque funcione a la primera.
9. Documento técnico del Hito 2: FSUni reportó el 22-11-2026 que **no ha sido entregado** y sigue pendiente.

Regla de cierre: avisar a FSUni con el resultado **real** de cada punto, sin usar “debería funcionar”.
