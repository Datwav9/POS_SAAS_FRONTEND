@echo off
chcp 65001 >nul
title Tauri Development Server
cd /d C:\pos\POS_SAAS_FRONTEND\frontend
set PATH=%USERPROFILE%\.cargo\bin;%PATH%

echo.
echo ===============================================
echo 🚀 POS-SAAS Tauri Development Server
echo ===============================================
echo.
echo Compilando... (esto toma 10-15 minutos)
echo.

REM Iniciar Vite en background
start "Vite Dev Server" /MIN cmd /c "npm run dev"

REM Esperar un poco para que Vite inicie
timeout /t 3 /nobreak

REM Iniciar Tauri
npx tauri dev

pause
