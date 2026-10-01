@echo off
cd /d "%~dp0"
set "EXIT_CODE=0"

where pnpm >nul 2>nul
if not errorlevel 1 goto pnpm_ready

if not exist "tools\node-portable\node.exe" goto pnpm_missing

set "PATH=%CD%\tools\node-portable;%PATH%"
where pnpm >nul 2>nul
if not errorlevel 1 goto pnpm_ready

echo No se encontro pnpm. Intentando habilitarlo con Corepack...
corepack enable pnpm
where pnpm >nul 2>nul
if errorlevel 1 goto pnpm_missing

:pnpm_ready
if not exist "node_modules\" (
    echo Primera instalacion: instalando dependencias con pnpm install...
    pnpm install
    if errorlevel 1 goto install_failed
)

echo Iniciando la aplicacion web...
pnpm --filter web dev -- --open
if errorlevel 1 goto dev_failed
goto finish

:pnpm_missing
echo ERROR: No se encontro pnpm y no fue posible habilitarlo.
echo Puede que este computador no tenga Node.js instalado.
echo Sigue la guia docs\instalacion-portatil.md y vuelve a ejecutar este archivo.
set "EXIT_CODE=1"
goto finish

:install_failed
echo ERROR: No se pudieron instalar las dependencias con pnpm install.
echo Revisa la conexion a Internet y la instalacion de pnpm.
set "EXIT_CODE=1"
goto finish

:dev_failed
echo ERROR: No se pudo iniciar el servidor web.
echo Revisa los mensajes anteriores y la configuracion del proyecto.
set "EXIT_CODE=1"

:finish
pause
exit /b %EXIT_CODE%
