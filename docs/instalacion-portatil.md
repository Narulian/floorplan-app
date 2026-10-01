# Instalación portátil en Windows

Esta guía prepara el prototipo en un computador Windows sin permisos de administrador. Los programas portátiles se guardan dentro de una carpeta personal fuera del repositorio; Node.js también puede guardarse dentro de `tools\node-portable\` para que `iniciar-app.bat` lo encuentre automáticamente. La carpeta `tools/` está excluida de Git.

## 1. Obtener PortableGit

1. Descarga el paquete **PortableGit** para Windows desde la página oficial de [Git for Windows](https://git-scm.com/download/win).
2. Descomprime el archivo en una carpeta escribible de tu perfil, por ejemplo:

   ```text
   C:\Users\<TU_USUARIO>\apps\PortableGit\
   ```

3. Usa `C:\Users\<TU_USUARIO>\apps\PortableGit\bin\git.exe` para clonar el repositorio, o usa GitHub Desktop si ya está disponible en el equipo. No hace falta modificar el PATH del sistema.

## 2. Descargar Node.js portátil

1. Descarga el archivo ZIP de una versión **Node.js 20 LTS para Windows x64** desde [nodejs.org](https://nodejs.org/en/download).
2. En el repositorio clonado, crea `tools\node-portable\` y descomprime ahí el ZIP. Comprueba que el resultado tenga esta estructura:

   ```text
   floorplan-app\
     tools\
       node-portable\
         node.exe
         corepack.cmd
         npm.cmd
         ...
   ```

   Si el ZIP crea una carpeta anidada con la versión, mueve su contenido para que `node.exe` quede directamente en `tools\node-portable\`.
3. Para usar Node desde cualquier ubicación en una sesión de PowerShell, agrega temporalmente la carpeta al PATH:

   ```powershell
   $env:Path = "$(Resolve-Path .\tools\node-portable);$env:Path"
   node --version
   ```

   El cambio solo dura mientras esa terminal permanezca abierta; no modifica la configuración permanente ni requiere permisos de administrador.

## 3. Habilitar pnpm con Corepack

Desde una terminal abierta en la raíz del repositorio, ejecuta:

```powershell
corepack enable pnpm
pnpm --version
```

Corepack crea los comandos de pnpm junto a la instalación de Node portátil. Si el equipo o la carpeta tienen políticas de escritura restrictivas, descomprime Node en una ubicación de tu perfil donde tengas permisos y repite el comando desde esa copia. El proyecto especifica la versión de pnpm en `package.json`.

## 4. Instalar Visual Studio Code sin permisos de administrador

1. Descarga **User Installer** para Windows desde la página oficial de [Visual Studio Code](https://code.visualstudio.com/Download); evita el System Installer, que requiere permisos administrativos.
2. Ejecuta el instalador y conserva el ámbito de instalación para tu usuario.
3. Abre la carpeta del repositorio desde VS Code. Para una terminal PowerShell integrada, selecciona **Terminal > New Terminal**; el directorio inicial debe ser la raíz del repositorio.

La terminal integrada hereda el PATH de VS Code. Si quieres ejecutar comandos manualmente en ella, agrega Node temporalmente para esa terminal:

```powershell
$env:Path = "$(Resolve-Path .\tools\node-portable);$env:Path"
```

Esta modificación se limita a la sesión actual de la terminal integrada. No es necesario agregar Node al PATH de usuario o del sistema.

## 5. Iniciar el prototipo

Una vez que el repositorio y Node portátil estén preparados, haz doble clic en `iniciar-app.bat` en la raíz del repositorio. El lanzador detecta pnpm del PATH existente; si no lo encuentra, usa `tools\node-portable\`, intenta habilitar pnpm mediante Corepack, instala dependencias si aún no existe `node_modules` e inicia el servidor web en `http://localhost:5173`. Mantiene abierta la ventana al terminar para que puedas leer cualquier error.
