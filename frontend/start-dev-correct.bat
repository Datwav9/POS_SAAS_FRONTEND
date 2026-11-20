@echo off
REM Ejecutar Vite y Tauri correctamente en Windows

title POS-SAAS - Iniciando...
color 0A
chcp 65001 >nul

cd /d C:\pos\POS_SAAS_FRONTEND\frontend
set PATH=%USERPROFILE%\.cargo\bin;%PATH%

echo.
echo ╔═══════════════════════════════════════════════════════════════╗
echo ║          POS-SAAS DESKTOP con TAURI - Iniciando...          ║
echo ╚═══════════════════════════════════════════════════════════════╝
echo.

echo [Paso 1/2] Iniciando Vite dev server en puerto 5173...
echo Esto abrirá una ventana separada
echo.

REM Abrir Vite en ventana separada
start "Vite Dev Server" cmd /k "cd /d C:\pos\POS_SAAS_FRONTEND\frontend && npm run dev"

REM Esperar a que Vite inicie
echo Esperando que Vite inicie (5 segundos)...
timeout /t 5 /nobreak

echo.
echo [Paso 2/2] Iniciando Tauri Dev...
echo.

REM Iniciar Tauri (sin beforeDevCommand)
npx tauri dev

pause
