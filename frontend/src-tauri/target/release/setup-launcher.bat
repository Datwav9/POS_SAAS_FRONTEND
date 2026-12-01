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

REM Paso 1: Crear launcher.bat simple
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
    echo start "POS-SAAS Backend" "C:\Program Files\nodejs\node.exe" dist\index.js
    echo timeout /t 5 /nobreak
    echo.
    echo start "" "%%~dp0pos-saas.exe"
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

REM Paso 4: Crear usuario admin
echo.
echo ═════════════════════════════════════════════════════════════
echo Creando usuario administrador...
echo ═════════════════════════════════════════════════════════════
echo.

cd /d "%INSTALL_DIR%resources\backend"

REM Verificar Node.js
where node >nul 2>nul
if errorlevel 1 (
    echo ⚠️  ADVERTENCIA: Node.js no encontrado en PATH
    echo Por favor, instala Node.js desde https://nodejs.org/
    goto :end_setup
)

REM Crear script temporal para crear admin
set TEMP_SCRIPT=%TEMP%\create-admin-!RANDOM!.js

(
    echo const Database = require('better-sqlite3');
    echo const bcrypt = require('bcryptjs');
    echo const { v4: uuidv4 } = require('uuid');
    echo const path = require('path');
    echo const os = require('os');
    echo.
    echo const dbPath = path.join(os.homedir(^), 'AppData', 'Local', 'POS-SAAS', 'data', 'pos-saas.db'^);
    echo.
    echo try {
    echo   const db = new Database(dbPath^);
    echo.
    echo   db.exec(`CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, fullName TEXT NOT NULL, role TEXT NOT NULL, isActive INTEGER DEFAULT 1, createdAt DATETIME DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP^)`^);
    echo.
    echo   const existingAdmin = db.prepare('SELECT * FROM users WHERE email = ?'^).get('admin@example.com'^);
    echo.
    echo   if (^!existingAdmin^) {
    echo     const password = 'admin123';
    echo     const hashedPassword = bcrypt.hashSync(password, 10^);
    echo     const userId = uuidv4(^);
    echo     db.prepare('INSERT INTO users (id, email, password, fullName, role, isActive^) VALUES (?, ?, ?, ?, ?, 1'^).run(userId, 'admin@example.com', hashedPassword, 'Administrador', 'admin'^);
    echo     console.log('✅ Usuario admin creado');
    echo   } else {
    echo     console.log('ℹ️  Usuario admin@example.com ya existe');
    echo   }
    echo   db.close(^);
    echo } catch (error^) {
    echo   console.error('⚠️  Error:', error.message^);
    echo }
) > "!TEMP_SCRIPT!"

node "!TEMP_SCRIPT!" 2>nul
del /f /q "!TEMP_SCRIPT!" 2>nul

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
