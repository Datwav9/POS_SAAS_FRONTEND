@echo off
REM Script para compilar TODO automáticamente

setlocal enabledelayedexpansion

echo.
echo 🚀 COMPILANDO POS-SAAS COMPLETO...
echo.

REM Paso 1: Compilar Backend
echo [1/3] 📦 Compilando Backend...
cd frontend\src-tauri\resources\backend
echo.
echo   → npm install...
call npm install
if %errorlevel% neq 0 (
    echo ❌ Error en npm install del backend
    exit /b 1
)

echo.
echo   → npm run build...
call npm run build
if %errorlevel% neq 0 (
    echo ❌ Error compilando backend
    exit /b 1
)
echo ✅ Backend compilado exitosamente
echo.

cd ..\..\..\..\

REM Paso 2: Instalar dependencias Frontend
echo [2/3] 📦 Instalando dependencias Frontend...
cd frontend
echo.
echo   → npm install...
call npm install
if %errorlevel% neq 0 (
    echo ❌ Error en npm install del frontend
    exit /b 1
)
echo ✅ Dependencias frontend instaladas
echo.

REM Paso 3: Compilar Tauri
echo [3/3] 🔨 Compilando Tauri (esto puede tardar 5-10 minutos)...
echo.
echo   → npm run tauri build...
call npm run tauri build
if %errorlevel% neq 0 (
    echo ❌ Error compilando Tauri
    exit /b 1
)
echo ✅ Tauri compilado exitosamente
echo.

cd ..

echo.
echo ✅ ¡COMPILACIÓN COMPLETADA!
echo.
echo 📁 El ejecutable está en:
echo    src-tauri\target\release\bundle\nsis\POS-SAAS_*.exe
echo.
echo 🎉 ¡Listo para distribuir!
echo.
pause
