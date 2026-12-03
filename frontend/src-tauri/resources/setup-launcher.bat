@echo off
REM Script to create launcher.bat in AppData during installation
REM This allows users to start the backend manually if needed

setlocal enabledelayedexpansion

REM Determine AppData path
set "APP_DATA=%APPDATA%"
set "LAUNCHER_DIR=%APP_DATA%\pos-saas"
set "LAUNCHER_BAT=%LAUNCHER_DIR%\launcher.bat"

REM Create AppData directory if it doesn't exist
if not exist "%LAUNCHER_DIR%" (
    mkdir "%LAUNCHER_DIR%"
)

REM Get the installation directory (parent of this script)
set "INSTALL_DIR=%~dp0"

REM Create launcher.bat that starts the backend
(
    echo @echo off
    echo REM POS-SAAS Backend Launcher
    echo REM Starts the Node.js backend server
    echo.
    echo cd /d "%INSTALL_DIR%backend"
    echo.
    echo REM Search for node.exe in PATH
    echo for %%%%X in (node.exe^) do set "NODE_PATH=%%%%~$PATH:X"
    echo.
    echo if not defined NODE_PATH (
    echo     echo.
    echo     echo ERROR: Node.js not found in PATH
    echo     echo Please install Node.js from https://nodejs.org
    echo     echo.
    echo     pause
    echo     exit /b 1
    echo ^)
    echo.
    echo echo Starting POS-SAAS Backend...
    echo echo Backend directory: %INSTALL_DIR%backend
    echo echo.
    echo.
    echo "!NODE_PATH!" dist/index.js
    echo.
    echo if errorlevel 1 (
    echo     echo.
    echo     echo Backend crashed or stopped.
    echo     echo Check the error message above.
    echo     pause
    echo ^)
) > "%LAUNCHER_BAT%"

echo Launcher created at: %LAUNCHER_BAT%
echo You can run this batch file to start the backend manually
echo.
echo Done!
pause
