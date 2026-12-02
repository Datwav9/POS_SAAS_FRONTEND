"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.scheduleBackups = exports.restoreBackup = exports.getBackupsList = exports.cleanOldBackups = exports.createBackup = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const extract_zip_1 = __importDefault(require("extract-zip"));
const node_cron_1 = __importDefault(require("node-cron"));
const database_1 = require("../config/database");
const googleapis_1 = require("googleapis");
const local_auth_1 = require("@google-cloud/local-auth");
const archiverModule = require('archiver');
const ZipArchive = archiverModule.ZipArchive;
// Configuración
const BACKUP_DIR = path.join(process.cwd(), 'backups');
const CREDENTIALS_PATH = path.join(process.cwd(), 'google-credentials.json');
const TOKEN_PATH = path.join(process.cwd(), 'google-token.json');
const SCOPES = ['https://www.googleapis.com/auth/drive'];
// Asegurar que el directorio de backups existe
if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
}
// Generar nombre de archivo
const getBackupFileName = (type = 'full') => {
    const date = new Date();
    const timestamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}_${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}`;
    return `${type}_backup_${timestamp}.json`;
};
// Cargar o crear credenciales de Google
let googleDriveAuth = null;
const loadGoogleDriveAuth = async () => {
    try {
        if (!fs.existsSync(CREDENTIALS_PATH)) {
            console.log('⚠️ Google credentials no encontrados en:', CREDENTIALS_PATH);
            console.log('Para usar Google Drive, coloca el archivo de credenciales en esa ubicación');
            return null;
        }
        if (!googleDriveAuth) {
            // Eliminar token antiguo para forzar nueva autorización si cambió el scope
            if (fs.existsSync(TOKEN_PATH)) {
                try {
                    fs.unlinkSync(TOKEN_PATH);
                    console.log('🔄 Regenerando token de Google con permisos actualizados...');
                }
                catch (err) {
                    // Ignorar errores al eliminar
                }
            }
            googleDriveAuth = await (0, local_auth_1.authenticate)({
                scopes: SCOPES,
                keyfilePath: CREDENTIALS_PATH,
            });
        }
        return googleDriveAuth;
    }
    catch (error) {
        console.error('❌ Error cargando Google Drive auth:', error);
        return null;
    }
};
// Subir backup a Google Drive
const uploadToGoogleDrive = async (filePath) => {
    try {
        const auth = await loadGoogleDriveAuth();
        if (!auth) {
            console.log('⚠️ Google Drive no configurado, backup guardado localmente');
            return false;
        }
        const drive = googleapis_1.google.drive({ version: 'v3', auth });
        const fileName = path.basename(filePath);
        // Buscar carpeta "POS-SAAS Backups" o crearla
        let folderId = null;
        try {
            const folders = await drive.files.list({
                q: "name='POS-SAAS Backups' and mimeType='application/vnd.google-apps.folder' and trashed=false",
                spaces: 'drive',
                pageSize: 1,
                fields: 'files(id, name)',
            });
            if (folders.data.files && folders.data.files.length > 0) {
                folderId = folders.data.files[0].id;
            }
            else {
                // Crear carpeta
                const folder = await drive.files.create({
                    requestBody: {
                        name: 'POS-SAAS Backups',
                        mimeType: 'application/vnd.google-apps.folder',
                    },
                    fields: 'id',
                });
                folderId = folder.data.id;
                console.log(`📁 Carpeta POS-SAAS Backups creada en Google Drive`);
            }
        }
        catch (error) {
            console.error('Error al buscar/crear carpeta:', error);
            return false;
        }
        // Subir archivo
        const fileMetadata = {
            name: fileName,
            parents: folderId ? [folderId] : undefined,
        };
        const media = {
            mimeType: 'application/zip',
            body: fs.createReadStream(filePath),
        };
        const response = await drive.files.create({
            requestBody: fileMetadata,
            media: media,
            fields: 'id, name, webViewLink',
        });
        console.log(`☁️ Backup subido a Google Drive: ${fileName}`);
        console.log(`   Link: ${response.data.webViewLink}`);
        return true;
    }
    catch (error) {
        console.error('❌ Error subiendo a Google Drive:', error);
        return false;
    }
};
// Exportar datos a JSON
const createBackup = async (type = 'full') => {
    try {
        const fileName = getBackupFileName(type);
        const filePath = path.join(BACKUP_DIR, fileName);
        console.log(`📦 Creando backup: ${fileName}`);
        const backupData = {
            timestamp: new Date().toISOString(),
            type,
            data: {}
        };
        // Obtener todas las tablas
        const tables = [
            'users', 'categories', 'products', 'sales', 'sale_items',
            'cash_drawers', 'customers', 'notifications', 'suppliers',
            'purchases', 'purchase_items', 'expense_categories', 'expenses'
        ];
        for (const table of tables) {
            try {
                const data = await database_1.AppDataSource.query(`SELECT * FROM "${table}"`);
                backupData.data[table] = data;
                console.log(`  ✅ Tabla ${table}: ${data.length} registros`);
            }
            catch (error) {
                console.log(`  ⚠️ Tabla ${table} no encontrada o error`);
            }
        }
        // Guardar archivo JSON
        fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2));
        console.log(`✅ Backup creado: ${fileName}`);
        // Comprimir el backup
        const zipPath = await compressBackup(filePath);
        // Eliminar el archivo JSON original
        fs.unlinkSync(filePath);
        // Intentar subir a Google Drive (desactivado por ahora - configurar después)
        // uploadToGoogleDrive(zipPath).catch(err => {
        //   console.error('Error en upload a Google Drive:', err);
        // });
        return zipPath;
    }
    catch (error) {
        console.error('❌ Error al crear backup:', error);
        throw error;
    }
};
exports.createBackup = createBackup;
// Comprimir backup
const compressBackup = (filePath) => {
    return new Promise((resolve, reject) => {
        const zipPath = filePath.replace('.json', '.zip');
        const output = fs.createWriteStream(zipPath);
        const archive = new ZipArchive({
            zlib: { level: 9 }
        });
        output.on('close', () => {
            console.log(`✅ Backup comprimido: ${zipPath} (${archive.pointer()} bytes)`);
            resolve(zipPath);
        });
        archive.on('error', (err) => {
            reject(err);
        });
        archive.pipe(output);
        archive.file(filePath, { name: path.basename(filePath) });
        archive.finalize();
    });
};
// Limpiar backups antiguos (mayores a 30 días)
const cleanOldBackups = async (daysToKeep = 30) => {
    try {
        const files = fs.readdirSync(BACKUP_DIR);
        const now = Date.now();
        const maxAge = daysToKeep * 24 * 60 * 60 * 1000;
        let deletedCount = 0;
        for (const file of files) {
            if (file.endsWith('.zip')) {
                const filePath = path.join(BACKUP_DIR, file);
                const stats = fs.statSync(filePath);
                const fileAge = now - stats.mtimeMs;
                if (fileAge > maxAge) {
                    fs.unlinkSync(filePath);
                    deletedCount++;
                    console.log(`🗑️ Backup antiguo eliminado: ${file}`);
                }
            }
        }
        console.log(`✅ Limpieza completada: ${deletedCount} backups eliminados`);
    }
    catch (error) {
        console.error('❌ Error al limpiar backups:', error);
    }
};
exports.cleanOldBackups = cleanOldBackups;
// Obtener lista de backups disponibles
const getBackupsList = async () => {
    try {
        const files = fs.readdirSync(BACKUP_DIR);
        const backups = [];
        for (const file of files) {
            if (file.endsWith('.zip')) {
                const filePath = path.join(BACKUP_DIR, file);
                const stats = fs.statSync(filePath);
                backups.push({
                    name: file,
                    size: stats.size,
                    date: stats.mtime,
                    path: filePath
                });
            }
        }
        backups.sort((a, b) => b.date.getTime() - a.date.getTime());
        return backups;
    }
    catch (error) {
        console.error('❌ Error al obtener lista de backups:', error);
        return [];
    }
};
exports.getBackupsList = getBackupsList;
// Restaurar backup desde JSON
const restoreBackup = async (backupPath) => {
    try {
        console.log(`🔄 Restaurando backup: ${backupPath}`);
        const tempDir = path.join(BACKUP_DIR, 'temp_restore');
        // Crear directorio temporal
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
        }
        // Extraer ZIP
        await (0, extract_zip_1.default)(backupPath, { dir: tempDir });
        // Buscar archivo JSON
        const files = fs.readdirSync(tempDir);
        const jsonFile = files.find(f => f.endsWith('.json'));
        if (!jsonFile) {
            throw new Error('No se encontró archivo JSON en el backup');
        }
        const jsonPath = path.join(tempDir, jsonFile);
        const backupData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
        console.log(`Restaurando backup del ${backupData.timestamp}`);
        // Restaurar datos por tabla
        for (const [table, data] of Object.entries(backupData.data)) {
            if (Array.isArray(data) && data.length > 0) {
                try {
                    // Limpiar tabla
                    await database_1.AppDataSource.query(`TRUNCATE TABLE "${table}" RESTART IDENTITY CASCADE`);
                    // Insertar datos
                    for (const row of data) {
                        const columns = Object.keys(row);
                        const values = Object.values(row);
                        const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
                        await database_1.AppDataSource.query(`INSERT INTO "${table}" (${columns.join(', ')}) VALUES (${placeholders})`, values);
                    }
                    console.log(`  ✅ Tabla ${table}: ${data.length} registros restaurados`);
                }
                catch (error) {
                    console.log(`  ⚠️ Error restaurando tabla ${table}:`, error);
                }
            }
        }
        // Limpiar directorio temporal
        fs.rmSync(tempDir, { recursive: true, force: true });
        console.log('✅ Backup restaurado exitosamente');
    }
    catch (error) {
        console.error('❌ Error al restaurar backup:', error);
        throw error;
    }
};
exports.restoreBackup = restoreBackup;
// Programar backups automáticos
const scheduleBackups = () => {
    // Backup diario a las 7:30 PM (19:30)
    node_cron_1.default.schedule('30 19 * * *', async () => {
        console.log('🕐 Ejecutando backup automático diario a las 7:30 PM...');
        try {
            await (0, exports.createBackup)('full');
            await (0, exports.cleanOldBackups)(30);
            console.log('✅ Backup automático completado');
        }
        catch (error) {
            console.error('❌ Error en backup automático:', error);
        }
    });
    console.log('⏰ Backup scheduler iniciado (diario a las 7:30 PM)');
};
exports.scheduleBackups = scheduleBackups;
