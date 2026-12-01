@echo off
REM Script para crear usuario admin automáticamente en SQLite
REM Se ejecuta después de la instalación del .exe

setlocal enabledelayedexpansion
chcp 65001 > nul

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║          CREANDO USUARIO ADMINISTRADOR                    ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

REM Obtener ruta de AppData
set DB_PATH=%LOCALAPPDATA%\POS-SAAS\data\pos-saas.db
set INSTALL_DIR=%~dp0resources\backend

echo Ruta de BD: %DB_PATH%
echo Ruta de Backend: %INSTALL_DIR%
echo.

REM Crear carpeta de datos si no existe
if not exist "%LOCALAPPDATA%\POS-SAAS\data" (
    echo Creando carpeta de datos...
    mkdir "%LOCALAPPDATA%\POS-SAAS\data"
)

REM Cambiar a la carpeta del backend
cd /d "%INSTALL_DIR%"

REM Verificar que Node.js está disponible
where node >nul 2>nul
if errorlevel 1 (
    echo.
    echo ❌ ERROR: Node.js no está instalado
    echo.
    echo Por favor, instala Node.js desde: https://nodejs.org/
    echo Luego, intenta de nuevo.
    echo.
    pause
    exit /b 1
)

echo ✓ Node.js encontrado
echo.

REM Crear script Node.js temporal para insertar usuario
echo Creando usuario admin en la BD...
echo.

REM Crear un archivo JavaScript temporal
set TEMP_SCRIPT=%TEMP%\setup-admin.js
(
    echo const Database = require('better-sqlite3');
    echo const bcrypt = require('bcryptjs');
    echo const path = require('path');
    echo const fs = require('fs');
    echo.
    echo const dbPath = process.env.DB_PATH;
    echo.
    echo try {
    echo   console.log('🔧 Inicializando base de datos...');
    echo.
    echo   const db = new Database(dbPath^);
    echo.
    echo   // Crear tabla users si no existe
    echo   db.exec(`
    echo     CREATE TABLE IF NOT EXISTS users (
    echo       id TEXT PRIMARY KEY,
    echo       email TEXT UNIQUE NOT NULL,
    echo       password TEXT NOT NULL,
    echo       fullName TEXT NOT NULL,
    echo       role TEXT NOT NULL,
    echo       isActive INTEGER DEFAULT 1,
    echo       createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    echo       updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    echo     ^);
    echo   `^);
    echo.
    echo   // Verificar si admin ya existe
    echo   const existingAdmin = db.prepare('SELECT * FROM users WHERE email = ?'^).get('admin@example.com'^);
    echo.
    echo   if (existingAdmin^) {
    echo     console.log('ℹ️  Usuario admin@example.com ya existe');
    echo     console.log('   Email: ' + existingAdmin.email^);
    echo     console.log('   Rol: ' + existingAdmin.role^);
    echo   } else {
    echo     // Crear usuario admin
    echo     const password = 'admin123';
    echo     const hashedPassword = bcrypt.hashSync(password, 10^);
    echo     const userId = require('uuid'^).v4(^);
    echo.
    echo     db.prepare(`
    echo       INSERT INTO users (id, email, password, fullName, role, isActive^)
    echo       VALUES (?, ?, ?, ?, ?, 1^)
    echo     `^).run(userId, 'admin@example.com', hashedPassword, 'Administrador del Sistema', 'admin'^);
    echo.
    echo     console.log('✅ Usuario creado exitosamente');
    echo     console.log('📧 Email: admin@example.com');
    echo     console.log('🔑 Password: admin123');
    echo   }
    echo.
    echo   db.close(^);
    echo   console.log('');
    echo   console.log('✅ ¡Listo! Ya puedes iniciar sesión');
    echo.
    echo } catch (error^) {
    echo   console.error('❌ Error:', error.message^);
    echo   process.exit(1^);
    echo }
) > "!TEMP_SCRIPT!"

REM Ejecutar script
set DB_PATH=%DB_PATH%
node "!TEMP_SCRIPT!"

REM Limpiar archivo temporal
del /f /q "!TEMP_SCRIPT!" 2>nul

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║               ✅ CONFIGURACIÓN COMPLETADA                 ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

exit /b 0
