# 🎯 Guía de Compilación y Distribución del Instalador POS-SAAS

## 📋 Cambios Realizados

He actualizado la configuración de Tauri para incluir scripts de post-instalación automáticos:

### Archivos Creados/Modificados:

1. **`setup-launcher.bat`** - Script batch mejorado que:
   - Crea la carpeta `C:\Users\[TU_USUARIO]\AppData\Local\POS-SAAS`
   - Genera automáticamente `launcher.bat` en esa carpeta
   - Crea un acceso directo en el Escritorio
   - Se ejecuta con una interfaz bonita en español

2. **`setup-launcher.ps1`** - Script PowerShell para crear accesos directos

3. **`POST_INSTALACION.txt`** - Instrucciones amigables para el usuario

4. **`tauri.conf.json`** - Actualizado para incluir los scripts en los recursos

---

## 🚀 Pasos para Generar el Nuevo .exe

### PASO 1: Cambiar a rama tauri_develop (si aún no estás)

```powershell
cd C:\pos\POS_SAAS_FRONTEND\frontend
git checkout tauri_develop
```

### PASO 2: Verificar que el backend esté listo

Asegúrate de que tengas:
- `C:\pos\POS_SAAS_FRONTEND\frontend\src-tauri\resources\backend\dist` (compilado)
- `C:\pos\POS_SAAS_FRONTEND\frontend\src-tauri\resources\backend\.env` (configurado)
- `C:\pos\POS_SAAS_FRONTEND\frontend\src-tauri\resources\backend\package.json`

### PASO 3: Ejecutar la compilación

Abre `cmd.exe` como **Administrador** y ejecuta:

```cmd
cd C:\pos\POS_SAAS_FRONTEND\frontend
npm run tauri-build
```

⏱️ **Tiempo estimado: 2-3 minutos**

### PASO 4: Ubicación de los instaladores

Una vez compilado, encontrarás los archivos aquí:

**Instalador NSIS (Recomendado):**
```
C:\pos\POS_SAAS_FRONTEND\frontend\src-tauri\target\release\bundle\nsis\POS-SAAS_0.1.0_x64-setup.exe
```

**Instalador MSI:**
```
C:\pos\POS_SAAS_FRONTEND\frontend\src-tauri\target\release\bundle\msi\POS-SAAS_0.1.0_x64_en-US.msi
```

---

## 📦 Flujo de Instalación para el Usuario Final

### 1. Ejecutar el instalador (.exe o .msi)
```
Haz doble clic en POS-SAAS_0.1.0_x64-setup.exe
```

### 2. El instalador copia los archivos
- Copia la aplicación a: `C:\Program Files\pos-saas` (o similar)
- Incluye el backend en: `C:\Program Files\pos-saas\resources\backend`

### 3. Ejecutar setup-launcher.bat
Encontrarás en la carpeta de instalación un archivo llamado **setup-launcher.bat**

Haz doble clic para ejecutarlo. Esto:
- ✅ Crea `C:\Users\[TU_USUARIO]\AppData\Local\POS-SAAS\launcher.bat`
- ✅ Crea acceso directo "POS-SAAS" en el Escritorio
- ✅ Se ejecuta con interfaz amigable en español

### 4. Usar el acceso directo
Encontrarás en tu Escritorio un acceso directo **"POS-SAAS"**

Cada vez que hagas clic:
- 🎯 Inicia el backend automáticamente
- 🎯 Abre la aplicación después de 5 segundos
- 🎯 Ambas se cierran juntas

---

## 🛠️ Troubleshooting

### Problema: "No se puede ejecutar el script"
**Solución:** Click derecho en `setup-launcher.bat` → "Ejecutar como administrador"

### Problema: El backend no inicia
**Solución:** Verifica que Node.js esté instalado en `C:\Program Files\nodejs\node.exe`

### Problema: Puerto 3000 en uso
**Solución:** Cambia el puerto en el `.env` del backend:
```env
PORT=3001
```

---

## 📝 Notas Importantes

1. El `setup-launcher.bat` debe ejecutarse **UNA SOLA VEZ** después de instalar
2. Luego, siempre usa el acceso directo "POS-SAAS" del Escritorio
3. El launcher.bat está en AppData para persistencia entre actualizaciones

---

## ✨ ¡Listo para Distribuir!

Ya tienes dos instaladores listos para distribución:
- `POS-SAAS_0.1.0_x64-setup.exe` (NSIS - Recomendado)
- `POS-SAAS_0.1.0_x64_en-US.msi` (MSI - Alternativa)

Ambos incluyen el setup automático integrado. 🚀
