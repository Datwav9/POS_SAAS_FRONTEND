# 🔧 Guía Completa: Configurar Google Drive para Backups

## 📋 Requisitos
- Cuenta de Google (Gmail o Workspace)
- Acceso a Google Cloud Console
- 5-10 minutos

---

## ✅ PASO 1: Crear Proyecto en Google Cloud Console

### 1.1 Ir a Google Cloud Console
1. Abre [https://console.cloud.google.com](https://console.cloud.google.com)
2. Inicia sesión con tu cuenta de Google

### 1.2 Crear nuevo proyecto
1. Haz clic en el selector de proyectos (arriba a la izquierda)
2. Haz clic en **"NUEVO PROYECTO"**
3. Nombre: `POS-SAAS Backup`
4. Haz clic en **"CREAR"**
5. Espera a que se cree (1-2 minutos)
6. Selecciona el proyecto

---

## ✅ PASO 2: Habilitar Google Drive API

### 2.1 Buscar y habilitar API
1. En Google Cloud Console, ve a **"APIs y servicios"** → **"Biblioteca"**
2. Busca `Google Drive API`
3. Haz clic en la opción de **Google Drive API**
4. Haz clic en **"HABILITAR"**
5. Espera a que se habilite (10-30 segundos)

---

## ✅ PASO 3: Crear Credenciales OAuth 2.0

### 3.1 Ir a Credenciales
1. Ve a **"APIs y servicios"** → **"Credenciales"**

### 3.2 Crear credencial
1. Haz clic en **"+ Crear credenciales"**
2. Selecciona **"OAuth 2.0 - ID de cliente"**

### 3.3 Configurar consentimiento de OAuth
*Si es la primera vez, verás un aviso:*
1. Haz clic en **"CONFIGURAR PANTALLA DE CONSENTIMIENTO"**
2. Selecciona **"Externo"** (si es una cuenta personal)
3. Haz clic en **"CREAR"**

#### 3.3.1 Llenar formulario de consentimiento
- **Nombre de la app**: `POS-SAAS Backup`
- **Email del usuario**: Tu email de Google
- **Email de soporte**: Tu email de Google
- Haz clic en **"GUARDAR Y CONTINUAR"**

#### 3.3.2 Ámbitos
1. Haz clic en **"Agregar o quitar ámbitos"**
2. Busca `Google Drive API`
3. Selecciona: **`See, edit, create, and delete all of your Google Drive files`**
4. Haz clic en **"ACTUALIZAR"**
5. Haz clic en **"GUARDAR Y CONTINUAR"**

#### 3.3.3 Usuarios de prueba
1. Haz clic en **"Agregar usuarios"**
2. Ingresa tu email de Google
3. Haz clic en **"AGREGAR"**
4. Haz clic en **"GUARDAR Y CONTINUAR"**

5. Revisa el resumen y haz clic en **"VOLVER A PANEL"**

---

## ✅ PASO 4: Descargar Archivo de Credenciales

### 4.1 Crear ID de cliente
1. Ve a **"APIs y servicios"** → **"Credenciales"**
2. Haz clic en **"+ Crear credenciales"**
3. Selecciona **"OAuth 2.0 - ID de cliente"**
4. Tipo de aplicación: **"Aplicación de escritorio"**
5. Nombre: `POS-SAAS Backup Desktop`
6. Haz clic en **"CREAR"**

### 4.2 Descargar JSON
1. Se mostrará una ventana modal con el cliente
2. Haz clic en el icono de **descargar** (flecha hacia abajo)
3. Se descargará un archivo JSON
4. Haz clic en **"CERRAR"**

---

## ✅ PASO 5: Colocar el Archivo en el Proyecto

### 5.1 Renombrar archivo
1. Ve a tu carpeta de Descargas
2. Busca el archivo descargado (nombre: `client_secret_*.json`)
3. Renómbralo a: **`google-credentials.json`**

### 5.2 Copiar a la carpeta del proyecto
1. Copia el archivo `google-credentials.json`
2. Pégalo en:
   ```
   C:\pos\POS-SAAS-BACKEND\
   ```
   
   La ruta final debe ser:
   ```
   C:\pos\POS-SAAS-BACKEND\google-credentials.json
   ```

---

## ✅ PASO 6: Primera Autenticación

### Opción A: Esperar a las 7:30 PM
El cron job se ejecutará automáticamente y:
1. Se abrirá una ventana del navegador
2. Deberás hacer clic en "Permitir" para autorizar
3. Se guardará el token automáticamente

### Opción B: Probar Manualmente Ahora
1. Abre PowerShell o cmd
2. Ejecuta:
   ```bash
   curl -X POST http://localhost:3000/api/backup
   ```
3. Se abrirá una ventana del navegador
4. Autoriza haciendo clic en "Permitir"

---

## ✅ Verificar que Funciona

### Método 1: Revisar Logs del Backend
1. Abre la consola del backend
2. Deberías ver logs como:
   ```
   ☁️ Backup subido a Google Drive: full_backup_20231122_1930.zip
   Link: https://drive.google.com/file/d/ARCHIVO_ID/view
   ```

### Método 2: Verificar en Google Drive
1. Ve a [https://drive.google.com](https://drive.google.com)
2. Busca la carpeta **"POS-SAAS Backups"**
3. Verás tus archivos de backup (.zip)

---

## 🐛 Solución de Problemas

### "Google credentials no encontrados"
**Solución**: Verifica que el archivo esté en la ubicación correcta
```
C:\pos\POS-SAAS-BACKEND\google-credentials.json
```

### "Error cargando Google Drive auth"
**Solución**: 
- Verifica que el archivo `google-credentials.json` sea válido
- Intenta crear nuevas credenciales en Google Cloud Console

### El backup se hace pero no se sube
**Solución**: 
- Revisa los logs del backend para el error específico
- Verifica permisos en Google Drive
- El backup se guarda localmente aunque falle Google Drive

### No se abre el navegador para autorizar
**Solución**: 
- Si es servidor, usa la opción manual con curl
- O autoriza manualmente visitando el link en los logs

---

## 📊 Resumen de lo que hace

| Acción | Frecuencia | Horario |
|--------|-----------|---------|
| Crear Backup | Diario | 7:30 PM |
| Comprimir | Con cada backup | Automático |
| Subir a Drive | Con cada backup | Automático |
| Eliminar viejos | Diario | 7:30 PM |
| Guardar local | Con cada backup | Automático |

---

## ✨ Resultado Final

Después de configurar, tu sistema:
- ✅ Hace backup automático a las 7:30 PM
- ✅ Lo comprime en ZIP
- ✅ Lo sube a Google Drive automáticamente
- ✅ Guarda copias locales por 30 días
- ✅ Te muestra el link de acceso en los logs

¡Listo! 🎉

---

**¿Necesitas ayuda?**
- Revisa los logs del backend: `npm start`
- Consulta la documentación técnica: `BACKUP_GOOGLE_DRIVE_SETUP.md`
