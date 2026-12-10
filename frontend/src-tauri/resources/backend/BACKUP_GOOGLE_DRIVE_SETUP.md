# Configuración de Backup Automático con Google Drive

## Cambios Realizados

✅ **Hora del Backup**: Ahora se ejecuta automáticamente a las **7:30 PM** (19:30) diarios
✅ **Backup Automático**: Se realiza sin necesidad de intervención manual
✅ **Google Drive**: Los backups se suben automáticamente a Google Drive en una carpeta llamada "POS-SAAS Backups"
✅ **Respaldo Local**: Los backups también se guardan localmente en la carpeta `/backups`

## Paso 1: Crear Credenciales en Google Cloud Console

1. Ve a [Google Cloud Console](https://console.cloud.google.com)
2. Crea un nuevo proyecto o selecciona uno existente
3. Habilita la API de Google Drive:
   - Ve a "APIs y servicios" → "Biblioteca"
   - Busca "Google Drive API"
   - Haz clic en "Habilitar"

4. Crea credenciales:
   - Ve a "APIs y servicios" → "Credenciales"
   - Haz clic en "Crear credenciales" → "OAuth 2.0 - ID de cliente"
   - Tipo de aplicación: **Aplicación de escritorio**
   - Descarga el archivo JSON

## Paso 2: Configurar las Credenciales Localmente

1. Renombra el archivo JSON descargado a `google-credentials.json`
2. Colócalo en la raíz del proyecto backend:
   ```
   C:\pos\POS-SAAS-BACKEND\google-credentials.json
   ```

## Paso 3: Autorizar la Aplicación

La primera vez que se ejecute un backup automático (a las 7:30 PM), la aplicación:
- Abrirá una ventana del navegador
- Te pedirá que autorices el acceso a Google Drive
- Guardará un token de acceso en `google-token.json`

**Alternativa Manual**: Ejecuta un backup manualmente para autorizar:
```bash
npm run build
npm start
# Espera a que el backend inicie
# Haz una petición POST a http://localhost:3000/api/backup
```

## Paso 4: Verificar que Funciona

Después de las 7:30 PM:
- Revisa la consola del backend para ver logs de backup
- Ve a tu Google Drive
- Busca la carpeta "POS-SAAS Backups"
- Verás el archivo ZIP del backup

## Logs Esperados

```
⏰ Backup scheduler iniciado (diario a las 7:30 PM)
🕐 Ejecutando backup automático diario a las 7:30 PM...
📦 Creando backup: full_backup_20231122_1930.json
  ✅ Tabla users: 5 registros
  ✅ Tabla products: 31 registros
  ✅ Tabla sales: 2 registros
  ✅ Tabla cash_drawers: 1 registros
✅ Backup creado: full_backup_20231122_1930.json
✅ Backup comprimido: backups/full_backup_20231122_1930.zip (45234 bytes)
☁️ Backup subido a Google Drive: full_backup_20231122_1930.zip
   Link: https://drive.google.com/file/d/ARCHIVO_ID/view
✅ Limpieza completada: 0 backups eliminados
✅ Backup automático completado
```

## Funcionalidades

### Backup Automático (7:30 PM)
- Se ejecuta automáticamente todos los días
- Crea un backup completo (.zip)
- Lo sube a Google Drive
- Elimina backups más antiguos de 30 días

### Backups Locales
- Se guardan en: `C:\pos\POS-SAAS-BACKEND\backups\`
- Se mantienen durante 30 días
- Se comprimen automáticamente en ZIP

### Endpoints API Disponibles

```bash
# Crear backup manual
POST /api/backup

# Obtener lista de backups
GET /api/backup

# Descargar backup
GET /api/backup/download/:filename

# Restaurar desde backup
POST /api/backup/restore
Body: { "filename": "full_backup_20231122_1930.zip" }

# Limpiar backups antiguos
POST /api/backup/cleanup
```

## Solución de Problemas

### "Google credentials no encontrados"
- Asegúrate de tener el archivo `google-credentials.json` en la raíz del proyecto backend

### "Error cargando Google Drive auth"
- Verifica que el archivo `google-credentials.json` sea válido
- Intenta crear nuevas credenciales en Google Cloud Console

### El backup se hace pero no se sube a Google Drive
- Revisa los logs del backend para ver el error específico
- Verifica que tengas permisos en Google Drive
- El backup se guarda localmente aunque falle Google Drive

## Cambios en el Código

**Archivo**: `src/services/backupService.ts`

```typescript
// Cambios principales:
1. ✅ Agregadas importaciones de Google API
2. ✅ Cambio de hora: 0 2 * * * → 30 19 * * * (7:30 PM)
3. ✅ Función uploadToGoogleDrive() - Sube archivos a Google Drive
4. ✅ Función loadGoogleDriveAuth() - Carga autenticación
5. ✅ createBackup() - Ahora intenta subir a Google Drive automáticamente
```

## Notas de Seguridad

⚠️ **No commitees estas archivos**:
- `google-credentials.json` - Contiene credenciales sensibles
- `google-token.json` - Token de acceso

Ya están en `.gitignore`, pero verifica que no se commiteen accidentalmente.

## Resumen

| Función | Antes | Ahora |
|---------|-------|-------|
| Hora del Backup | 2:00 AM | 7:30 PM (19:30) |
| Almacenamiento | Solo local | Local + Google Drive |
| Manual | ✅ | ✅ |
| Automático | ✅ | ✅ |
| Restauración | ✅ | ✅ |

---

¿Tienes alguna duda? Los backups se harán automáticamente a las 7:30 PM sin necesidad de hacer nada más.
