@echo off
REM launcher.bat - Inicia el backend de POS-SAAS con reparación automática de dependencias
REM Se ejecuta desde la carpeta raíz del backend

setlocal enabledelayedexpansion

echo.
echo ========================================
echo POS-SAAS Backend Launcher
echo ========================================
echo.

REM Obtener ruta actual
set "BACKEND_DIR=%~dp0"
echo Directorio: %BACKEND_DIR%

REM Verificar si node_modules existe
if exist "%BACKEND_DIR%node_modules" (
    echo ✅ node_modules encontrado
    goto :check_dependencies
)

REM Si no existe node_modules pero existe node_modules.zip
if exist "%BACKEND_DIR%node_modules.zip" (
    echo ⚠️  node_modules no encontrado, pero node_modules.zip existe
    echo 📦 Extrayendo node_modules.zip...
    
    REM Crear carpeta node_modules
    if not exist "%BACKEND_DIR%node_modules" mkdir "%BACKEND_DIR%node_modules"
    
    REM Usar PowerShell para extraer
    powershell -NoProfile -Command "Expand-Archive -Path '%BACKEND_DIR%node_modules.zip' -DestinationPath '%BACKEND_DIR%node_modules' -Force" >nul 2>&1
    
    if errorlevel 1 (
        echo ❌ Error extrayendo node_modules.zip
        echo Intenta extraer manualmente el archivo en %BACKEND_DIR%
        pause
        exit /b 1
    )
    
    echo ✅ node_modules extraído correctamente
    goto :check_dependencies
)

REM Si no existe ni node_modules ni node_modules.zip
echo ❌ CRÍTICO: node_modules y node_modules.zip NO encontrados
echo Ubicación esperada: %BACKEND_DIR%
echo.
echo Contenido de la carpeta:
dir "%BACKEND_DIR%"
echo.
echo Por favor verifica que el .exe se instaló correctamente.
pause
exit /b 1

:check_dependencies
echo.
echo 🔍 Verificando integridad de dependencias...
cd /d "%BACKEND_DIR%"

REM Verificar archivos críticos
if not exist "%BACKEND_DIR%node_modules\googleapis\build\src\index.js" (
    echo ⚠️  Dependencia corrompida detectada (googleapis)
    goto :repair_dependencies
)

if not exist "%BACKEND_DIR%node_modules\typeorm\index.js" (
    echo ⚠️  Dependencia corrompida detectada (typeorm)
    goto :repair_dependencies
)

if not exist "%BACKEND_DIR%node_modules\express\index.js" (
    echo ⚠️  Dependencia corrompida detectada (express)
    goto :repair_dependencies
)

echo ✅ Todas las dependencias están intactas
goto :start_backend

:repair_dependencies
echo.
echo 🧹 Reparando dependencias corrompidas...
echo Esta operación puede tardar 2-5 minutos la primera vez...
echo.

REM Verificar que npm esté disponible
where npm >nul 2>&1
if errorlevel 1 (
    echo ❌ npm no encontrado en PATH
    echo Por favor instala Node.js desde https://nodejs.org/
    pause
    exit /b 1
)

REM Limpiar node_modules si está corrupto
echo Limpiando node_modules corrupto...
if exist "%BACKEND_DIR%node_modules" (
    rmdir /s /q "%BACKEND_DIR%node_modules" >nul 2>&1
)

REM Instalar dependencias con npm install --legacy-peer-deps
echo Instalando dependencias (puede tardar varios minutos)...
call npm install --legacy-peer-deps

if errorlevel 1 (
    echo ❌ Error instalando dependencias
    echo Por favor verifica tu conexión a internet
    pause
    exit /b 1
)

echo ✅ Dependencias reparadas correctamente
echo.

:start_backend
echo.
echo 🚀 Iniciando backend...
echo.

REM Cambiar a la carpeta backend si no estamos ya ahí
cd /d "%BACKEND_DIR%"

REM Iniciar node
node dist/index.js

REM Si node.exe no se encuentra, mostrar error
if errorlevel 1 (
    echo.
    echo ❌ Error iniciando backend
    echo Verifica que Node.js esté instalado en tu sistema
    pause
    exit /b 1
)
