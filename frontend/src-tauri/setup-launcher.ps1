# Script de post-instalación para configurar launcher.bat y acceso directo
# Este script se ejecuta después de que Tauri instale la aplicación

$appDataPath = "$env:LOCALAPPDATA\POS-SAAS"
$launcherBatPath = "$appDataPath\launcher.bat"
$desktopPath = [System.IO.Path]::Combine($env:USERPROFILE, "Desktop")
$shortcutPath = "$desktopPath\POS-SAAS.lnk"

# Crear carpeta si no existe
if (-not (Test-Path $appDataPath)) {
    New-Item -Path $appDataPath -ItemType Directory -Force | Out-Null
    Write-Host "Carpeta creada: $appDataPath"
}

# Crear launcher.bat
$launcherContent = @'
@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0resources\backend"

REM Lanzar backend en ventana separada
start "POS-SAAS Backend" "C:\Program Files\nodejs\node.exe" dist\index.js

REM Esperar a que inicie
timeout /t 5 /nobreak

REM Lanzar la app
start "" "%~dp0pos-saas.exe"

exit /b
'@

Set-Content -Path $launcherBatPath -Value $launcherContent -Encoding ASCII
Write-Host "Launcher.bat creado: $launcherBatPath"

# Crear acceso directo en el escritorio
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortCut($shortcutPath)
$shortcut.TargetPath = $launcherBatPath
$shortcut.WorkingDirectory = $appDataPath
$shortcut.Description = "Iniciar POS-SAAS"
$shortcut.WindowStyle = 7  # Minimizado
$shortcut.Save()
Write-Host "Acceso directo creado: $shortcutPath"

Write-Host "¡Instalación completada!"
