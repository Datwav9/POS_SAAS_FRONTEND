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
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteBackup = exports.restoreFromBackup = exports.downloadBackup = exports.cleanupBackups = exports.getBackups = exports.createNewBackup = void 0;
const backupService_1 = require("../services/backupService");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
// Crear un nuevo backup
const createNewBackup = async (req, res) => {
    try {
        const type = req.body?.type || 'full';
        const backupPath = await (0, backupService_1.createBackup)(type);
        res.json({
            success: true,
            message: "Backup creado exitosamente",
            backupPath: path.basename(backupPath)
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error al crear backup"
        });
    }
};
exports.createNewBackup = createNewBackup;
// Obtener lista de backups
const getBackups = async (req, res) => {
    try {
        const backups = await (0, backupService_1.getBackupsList)();
        res.json(backups);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener backups" });
    }
};
exports.getBackups = getBackups;
// Limpiar backups antiguos
const cleanupBackups = async (req, res) => {
    try {
        await (0, backupService_1.cleanOldBackups)(30);
        res.json({ message: "Backups antiguos eliminados" });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al limpiar backups" });
    }
};
exports.cleanupBackups = cleanupBackups;
// Descargar backup
const downloadBackup = async (req, res) => {
    try {
        const { filename } = req.params;
        if (!filename || typeof filename !== 'string') {
            return res.status(400).json({ message: "Nombre de archivo inválido" });
        }
        const backupPath = path.join(process.cwd(), 'backups', filename);
        if (!fs.existsSync(backupPath)) {
            return res.status(404).json({ message: "Backup no encontrado" });
        }
        res.download(backupPath, filename);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al descargar backup" });
    }
};
exports.downloadBackup = downloadBackup;
// Restaurar backup
const restoreFromBackup = async (req, res) => {
    try {
        const { filename } = req.body;
        if (!filename || typeof filename !== 'string') {
            return res.status(400).json({ message: "Nombre de archivo inválido" });
        }
        const backupPath = path.join(process.cwd(), 'backups', filename);
        if (!fs.existsSync(backupPath)) {
            return res.status(404).json({ message: "Backup no encontrado" });
        }
        await (0, backupService_1.restoreBackup)(backupPath);
        res.json({ message: "Backup restaurado exitosamente" });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al restaurar backup" });
    }
};
exports.restoreFromBackup = restoreFromBackup;
// Eliminar backup
const deleteBackup = async (req, res) => {
    try {
        const { filename } = req.params;
        if (!filename || typeof filename !== 'string') {
            return res.status(400).json({ message: "Nombre de archivo inválido" });
        }
        const backupPath = path.join(process.cwd(), 'backups', filename);
        if (!fs.existsSync(backupPath)) {
            return res.status(404).json({ message: "Backup no encontrado" });
        }
        fs.unlinkSync(backupPath);
        console.log(`🗑️ Backup eliminado: ${filename}`);
        res.json({
            success: true,
            message: "Backup eliminado exitosamente"
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error al eliminar backup"
        });
    }
};
exports.deleteBackup = deleteBackup;
