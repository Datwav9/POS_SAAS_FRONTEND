@echo off
REM Generar .EXE de POS-SAAS con Tauri
REM Este script compila el backend, frontend y genera el ejecutable

setlocal enabledelayedexpansion

echo.
echo ========================================
echo   🚀 GENERADOR DE EXE - POS SAAS
echo ========================================
echo.

REM 1. Compilar Backend
echo [1/4] 📦 Compilando backend...
cd C:\pos\POS-SAAS-BACKEND
call npm run build
if errorlevel 1 (
    echo ❌ Error compilando backend
    pause
    exit /b 1
)
echo ✅ Backend compilado

REM 2. Ir al frontend
echo.
echo [2/4] 📱 Preparando frontend...
cd C:\pos\POS_SAAS_FRONTEND\frontend

REM 3. Compilar frontend
echo [3/4] 🎨 Compilando frontend...
call npm run vite-build
if errorlevel 1 (
    echo ❌ Error compilando frontend
    pause
    exit /b 1
)
echo ✅ Frontend compilado

REM 4. Generar .EXE
echo.
echo [4/4] ⚙️  Generando .EXE con Tauri (esto puede tardar 10-15 minutos)...
call npm run tauri-build
if errorlevel 1 (
    echo ❌ Error generando .EXE
    pause
    exit /b 1
)
echo ✅ .EXE generado

REM Mostrar resultado
echo.
echo ========================================
echo   ✅ ¡EXE GENERADO EXITOSAMENTE!
echo ========================================
echo.
echo 📁 Ubicación: 
echo    C:\pos\POS_SAAS_FRONTEND\frontend\src-tauri\target\release\
echo.
echo 📦 Archivo principal:
echo    POS-SAAS.exe
echo.
echo 📊 También encontrarás instaladores en:
echo    - bundle\msi\
echo    - bundle\nsis\
echo.
pause
