# 🔧 Guía Manual de Build - Sin pkg

## ✅ Cambios realizados:

1. ✅ Removido `pkg` del `package.json` del backend
2. ✅ Eliminado `backend.exe`
3. ✅ Configurado Tauri para ejecutar `node dist/index.js` directamente
4. ✅ Actualizado workflow de GitHub Actions

---

## 🚀 Requisitos para compilar:

- **Node.js 20+** instalado y en PATH
- **Rust** (instalado con `rustup`)
- **Windows 10/11** (para compilar en Windows)

---

## 📦 Proceso de Build Local (Windows)

### Paso 1: Compilar el Backend

```powershell
cd C:\pos\POS_SAAS_FRONTEND\frontend\src-tauri\resources\backend
npm install
npm run build
```

Este paso:
- Instala dependencias de Node.js
- Compila TypeScript → JavaScript en la carpeta `dist/`

**Resultado esperado**: Carpeta `dist/` llena de archivos `.js`

---

### Paso 2: Preparar Frontend

```powershell
cd C:\pos\POS_SAAS_FRONTEND\frontend
npm install
```

---

### Paso 3: Compilar la App Tauri

```powershell
cd C:\pos\POS_SAAS_FRONTEND\frontend
npm run tauri build
```

Este paso:
1. Compila React → archivo estático con Vite
2. Compila el código Rust de Tauri
3. Genera el instalador NSIS
4. Crea el `.exe` en: `src-tauri/target/release/bundle/nsis/`

**Tiempo esperado**: 5-10 minutos (depende de tu PC)

---

## 🎯 Resultado Final

El ejecutable se genera en:
```
C:\pos\POS_SAAS_FRONTEND\frontend\src-tauri\target\release\bundle\nsis\POS-SAAS_*.exe
```

---

## 🔄 ¿Cómo funciona en runtime?

1. **Usuario ejecuta el `.exe` instalador** → Se instala la app
2. **Usuario abre la app Tauri** → Se ejecuta `main.rs`
3. **Tauri busca** `resources/backend/dist/index.js`
4. **Tauri ejecuta**: `node dist/index.js` automáticamente
5. **Backend se inicia** en puerto 3000
6. **Frontend se comunica** con backend vía `localhost:3000`

---

## ⚙️ Requisitos en la máquina del usuario final

✅ **Node.js** debe estar instalado (cualquier versión 18+)

Si el usuario no tiene Node.js, verá error al abrir la app.

---

## 🐛 Troubleshooting

### Error: "node: command not found"
**Solución**: El usuario debe instalar Node.js desde https://nodejs.org/

### Error: "Cannot find module..."
**Solución**: Vuelve a compilar desde el paso 1

### El backend no inicia
**Verificar**:
- Que `dist/` existe y tiene archivos `.js`
- Que `node_modules/` está en `resources/backend/`
- Revisa los logs de Tauri en la consola

---

## 📝 GitHub Actions (CI/CD)

El workflow automático (`tauri-build.yml`) ahora:

1. Instala Node.js 20
2. Compila el backend: `npm run build`
3. Instala dependencias frontend
4. Compila Tauri: `npm run tauri build`
5. Sube el `.exe` como artefacto

✅ Cambio: Ahora el workflow compila el backend en lugar de usar un pre-compilado

---

## 🎉 ¡Listo!

El proyecto ahora:
- ✅ No depende de `pkg` (más simple y flexible)
- ✅ Usa Node.js nativo en la máquina
- ✅ Es más fácil de debuggear
- ✅ Las actualizaciones del backend son más simples
