# Instalación portátil en Windows (PC sin permisos de administrador)

Esta guía deja Floorplan Studio funcionando en un computador de la universidad sin instalar nada como administrador. Hay dos caminos:

- **Camino A (recomendado):** doble clic en `iniciar-app.bat`. Detecta Node, habilita pnpm, instala las dependencias y abre la app.
- **Camino B (manual):** terminal Git Bash dentro de VS Code, para trabajar con git y correr comandos a mano.

En esta guía, `<TU_USUARIO>` es tu usuario de Windows. No pongas tu nombre real ni tu correo en archivos que se suban al repositorio.

## 1. Qué descargar

Todo se descomprime o se instala en tu carpeta de usuario, sin permisos de administrador.

| Programa | Qué bajar | Dónde dejarlo |
|---|---|---|
| Node.js | El **ZIP** de Windows x64 de la versión LTS vigente desde [nodejs.org](https://nodejs.org/en/download). Ha funcionado con Node 24 y 26 | `C:\Users\<TU_USUARIO>\Downloads\node-v...-win-x64\` **o** `floorplan-app\tools\node-portable\` (ahí `node.exe` debe quedar directamente) |
| PortableGit | El paquete portátil de [Git for Windows](https://git-scm.com/download/win) | `C:\Users\<TU_USUARIO>\Downloads\PortableGit\` |
| Visual Studio Code | El **User Installer** desde [code.visualstudio.com](https://code.visualstudio.com/Download); evita el System Installer | Se instala solo en tu perfil |

La carpeta `tools/` está excluida de git. Si dejas varias carpetas `node-v*` en Descargas, el lanzador elige la última por nombre; conviene borrar las versiones antiguas.

## 2. Camino A: doble clic

1. Clona el repositorio (sección 5) y abre su carpeta.
2. Haz doble clic en `iniciar-app.bat`. Muestra las versiones de Node y pnpm, instala las dependencias y abre la app. La dirección aparece en la ventana (normalmente `http://localhost:5173`; si ese puerto está ocupado, Vite usa el siguiente y lo informa).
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

## 7. Problemas frecuentes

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

## 8. Qué no se sube a git

`.env`, `local.settings.json`, credenciales, `node_modules/`, `dist/` y `tools/`. Los archivos de ejemplo son `.env.example` y `local.settings.json.example`.