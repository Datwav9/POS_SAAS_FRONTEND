@echo off
REM Script para ejecutar POS-SAAS con Tauri en modo desarrollo
REM Método simplificado

title POS-SAAS Desktop - Tauri Dev
color 0A
chcp 65001 >nul

cd /d C:\pos\POS_SAAS_FRONTEND\frontend

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║           POS-SAAS DESKTOP - TAURI DEV MODE               ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

REM Configurar PATH para Rust
set PATH=%USERPROFILE%\.cargo\bin;%PATH%

REM Verificar que Rust está disponible
echo [1/3] Verificando Rust...
rustc --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Error: Rust no encontrado
    echo Instalar desde: https://rustup.rs/
    pause
    exit /b 1
)
echo ✓ Rust OK
echo.

REM Instalar dependencias si no existen
if not exist node_modules (
    echo [2/3] Instalando dependencias npm...
    call npm install
    if errorlevel 1 (
        echo ❌ Error en npm install
        pause
        exit /b 1
    )
    echo ✓ Dependencias instaladas
) else (
    echo [2/3] Dependencias ya instaladas
)
echo.

REM Ejecutar Tauri
echo [3/3] Iniciando Tauri en modo desarrollo...
echo.
echo ========================================
echo Esperando compilación (2-3 minutos)...
echo ========================================
echo.

npx tauri dev --verbose

if errorlevel 1 (
    echo.
    echo ❌ Error durante la ejecución
    echo Ver documentación: TROUBLESHOOTING_TAURI.md
    pause
)
