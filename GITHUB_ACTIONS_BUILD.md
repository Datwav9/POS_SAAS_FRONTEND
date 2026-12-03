# 📋 GitHub Actions Build Guide - Backend Manual Setup

## ✅ Resumen del Proceso

Como no puedes compilar localmente (AppLocker de Windows), **TODO se compila en GitHub Actions**.

El workflow automáticamente:
1. ✅ Compila el backend (TypeScript → JavaScript)
2. ✅ Instala dependencias del backend
3. ✅ Instala dependencias del frontend
4. ✅ Compila Tauri (que incluye el backend)
5. ✅ Genera el `.exe` instalador

---

## 🎯 Qué archivos necesita el `.exe` final

Cuando Tauri empaqueta todo, incluye en `resources/backend/`:

```
resources/backend/
├── dist/              ← Código compilado (TypeScript → JavaScript)
│   ├── index.js
│   ├── config/
│   ├── controllers/
│   ├── entities/
│   ├── middlewares/
│   ├── routes/
│   ├── services/
│   ├── socket/
│   └── utils/
├── node_modules/      ← Dependencias instaladas
│   ├── express/
│   ├── typeorm/
│   ├── pg/
│   ├── sqlite3/
│   ├── cors/
│   └── [muchas más...]
├── .env               ← Configuración del backend
├── data/              ← Carpeta de datos (se crea en runtime)
└── package.json       ← (ya está en git)
```

---

## 🔄 Flujo en GitHub Actions

### Step 1: Compile Backend
```yaml
cd frontend/src-tauri/resources/backend
npm install       # Instala node_modules/
npm run build     # Compila TypeScript → dist/
```

**Resultado**: 
- ✅ `dist/` generado
- ✅ `node_modules/` generado

### Step 2: Prepare Backend Resources
```yaml
Valida que existan:
- dist/
- node_modules/
```

### Step 3: Install Frontend Dependencies
```yaml
cd frontend
npm install
```

### Step 4: Build Tauri App
```yaml
cd frontend
npm run tauri build
```

**Resultado**:
- Vite compila React → archivo estático
- Rust compila código Tauri
- Empaqueta TODO (incluyendo `resources/backend/`)
- Genera NSIS installer
- Crea: `frontend/src-tauri/target/release/bundle/nsis/POS-SAAS_*.exe`

---

## 🚀 Cómo usar

### 1. Push a GitHub (rama `main` o `tauri_develop`)
```bash
git add .
git commit -m "Cambios"
git push origin main
```

### 2. GitHub Actions se ejecuta automáticamente
- Ve a: `https://github.com/Datwav9/POS-SAAS-FRONTEND/actions`
- Espera a que termine el workflow
- Si tiene ✅, el `.exe` está listo

### 3. Descargar el `.exe`
- En la workflow run → `Artifacts` → `pos-saas-exe`
- Descarga: `POS-SAAS_*.exe`

---

## 📋 Trigger del Workflow

El workflow se ejecuta automáticamente cuando:
- 📌 Push a rama `main`
- 📌 Push a rama `tauri_develop`
- 🔘 Manual: en GitHub Actions → "Run workflow"

---

## ⚠️ Requisitos en la máquina del usuario final

Cuando el usuario instale y use el `.exe`:

```
✅ Windows 10/11
✅ Node.js 18+ instalado
❌ No necesita TypeScript
❌ No necesita Rust
❌ No necesita pkg
```

Si el usuario no tiene Node.js, verá error como:
```
❌ Error al lanzar backend: node: command not found
⚠️ Verifica que Node.js esté instalado y en PATH
```

---

## 🔍 Verificación

Después de que GitHub Actions termina:

1. ✅ Descargar el `.exe`
2. ✅ Instalar en máquina con Node.js
3. ✅ Abrir la app
4. ✅ Backend debería iniciar automáticamente
5. ✅ Frontend debería conectar a `http://localhost:3000`

---

## 🐛 Troubleshooting en GitHub Actions

### Error: "npm ERR! 404 Not Found"
**Causa**: Problemas de conectividad
**Solución**: Reintenta manualmente en GitHub Actions

### Error: "rustc not found"
**Causa**: Rust no se instaló correctamente
**Solución**: El workflow tiene `dtolnay/rust-toolchain@stable`, debería funcionar

### Error: "Cannot find module..."
**Causa**: npm install falló
**Solución**: 
1. Verifica que `frontend/src-tauri/resources/backend/package.json` está correcto
2. Reintenta el workflow

### El `.exe` no incluye backend
**Causa**: `dist/` o `node_modules/` no existe
**Verificar**:
- Paso "Compile Backend" completó exitosamente
- Paso "Prepare Backend Resources" pasó validaciones

---

## 📝 Monitoreo de Compilaciones

Puedes ver el estado de las compilaciones en:
```
https://github.com/Datwav9/POS-SAAS-FRONTEND/actions
```

Cada push genera una nueva compilación que puedes monitorear en tiempo real.

---

## 🎉 Ventajas de este setup

✅ **Sin compilación local** - Todo en GitHub Actions
✅ **Consistente** - Mismo entorno siempre
✅ **Automático** - Se compila con cada push
✅ **Rastreable** - Puedes ver logs de cada paso
✅ **Escalable** - Fácil agregar pasos adicionales

---

**Versión**: 1.0
**Fecha**: 2024
**Estado**: ✅ Ready for GitHub Actions
