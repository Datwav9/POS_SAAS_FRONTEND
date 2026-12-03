@echo off
chcp 65001 > nul
setlocal enabledelayedexpansion

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║                     CONFIGURANDO POS-SAAS                 ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

REM Obtener ruta de instalación
set INSTALL_DIR=%~dp0
echo Ruta de instalación: %INSTALL_DIR%

REM Crear carpeta en AppData
set APPDATA_DIR=%LOCALAPPDATA%\POS-SAAS
echo Creando carpeta: %APPDATA_DIR%
if not exist "%APPDATA_DIR%" mkdir "%APPDATA_DIR%"
echo ✓ Carpeta de configuración lista

REM Paso 1: Crear launcher.bat mejorado
echo.
echo Creando launcher.bat...
(
    echo @echo off
    echo setlocal enabledelayedexpansion
    echo chcp 65001 ^> nul
    echo.
    echo REM Verificar si se ejecuta como administrador
    echo net session ^>nul 2^>nul
    echo if errorlevel 1 (
    echo     cls
    echo     echo.
    echo     echo ⚠️  ELEVANDO PERMISOS...
    echo     echo.
    echo     REM Re-ejecutar como admin usando PowerShell
    echo     powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process cmd -ArgumentList '/c cd /d %%~dp0 ^&^& %%~0' -Verb RunAs" ^>nul 2^>nul
    echo     exit /b
    echo )
    echo.
    echo cd /d "%%~dp0resources\backend"
    echo cls
    echo echo.
    echo echo 🚀 Iniciando POS-SAAS Backend...
    echo echo.
    echo.
    echo REM Verificar que node existe en PATH
    echo where node ^>nul 2^>nul
    echo if errorlevel 1 (
    echo     echo.
    echo     echo ❌ ERROR: Node.js no está instalado o no está en PATH
    echo     echo.
    echo     echo Por favor, instala Node.js desde: https://nodejs.org/
    echo     echo.
    echo     echo Asegúrate de que Node.js esté disponible en PATH
    echo     echo.
    echo     pause
    echo     exit /b
    echo )
    echo.
    echo REM Iniciar el backend
    echo start "POS-SAAS Backend" node dist\index.js
    echo.
    echo REM Esperar a que el backend esté listo
    echo timeout /t 3 /nobreak
    echo.
    echo REM Iniciar la aplicación
    echo start "" "%%~dp0pos-saas.exe"
    echo.
    echo exit /b
) > "%APPDATA_DIR%\launcher.bat"

echo ✓ launcher.bat creado

REM Paso 2: Crear launcher-admin.vbs
echo.
echo Creando script de elevación de permisos...
(
    echo Set objShell = CreateObject("Shell.Application"^)
    echo strBatPath = "%APPDATA_DIR%\launcher.bat"
    echo objShell.ShellExecute "cmd.exe", "/c " ^& strBatPath, "", "runas", 0
) > "%APPDATA_DIR%\launcher-admin.vbs"

echo ✓ launcher-admin.vbs creado

REM Paso 3: Crear acceso directo en Escritorio
echo.
echo Creando acceso directo en Escritorio...

REM Intentar con Desktop
if exist "%USERPROFILE%\Desktop" (
    powershell -NoProfile -ExecutionPolicy Bypass -Command "^
    $shell = New-Object -ComObject WScript.Shell; ^
    $shortcut = $shell.CreateShortCut('%USERPROFILE%\Desktop\POS-SAAS.lnk'); ^
    $shortcut.TargetPath = '%APPDATA_DIR%\launcher-admin.vbs'; ^
    $shortcut.WorkingDirectory = '%APPDATA_DIR%'; ^
    $shortcut.Description = 'Iniciar POS-SAAS'; ^
    $shortcut.Save()"
    echo ✓ Acceso directo creado en Desktop
)

REM Intentar con Escritorio
if exist "%USERPROFILE%\Escritorio" (
    powershell -NoProfile -ExecutionPolicy Bypass -Command "^
    $shell = New-Object -ComObject WScript.Shell; ^
    $shortcut = $shell.CreateShortCut('%USERPROFILE%\Escritorio\POS-SAAS.lnk'); ^
    $shortcut.TargetPath = '%APPDATA_DIR%\launcher-admin.vbs'; ^
    $shortcut.WorkingDirectory = '%APPDATA_DIR%'; ^
    $shortcut.Description = 'Iniciar POS-SAAS'; ^
    $shortcut.Save()"
    echo ✓ Acceso directo creado en Escritorio
)

:end_setup
echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║            ✓ ¡CONFIGURACIÓN COMPLETADA!                   ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Ahora puedes usar el acceso directo "POS-SAAS" en tu Escritorio.
echo Haz clic en él para iniciar la aplicación.
echo.
echo Credenciales de login:
echo   📧 Email: admin@example.com
echo   🔑 Password: admin123
echo.
pause

