@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
set "EXIT_CODE=0"
set "MODE=%~1"

:: ==========================================================================
:: Floorplan Studio - lanzador de un clic (Windows, sin permisos de administrador)
::   iniciar-app.bat             instala dependencias y abre la app web
::   iniciar-app.bat verificar   corre pruebas, verificacion de tipos y build
:: No modifica .npmrc de forma permanente (ver docs\instalacion-portatil.md).
:: ==========================================================================

:: 1. Node portatil dentro del repositorio (tools\node-portable)
if exist "tools\node-portable\node.exe" (
    set "PATH=%CD%\tools\node-portable;!PATH!"
)

:: 2. Si no hay Node, buscar carpetas node-v* en Descargas (gana la ultima por nombre)
where node >nul 2>nul
if errorlevel 1 (
    for /d %%D in ("%USERPROFILE%\Downloads\node-v*") do (
        if exist "%%D\node.exe" set "NODE_DIR=%%D"
    )
    if defined NODE_DIR set "PATH=!NODE_DIR!;!PATH!"
)

:: 3. Validar Node
where node >nul 2>nul
if errorlevel 1 goto node_missing
echo Version de Node.js:
call node -v

:: 4. Validar o instalar pnpm
where pnpm >nul 2>nul
if not errorlevel 1 goto pnpm_ready

echo No se encontro pnpm. Intentando habilitarlo...
where corepack >nul 2>nul
if not errorlevel 1 (
    call corepack enable pnpm >nul 2>&1
    where pnpm >nul 2>nul
    if not errorlevel 1 goto pnpm_ready
)

echo Instalando pnpm con npm...
call npm install -g --allow-scripts=pnpm pnpm >nul 2>&1
where pnpm >nul 2>nul
if not errorlevel 1 goto pnpm_ready
call npm install -g pnpm >nul 2>&1
where pnpm >nul 2>nul
if not errorlevel 1 goto pnpm_ready

echo No se pudo instalar pnpm de forma global. Se usara npx pnpm, que es mas lento.
set "PNPM_CMD=npx pnpm"
goto show_versions

:pnpm_ready
set "PNPM_CMD=pnpm"

:show_versions
echo Version de pnpm:
call %PNPM_CMD% -v

:: 5. Instalar dependencias (siempre; si ya estan al dia es casi instantaneo)
echo.
echo Verificando dependencias del proyecto...
call %PNPM_CMD% install --frozen-lockfile
if not errorlevel 1 goto deps_ready

echo.
echo La instalacion normal fallo. Reintentando con la antiguedad minima de paquetes
echo desactivada SOLO durante esta instalacion. No queda guardado en el repositorio.
set "NPMRC_BACKUP=%TEMP%\floorplan-npmrc.bak"
set "HAD_NPMRC=0"
if exist ".npmrc" (
    copy /y ".npmrc" "%NPMRC_BACKUP%" >nul
    set "HAD_NPMRC=1"
)
>> ".npmrc" echo.
>> ".npmrc" echo minimum-release-age=0
call %PNPM_CMD% install
set "INSTALL_RC=!errorlevel!"
if "!HAD_NPMRC!"=="1" (
    copy /y "%NPMRC_BACKUP%" ".npmrc" >nul
) else (
    del /q ".npmrc" >nul 2>&1
)
if not "!INSTALL_RC!"=="0" goto install_failed
echo.
echo Instalacion lista. Si git muestra pnpm-lock.yaml modificado, revisalo antes de subirlo.

:deps_ready
if /i "%MODE%"=="verificar" goto verify

:: 6. Iniciar la aplicacion web
echo.
echo Iniciando la aplicacion web. Si el navegador no se abre solo, usa la direccion que muestra Vite.
echo Para detenerla, presiona Ctrl+C.
call %PNPM_CMD% --filter web dev --open
if errorlevel 1 goto dev_failed
goto finish

:verify
echo.
echo === Pruebas del paquete compartido ===
call %PNPM_CMD% --filter @floorplan/shared test
if errorlevel 1 goto verify_failed
echo.
echo === Verificacion de tipos ===
call %PNPM_CMD% -r typecheck
if errorlevel 1 goto verify_failed
echo.
echo === Build del cliente web ===
call %PNPM_CMD% --filter web build
if errorlevel 1 goto verify_failed
echo.
echo Verificacion completa: pruebas, tipos y build sin errores.
goto finish

:node_missing
echo =========================================================================
echo ERROR: No se encontro Node.js.
echo Para PCs de universidad sin permisos de administrador:
echo   1. Descarga el ZIP de Node.js para Windows x64 (version LTS vigente).
echo   2. Descomprimelo en una de estas ubicaciones:
echo      - floorplan-app\tools\node-portable\   (node.exe debe quedar ahi)
echo      - Descargas\node-v...-win-x64\         (se detecta automaticamente)
echo Mas informacion: docs\instalacion-portatil.md
echo =========================================================================
set "EXIT_CODE=1"
goto finish

:install_failed
echo.
echo ERROR: No se pudieron instalar las dependencias.
echo Revisa la conexion a Internet y los mensajes anteriores.
echo Si .npmrc aparece modificado en git, restauralo con: git restore .npmrc
set "EXIT_CODE=1"
goto finish

:dev_failed
echo.
echo ERROR: No se pudo iniciar el servidor web.
echo Revisa los mensajes anteriores o ejecuta manualmente: pnpm --filter web dev
set "EXIT_CODE=1"
goto finish

:verify_failed
echo.
echo ERROR: La verificacion fallo. Revisa el paso que se detuvo mas arriba.
set "EXIT_CODE=1"

:finish
pause
exit /b %EXIT_CODE%