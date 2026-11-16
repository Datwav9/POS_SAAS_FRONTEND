# 🚀 POS-SAAS Desktop (Tauri)

Guía de desarrollo y compilación para la versión de escritorio de POS-SAAS usando Tauri.

## 📋 Requisitos Previos

- ✅ Node.js 18+ (ya tienes v26.5.1)
- ✅ Rust 1.98.0+ (ya instalado)
- ✅ Visual Studio Build Tools (para compilación en Windows)
- ✅ Backend POS-SAAS ejecutándose en `http://localhost:3000`

## 🛠️ Estructura del Proyecto

```
POS_SAAS_FRONTEND/frontend/
├── src/                      # Código React (sin cambios)
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── contexts/
│   └── main.tsx             # ✨ Actualizado para Tauri
├── src-tauri/               # 🆕 Backend Rust de Tauri
│   ├── src/
│   │   ├── main.rs         # Entry point
│   │   └── lib.rs          # Funciones Rust
│   ├── Cargo.toml          # Dependencias Rust
│   └── tauri.conf.json     # Configuración de Tauri
├── vite.config.ts          # ✨ Actualizado para Tauri
├── package.json            # ✨ Con scripts de Tauri
└── .env.tauri              # 🆕 Variables de entorno Tauri
```

## 🚀 Cómo Ejecutar en Desarrollo

### 1. Asegúrate que el backend está corriendo

```bash
# En otra terminal, en C:\pos\POS-SAAS-BACKEND
npm run dev
# Servidor debe estar en http://localhost:3000
```

### 2. Ejecutar Tauri en modo desarrollo

```bash
cd C:\pos\POS_SAAS_FRONTEND\frontend

# Opción 1: Usar script npm
npm run tauri-dev

# Opción 2: Usar CLI directo
npx tauri dev
```

La primera vez tardará un poco (compilar Rust). Luego verás:
- ✅ Ventana de Tauri abrirse automáticamente
- ✅ Hot reload funciona (cambios en React se reflejan inmediatamente)
- ✅ Tu app conectada al backend en localhost:3000

## 🏗️ Compilar Ejecutable

### Generar .exe instalable (Release)

```bash
cd C:\pos\POS_SAAS_FRONTEND\frontend
npm run tauri-build
```

**Resultado:** `src-tauri\target\release\`
- `pos-saas.exe` - Ejecutable portable
- `pos-saas_x64-setup.nsis.zip` - Instalador NSIS
- `pos-saas_x64_en-US.msi` - Instalador MSI

### Compilar en Debug (más rápido)

```bash
npm run tauri-build:debug
```

## 🔧 Configuración

### Variables de Entorno

Editar `.env.tauri`:
```env
VITE_API_URL=http://localhost:3000/api
VITE_TAURI=true
```

### Configuración de Ventana

Editar `src-tauri/tauri.conf.json`:
- Tamaño: ancho 1400px, alto 800px
- Mínimo: 800x600px
- Redimensionable: sí
- Fullscreen: no

## 📦 Tamaño de la Aplicación

- **Sin compilar:** ~70MB (en `src-tauri/target/release`)
- **Instalador MSI:** ~40MB
- **En disco:** ~100MB (después de instalar)
- **Memoria en ejecución:** 50-150MB

## 🔌 Periféricos

Tauri puede usar periféricos de dos formas:

### 1. Directo (Recommended)
- Lector de código de barras: Funciona como teclado USB ✅
- Impresora térmica: Vía drivers Windows ✅
- Caja de dinero (cash drawer): Vía Serial o USB ✅

### 2. Via Backend Node.js
Si necesitas control más fino:
```rust
// En src-tauri/src/lib.rs
#[tauri::command]
async fn print_ticket(content: String) -> Result<String, String> {
  // Llamar al backend Node.js via HTTP
  // o usar librerías Rust de impresión
}
```

## 🐛 Troubleshooting

### "Tauri no reconoce Rust"
```bash
# Actualizar Rust
rustup update stable
# Verificar instalación
rustc --version
cargo --version
```

### "npm run tauri-dev no funciona"
```bash
# Limpiar caché
rm -r src-tauri/target/
npm install
npm run tauri-dev
```

### "No se conecta al backend"
- ✅ Verificar que backend está en `http://localhost:3000`
- ✅ Verificar CORS en backend
- ✅ Ver logs en DevTools: Ctrl+Shift+I

### "Ventana muy pequeña / grande"
Editar en `src-tauri/tauri.conf.json`:
```json
"width": 1400,
"height": 800
```

## 📝 Logs y Debugging

En desarrollo, presiona: **Ctrl + Shift + I** para abrir DevTools

Ver logs de Rust en consola:
```bash
# En terminal donde corre tauri dev
# Busca líneas con [tauri] o [LOG]
```

## 🚀 Siguiente Paso: Distribución

Cuando estés listo para distribuir:

1. **Actualización Automática:**
   - Configurar en `tauri.conf.json`
   - Usar endpoint de actualización

2. **Code Signing:**
   - Firmar ejecutable con certificado

3. **Distribución:**
   - Subir a servidor para descargas
   - Usar Windows Update si lo deseas

## 📚 Recursos

- [Documentación oficial de Tauri](https://tauri.app/)
- [Tauri API Reference](https://docs.rs/tauri/latest/tauri/)
- [Ejemplos de Tauri](https://github.com/tauri-apps/tauri/tree/dev/examples)

---

**¿Problemas o dudas?** Contacta al equipo de desarrollo.
