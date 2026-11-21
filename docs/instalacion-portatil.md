# Instalación portátil en Windows (PC sin permisos de administrador)

Esta guía deja Floorplan Studio funcionando en un computador de la universidad sin instalar nada como administrador. Hay dos caminos:

- **Camino A (recomendado):** doble clic en `iniciar-app.bat`. Detecta Node, habilita pnpm, instala las dependencias y abre la app web.
- **Camino B (manual):** terminal Git Bash dentro de VS Code, para trabajar con git y correr comandos a mano.

El backend (API y base de datos) tiene sus propios pasos en la sección 7. `iniciar-app.bat` sin argumentos levanta la web y elige el proxy `/api`: usa la API local si está escuchando en `localhost:7071`; si no, usa el backend desplegado. `iniciar-app.bat api` compila y levanta la API local; `iniciar-app.bat web-remoto` fuerza el backend desplegado y `iniciar-app.bat web-local` fuerza la API local. En cualquier caso puedes registrarte e iniciar sesión normalmente en `http://localhost:5173` (o el puerto que indique Vite). El proxy adapta la cookie de sesión para `localhost`, así que no necesitas HTTPS ni configurar dominios.

En esta guía, `<TU_USUARIO>` es tu usuario de Windows. No pongas tu nombre real ni tu correo en archivos que se suban al repositorio.

## 1. Qué descargar

Todo se descomprime o se instala en tu carpeta de usuario, sin permisos de administrador.

| Programa | Qué bajar | Dónde dejarlo |
|---|---|---|
| Node.js | El **ZIP** de Windows x64 de la versión LTS vigente desde [nodejs.org](https://nodejs.org/en/download). Ha funcionado con Node 24 y 26 | `C:\Users\<TU_USUARIO>\Downloads\node-v...-win-x64\` **o** `floorplan-app\tools\node-portable\` (ahí `node.exe` debe quedar directamente) |
| PortableGit | El paquete portátil de [Git for Windows](https://git-scm.com/download/win) | `C:\Users\<TU_USUARIO>\Downloads\PortableGit\` |
| Visual Studio Code | El **User Installer** desde [code.visualstudio.com](https://code.visualstudio.com/Download); evita el System Installer | Se instala solo en tu perfil |
| Azure Functions Core Tools v4 (solo para la API) | El **ZIP** de Windows x64 de la versión 4 desde la página oficial de lanzamientos de Azure Functions Core Tools | `floorplan-app\tools\azure-functions-core-tools\` (ahí debe quedar `func.exe`) |
| DataGrip (opcional) | Cliente gráfico de MySQL, con la licencia educativa de JetBrains | Solo si el PC permite instalarlo sin administrador; no es necesario para ejecutar la app |

La carpeta `tools/` está excluida de git. Si dejas varias carpetas `node-v*` en Descargas, el lanzador elige la última por nombre; conviene borrar las versiones antiguas.

## 2. Camino A: doble clic

1. Clona el repositorio (sección 5) y abre su carpeta.
2. Haz doble clic en `iniciar-app.bat` para abrir la interfaz. Muestra las versiones de Node y pnpm, instala las dependencias y abre la app. Si no hay API local en `7071`, el propio lanzador usa el backend desplegado, así que puedes registrarte e iniciar sesión sin hacer nada más. La dirección aparece en la ventana (normalmente `http://localhost:5173`; si ese puerto está ocupado, Vite usa el siguiente y lo informa).
3. Para comprobar que todo funciona sin abrir la app, ejecuta `iniciar-app.bat verificar`: corre las pruebas, la verificación de tipos y el build.

El lanzador instala las dependencias **cada vez** (es casi instantáneo si ya están al día), así que no falla después de traer cambios nuevos con `git pull`.

## 3. Camino B: Git Bash en VS Code

### 3.1 Configurar VS Code

`Ctrl + Shift + P` → **Preferences: Open User Settings (JSON)** y agrega:

```json
{
  "git.path": "C:/Users/<TU_USUARIO>/Downloads/PortableGit/cmd/git.exe",
  "git.enabled": true,
  "git.autofetch": true,
  "git.confirmSync": false,
  "terminal.integrated.profiles.windows": {
    "Git Bash Portable": {
      "path": "C:/Users/<TU_USUARIO>/Downloads/PortableGit/bin/bash.exe",
      "args": ["--login", "-i"]
    }
  },
  "terminal.integrated.defaultProfile.windows": "Git Bash Portable",
  "update.mode": "none"
}
```

### 3.2 Que Git Bash encuentre Node (sin fijar la versión)

Abre la terminal de VS Code (Git Bash) y ejecuta **esto en Git Bash**, no en PowerShell:

```bash
cat << 'EOF' > ~/.bashrc
for node_dir in /c/Users/<TU_USUARIO>/Downloads/node-v*; do
    if [ -d "$node_dir" ]; then
        export PATH="$node_dir:$PATH"
    fi
done
EOF
source ~/.bashrc
node -v
npm -v
```

Así funciona con cualquier versión que descargues cuyo nombre empiece con `node-v` (la última por nombre queda primero en el PATH). Si creas `.bashrc` desde PowerShell con `echo ... >`, queda en UTF-16 y Git Bash falla con `bash: $'\377\376export': command not found` y `Exec format error`; en ese caso bórralo con `rm -f ~/.bashrc` y vuelve a crearlo con el comando de arriba.

### 3.3 Identidad de git

```bash
git config --global user.name "<TU_NOMBRE_O_USUARIO_GITHUB>"
git config --global user.email "<TU_CORREO_NOREPLY_DE_GITHUB>"
git config --global credential.helper manager
```

Para no exponer tu correo personal en los commits, usa el correo `noreply` que GitHub muestra en **Settings → Emails**.

### 3.4 Instalar pnpm

```bash
npm install -g --allow-scripts=pnpm pnpm
pnpm -v
```

Las versiones recientes de Node (de la 25 en adelante) pueden no incluir Corepack, por eso se instala con npm. El proyecto declara su versión de pnpm en el campo `packageManager` de `package.json`; en los PC de la universidad se ha visto una versión mayor distinta. Con otra versión mayor, pnpm puede reescribir `pnpm-lock.yaml`: por eso se usa `--frozen-lockfile` y, si después de instalar git muestra el lockfile modificado, **no lo subas sin revisarlo**.

## 4. La regla de antigüedad mínima de paquetes (`minimum-release-age`)

pnpm puede bloquear versiones de paquetes publicadas hace muy poco; es una defensa contra paquetes comprometidos que se publican y retiran. En el entorno de la universidad esa regla puede impedir la instalación. Se desactiva con `minimum-release-age=0`, pero **esa línea no debe quedar en el repositorio**, porque desactiva la defensa para todos los que lo clonen.

- **Camino A:** el lanzador prueba primero una instalación normal. Solo si falla, agrega la línea a `.npmrc` **durante esa instalación** y deja el archivo como estaba al terminar.
- **Camino B:** hazlo a mano y restaura el archivo siempre:

```bash
echo "minimum-release-age=0" >> .npmrc
pnpm install
git restore .npmrc        # si .npmrc está versionado
# si .npmrc no está versionado: rm .npmrc
git status                # confirma que .npmrc no aparece modificado
```

- **Antes de cada commit:** `git status` no debe mostrar `.npmrc` ni `pnpm-lock.yaml` modificados por accidente. Si el repositorio todavía tiene la línea fija, se borra una vez y se hace un commit aparte.

## 5. Clonar, actualizar y trabajar con ramas

```bash
# Primera vez
cd ~/Desktop/github
git clone https://github.com/Narulian/floorplan-app.git
cd floorplan-app
pnpm install --frozen-lockfile

# Traer cambios nuevos
git pull origin main
pnpm install --frozen-lockfile
```

Hace falta tener acceso de colaborador al repositorio. **No se sube directo a `main`**: cada cambio va en una rama y se une con una solicitud de incorporación (pull request) que revisa el otro integrante.

```bash
git switch -c feat/nombre-corto
git add <archivos>              # evita "git add ." sin revisar git status
git commit -m "mensaje claro de lo que cambia"
git push -u origin feat/nombre-corto
```

## 6. Iniciar y verificar a mano

```bash
pnpm --filter web dev                  # app web (también: pnpm dev:web)
pnpm --filter @floorplan/shared test   # pruebas
pnpm -r typecheck                      # verificación de tipos
pnpm --filter web build                # build de producción
pnpm audit                             # dependencias con vulnerabilidades conocidas
```

Ejecuta los comandos **desde la carpeta del repositorio** (`floorplan-app`), no desde la carpeta que la contiene.

**Detección de muebles por foto:** la primera vez descarga el modelo de reconocimiento (unos 20 MB). Antes de una demo, ábrela una vez con Internet para que quede en la caché del navegador, y comprueba en ese PC que la red de la universidad permite la descarga.

## 7. Backend: API y base de datos

La API (Azure Functions + Prisma) se conecta a una base MySQL. La web usa la API para la persistencia normal de proyectos y planos; en desarrollo, Vite reenvía `/api` a `http://localhost:7071`. Para recorrer la interfaz sin API ni base de datos se puede activar el modo de prueba local con `VITE_AUTH_MODE=test`; ese modo no verifica la persistencia remota. Si la web se sirve desde otro origen, agrega esa URL a `CORS_ORIGINS` en `apps/api/local.settings.json` y reinicia la API.

### 7.1 Qué necesitas

1. **Node y pnpm** instalados como en las secciones 1 a 3.
2. **Azure Functions Core Tools v4** (comando `func`). Descomprime el ZIP en `tools\azure-functions-core-tools\` y agrega esa carpeta al PATH de la sesión, por ejemplo en Git Bash:

   ```bash
   export PATH="$PWD/tools/azure-functions-core-tools:$PATH"
   func --version
   ```

3. **Una base MySQL accesible**: el servidor de desarrollo en Azure o un MySQL local. El detalle está en [`db/README-DB.md`](../db/README-DB.md).
4. **Dos archivos locales de configuración**, que no se suben a git. Usa `.env.example` de la raíz y `apps/api/local.settings.json.example` como guía de las variables:
   - `apps/api/.env`, que lee Prisma (`pnpm db:generate`, `pnpm db:migrate`).
   - `apps/api/local.settings.json`, que lee Azure Functions Core Tools al ejecutar la API. `DATABASE_URL` y el secreto de firma de sesión deben estar en ambos lugares donde corresponda.

Pide las credenciales a quien administra el servidor por un canal privado. No las pegues en el repositorio, en el chat ni en capturas.

### 7.2 Acceso al servidor de Azure desde otra red

El servidor MySQL de Azure solo acepta conexiones desde los rangos de IP autorizados en su firewall. Desde la red de la universidad la conexión va a fallar hasta que esa IP se autorice:

1. Quien administra el servidor entra al portal de Azure, abre el servidor MySQL y va a **Redes**.
2. Agrega la IP pública del PC desde donde vas a trabajar (el portal ofrece agregar la IP del cliente actual).
3. Al terminar la sesión, esa regla se elimina.

Si no es posible autorizar la IP, la alternativa es un MySQL local siguiendo la Ruta B de [`db/README-DB.md`](../db/README-DB.md). Un servidor local sin permisos de administrador (por ejemplo, el ZIP de MySQL Community Server) no se ha probado todavía en los PC de la universidad.

**Costo:** el servidor de Azure consume el crédito de Azure for Students mientras esté encendido. Se detiene desde el portal cuando no se usa.

### 7.3 Levantar la API

Desde la carpeta del repositorio:

```bash
pnpm install --frozen-lockfile
pnpm db:generate     # genera el cliente de Prisma
pnpm db:migrate      # aplica las migraciones; solo si la base es nueva o hay migraciones pendientes
pnpm --filter api build   # compila la API a apps/api/dist
pnpm dev:api         # levanta la API con Azure Functions Core Tools
```

El build es obligatorio: `func start` carga las funciones desde `apps/api/dist` (campo `main` de `apps/api/package.json`), que no se versiona; sin esa carpeta no hay funciones que registrar. Si instalaste Core Tools de forma portátil, `iniciar-app.bat api` hace el build y arranca por ti.

No ejecutes `pnpm db:migrate` contra el servidor compartido sin avisar al equipo.

Para comprobar que la API responde, desde otra terminal:

```bash
curl -i http://localhost:7071/api/health
```

Debe devolver el código `200`. Esa ruta no usa la base de datos, así que un `200` no prueba que la conexión a MySQL funcione. Para eso, registra un usuario de prueba y crea un proyecto desde el cliente de pruebas de la API, y revisa que aparezca en las tablas `user` y `project`. Usa siempre datos ficticios.

### 7.4 Inspeccionar la base de datos

- **DataGrip** (si está disponible): conéctate con SSL activado, según [`db/README-DB.md`](../db/README-DB.md).
- **Sin DataGrip:** `pnpm --filter api exec prisma studio` abre una interfaz en el navegador para ver las tablas. No se ha probado en los PC de la universidad.

## 8. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| `node` o `npm` no se reconocen | Falta el PATH: revisa la sección 3.2, o usa `iniciar-app.bat` |
| `Exec format error` o `\377\376export` al cargar `.bashrc` | El archivo quedó en UTF-16: bórralo y recréalo desde Git Bash (3.2) |
| `Cannot find module ... vite` | Faltan dependencias: `pnpm install --frozen-lockfile` |
| Error de antigüedad mínima de paquetes (minimum release age) | Sección 4 |
| PowerShell bloquea `pnpm.ps1` | Usa Git Bash, o ejecuta `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` |
| El puerto 5173 está ocupado | Vite usa el siguiente y lo muestra en la ventana |
| `fatal: not a git repository` | Estás fuera de la carpeta del repositorio |
| `git push` rechazado | No tienes acceso al repositorio o la rama no existe en el remoto |
| El archivo `.bat` falla con errores raros | Debe tener finales de línea CRLF; agrega `*.bat text eol=crlf` a `.gitattributes` |
| `func` no se reconoce | Falta agregar la carpeta de Core Tools al PATH (7.1) |
| Prisma `P1001` (no se puede alcanzar el servidor de base de datos) | El firewall de Azure no autoriza tu IP, o el servidor está detenido (7.2); revisa también el host de `DATABASE_URL` |
| Prisma `P1000` (autenticación fallida) | Usuario o contraseña incorrectos en `DATABASE_URL`; recuerda codificar los caracteres reservados |
| Error de TLS o de certificado al conectar | El servidor exige TLS: revisa que `DATABASE_URL` incluya el parámetro de SSL indicado en `db/README-DB.md` |
| Prisma `P3005` al migrar (el esquema no está vacío) | Las tablas ya existen sin registro de migración: usa `prisma migrate resolve`, según `db/README-DB.md` |
| La API arranca pero responde error de base de datos | `DATABASE_URL` falta en `apps/api/local.settings.json` (7.1) |

## 9. Qué no se sube a git

`.env`, `apps/api/.env`, `local.settings.json`, credenciales, cadenas de conexión, `node_modules/`, `dist/` y `tools/`. Los archivos de ejemplo son `.env.example` y `local.settings.json.example`.