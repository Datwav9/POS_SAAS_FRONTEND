import { Request, Response } from "express";
import { createBackup, getBackupsList, cleanOldBackups, restoreBackup } from "../services/backupService";
import * as fs from 'fs';
import * as path from 'path';

// Crear un nuevo backup
export const createNewBackup = async (req: Request, res: Response) => {
  try {
    const type = (req.body?.type || 'full') as 'full' | 'schema' | 'data';
    const backupPath = await createBackup(type);
    
    res.json({
      message: "Backup creado exitosamente",
      backupPath: path.basename(backupPath)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al crear backup" });
  }
};

// Obtener lista de backups
export const getBackups = async (req: Request, res: Response) => {
  try {
    const backups = await getBackupsList();
    res.json(backups);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener backups" });
  }
};

// Limpiar backups antiguos
export const cleanupBackups = async (req: Request, res: Response) => {
  try {
    await cleanOldBackups(30);
    res.json({ message: "Backups antiguos eliminados" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al limpiar backups" });
  }
};

// Descargar backup
export const downloadBackup = async (req: Request, res: Response) => {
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
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al descargar backup" });
  }
};

// Restaurar backup
export const restoreFromBackup = async (req: Request, res: Response) => {
  try {
    const { filename } = req.body;
    
    if (!filename || typeof filename !== 'string') {
      return res.status(400).json({ message: "Nombre de archivo inválido" });
    }
    
    const backupPath = path.join(process.cwd(), 'backups', filename);
    
    if (!fs.existsSync(backupPath)) {
      return res.status(404).json({ message: "Backup no encontrado" });
    }
    
    await restoreBackup(backupPath);
    res.json({ message: "Backup restaurado exitosamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al restaurar backup" });
  }
};