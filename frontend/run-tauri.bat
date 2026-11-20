@echo off
chcp 65001 >nul
cd /d C:\pos\POS_SAAS_FRONTEND\frontend
set PATH=%USERPROFILE%\.cargo\bin;%PATH%

echo Iniciando Tauri en modo desarrollo...
echo Esto puede tomar unos minutos en la primera ejecución...
echo.

npx tauri dev
