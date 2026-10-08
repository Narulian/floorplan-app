@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
set "EXIT_CODE=0"

:: 1. Configurar regla en .npmrc para evitar bloqueo ERR-PNPM-MINIMUM-RELEASE-AGE-VIOLATION
if not exist ".npmrc" (
    echo minimum-release-age=0> .npmrc
) else (
    findstr /C:"minimum-release-age=0" .npmrc >nul 2>&1
    if errorlevel 1 (
        echo minimum-release-age=0>> .npmrc
    )
)

:: 2. Vincular Node local si existe en tools\node-portable
if exist "tools\node-portable\node.exe" (
    set "PATH=%CD%\tools\node-portable;!PATH!"
)

:: 3. Buscar Node automaticamente en Downloads si aun no esta en PATH
where node >nul 2>nul
if errorlevel 1 (
    for /d %%D in ("%USERPROFILE%\Downloads\node-v*") do (
        if exist "%%D\node.exe" (
            set "PATH=%%D;!PATH!"
        )
    )
)

:: 4. Validar si Node.js esta disponible
where node >nul 2>nul
if errorlevel 1 goto node_missing

:: 5. Validar o instalar pnpm
where pnpm >nul 2>nul
if not errorlevel 1 goto pnpm_ready

echo No se encontro pnpm. Intentando instalar o habilitar...
call corepack enable >nul 2>&1
call corepack prepare pnpm@latest --activate >nul 2>&1
where pnpm >nul 2>nul
if not errorlevel 1 goto pnpm_ready

echo Instalando pnpm via npm autorizando scripts...
call npm install -g --allow-scripts=pnpm pnpm >nul 2>&1
where pnpm >nul 2>nul
if not errorlevel 1 goto pnpm_ready

set "PNPM_CMD=npx pnpm"
goto install_deps

:pnpm_ready
set "PNPM_CMD=pnpm"

:install_deps
if not exist "node_modules\" (
    echo Primera instalacion: instalando dependencias con %PNPM_CMD% install...
    call %PNPM_CMD% install
    if errorlevel 1 goto install_failed
)

echo Iniciando la aplicacion web...
call %PNPM_CMD% --filter web dev -- --open
if errorlevel 1 goto dev_failed
goto finish

:node_missing
echo =========================================================================
echo ERROR: No se encontro Node.js en el sistema ni en rutas portatiles.
echo Para PCs de universidad sin permisos de administrador:
echo   1. Descarga el ZIP binario de Node.js (ej. node-v24.21.0-win-x64.zip).
echo   2. Extrae su contenido dentro de: floorplan-app\tools\node-portable\
echo      (debe quedar el archivo floorplan-app\tools\node-portable\node.exe)
echo Revisa la guia docs\instalacion-portatil.md para mas informacion.
echo =========================================================================
set "EXIT_CODE=1"
goto finish

:install_failed
echo ERROR: No se pudieron instalar las dependencias con %PNPM_CMD% install.
echo Revisa la conexion a Internet y vuelve a intentar.
set "EXIT_CODE=1"
goto finish

:dev_failed
echo ERROR: No se pudo iniciar el servidor web.
echo Revisa los mensajes anteriores o ejecuta 'pnpm --filter web dev' manualmente.
set "EXIT_CODE=1"

:finish
pause
exit /b %EXIT_CODE%