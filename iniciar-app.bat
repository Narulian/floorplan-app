@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
set "EXIT_CODE=0"
set "MODE=%~1"

:: ==========================================================================
:: Floorplan Studio - lanzador de un clic (Windows, sin permisos de administrador)
::   iniciar-app.bat             instala dependencias y abre la app web; usa la API local si esta en 7071, si no, el backend desplegado
::   iniciar-app.bat web-remoto  fuerza el backend desplegado como proxy de /api
::   iniciar-app.bat web-local   fuerza la API local en 7071 como proxy de /api
::   iniciar-app.bat api         compila y ejecuta la API (Azure Functions, puerto 7071)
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
if /i "%MODE%"=="api" goto api

:: 6. Elegir el destino del proxy /api antes de iniciar la aplicacion web
if /i "%MODE%"=="web-remoto" goto proxy_remote
if /i "%MODE%"=="web-local" goto proxy_local
if defined VITE_API_PROXY_TARGET goto proxy_ready
netstat -ano | findstr ":7071" | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 (
    echo API local detectada en 7071; se usara como proxy de /api.
    goto proxy_ready
)
:proxy_remote
set "VITE_API_PROXY_TARGET=https://delightful-plant-05955d71e.4.azurestaticapps.net"
echo No hay API local en 7071; se usara el backend desplegado como proxy de /api.
goto proxy_ready
:proxy_local
set "VITE_API_PROXY_TARGET=http://localhost:7071"
echo Usando la API local en 7071 como proxy de /api.
:proxy_ready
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

:api
if exist "tools\func\node_modules\azure-functions-core-tools\bin\func.exe" (
    set "PATH=%CD%\tools\func\node_modules\azure-functions-core-tools\bin;!PATH!"
)
where func >nul 2>nul
if errorlevel 1 goto func_missing
if not exist "apps\api\local.settings.json" goto api_settings_missing

echo.
echo === Compilando la API ===
call %PNPM_CMD% --filter api build
if errorlevel 1 goto api_failed

echo.
echo Iniciando la API en http://localhost:7071 (Ctrl+C para detenerla).
call %PNPM_CMD% --filter api start
if errorlevel 1 goto api_failed
goto finish

:func_missing
echo =========================================================================
echo ERROR: No se encontro Azure Functions Core Tools (func).
echo Instalacion portatil, sin permisos de administrador:
echo   npm install --prefix tools/func azure-functions-core-tools@4 --allow-scripts=azure-functions-core-tools
echo Si el ejecutable no aparece en tools\func\node_modules\azure-functions-core-tools\bin:
echo   node tools\func\node_modules\azure-functions-core-tools\lib\install.js
echo =========================================================================
set "EXIT_CODE=1"
goto finish

:api_settings_missing
echo =========================================================================
echo ERROR: Falta apps\api\local.settings.json
echo Copialo desde el ejemplo y completa DATABASE_URL y SESSION_SECRET:
echo   copy apps\api\local.settings.json.example apps\api\local.settings.json
echo =========================================================================
set "EXIT_CODE=1"
goto finish

:api_failed
echo.
echo ERROR: La API no pudo iniciarse. Revisa los mensajes anteriores.
set "EXIT_CODE=1"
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