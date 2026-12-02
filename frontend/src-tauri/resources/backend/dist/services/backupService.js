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
const node_cron_1 = __importDefault(require("node-cron"));
const database_1 = require("../config/database");
// Configuración
const BACKUP_DIR = path.join(process.cwd(), 'backups');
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
            'purchases', 'purchase_items', 'expense_categories', 'expenses',
            'invoices', 'payments', 'ticket_configurations', 'inventory_movements'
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
        // Guardar archivo JSON directamente (sin comprimir)
        fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2));
        console.log(`✅ Backup creado: ${fileName}`);
        return filePath;
    }
    catch (error) {
        console.error('❌ Error al crear backup:', error);
        throw error;
    }
};
exports.createBackup = createBackup;
// Limpiar backups antiguos (mayores a 30 días)
const cleanOldBackups = async (daysToKeep = 30) => {
    try {
        const files = fs.readdirSync(BACKUP_DIR);
        const now = Date.now();
        const maxAge = daysToKeep * 24 * 60 * 60 * 1000;
        let deletedCount = 0;
        for (const file of files) {
            if (file.endsWith('.json')) {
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
            if (file.endsWith('.json')) {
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
        // Leer archivo JSON
        const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf-8'));
        console.log(`Restaurando backup del ${backupData.timestamp}`);
        // Desactivar restricciones de clave foránea
        await database_1.AppDataSource.query('PRAGMA foreign_keys = OFF');
        try {
            // Restaurar datos por tabla
            for (const [table, data] of Object.entries(backupData.data)) {
                if (Array.isArray(data) && data.length > 0) {
                    try {
                        // Para SQLite: limpiar tabla
                        await database_1.AppDataSource.query(`DELETE FROM "${table}"`);
                        // Insertar datos
                        for (const row of data) {
                            const columns = Object.keys(row);
                            const values = Object.values(row);
                            const placeholders = columns.map((_, i) => `?`).join(', ');
                            await database_1.AppDataSource.query(`INSERT INTO "${table}" (${columns.join(', ')}) VALUES (${placeholders})`, values);
                        }
                        console.log(`  ✅ Tabla ${table}: ${data.length} registros restaurados`);
                    }
                    catch (error) {
                        console.log(`  ⚠️ Error restaurando tabla ${table}:`, error);
                    }
                }
            }
            console.log('✅ Backup restaurado exitosamente');
        }
        finally {
            // Reactivar restricciones de clave foránea
            await database_1.AppDataSource.query('PRAGMA foreign_keys = ON');
        }
    }
    catch (error) {
        console.error('❌ Error al restaurar backup:', error);
        throw error;
    }
};
exports.restoreBackup = restoreBackup;
// Programar backups automáticos
const scheduleBackups = () => {
    // Backup diario a las 2:00 AM
    node_cron_1.default.schedule('0 2 * * *', async () => {
        console.log('🕐 Ejecutando backup automático diario...');
        try {
            await (0, exports.createBackup)('full');
            await (0, exports.cleanOldBackups)(30);
        }
        catch (error) {
            console.error('Error en backup automático:', error);
        }
    });
    console.log('⏰ Backup scheduler iniciado (diario a las 2:00 AM)');
};
exports.scheduleBackups = scheduleBackups;
