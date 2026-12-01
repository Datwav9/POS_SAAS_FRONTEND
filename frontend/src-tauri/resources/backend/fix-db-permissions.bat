@echo off
REM Script para fijar permisos de la BD SQLite
chcp 65001 > nul
setlocal enabledelayedexpansion

set DB_PATH=%LOCALAPPDATA%\POS-SAAS\data\pos-saas.db
set DATA_DIR=%LOCALAPPDATA%\POS-SAAS\data

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║          REPARANDO PERMISOS DE LA BASE DE DATOS           ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

echo Ruta: %DB_PATH%
echo.

REM Verificar si existe
if not exist "%DB_PATH%" (
    echo ❌ Archivo no encontrado: %DB_PATH%
    echo.
    pause
    exit /b 1
)

echo Quitando atributo de solo lectura...
attrib -R "%DB_PATH%"

echo Fijando permisos con icacls...
icacls "%DATA_DIR%" /grant:r "%USERNAME%":(F) /T /C /Q 2>nul

echo.
echo ✅ Permisos reparados
echo.
echo Ahora intenta iniciar launcher.bat de nuevo
echo.
pause
