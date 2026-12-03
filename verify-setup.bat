@echo off
REM Script para verificar que todo está listo para compilar

echo.
echo 🔍 Verificando setup de compilación...
echo.

REM Verificar Node.js
echo [1/5] Verificando Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js NO está instalado o NO está en PATH
    echo 📥 Descárgalo de: https://nodejs.org/
    exit /b 1
) else (
    echo ✅ Node.js encontrado:
    node --version
)

REM Verificar npm
echo [2/5] Verificando npm...
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm NO está disponible
    exit /b 1
) else (
    echo ✅ npm encontrado:
    npm --version
)

REM Verificar Rust
echo [3/5] Verificando Rust...
rustc --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Rust NO está instalado
    echo 📥 Descárgalo de: https://rustup.rs/
    exit /b 1
) else (
    echo ✅ Rust encontrado:
    rustc --version
)

REM Verificar carpeta backend
echo [4/5] Verificando carpeta backend...
if not exist "frontend\src-tauri\resources\backend\package.json" (
    echo ❌ No se encontró: frontend\src-tauri\resources\backend\package.json
    exit /b 1
) else (
    echo ✅ Backend package.json encontrado
)

REM Verificar carpeta frontend
echo [5/5] Verificando carpeta frontend...
if not exist "frontend\package.json" (
    echo ❌ No se encontró: frontend\package.json
    exit /b 1
) else (
    echo ✅ Frontend package.json encontrado
)

echo.
echo ✅ ¡TODO VERIFICADO! Listo para compilar.
echo.
echo 📋 Próximo paso: Ejecutar build-all.bat
echo.
