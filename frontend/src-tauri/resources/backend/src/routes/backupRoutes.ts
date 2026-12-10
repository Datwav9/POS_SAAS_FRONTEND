import { Router } from "express";
import {
  createNewBackup,
  getBackups,
  cleanupBackups,
  downloadBackup,
  restoreFromBackup
} from "../controllers/backupController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

// Ruta pública para crear backup (para testing y automático)
router.post("/create-public", createNewBackup);

// Rutas que requieren autenticación
router.use(authenticateToken);
router.use(authorizeRoles("admin")); // Solo admin puede gestionar backups

router.post("/create", createNewBackup);
router.get("/list", getBackups);
router.delete("/cleanup", cleanupBackups);
router.get("/download/:filename", downloadBackup);
router.post("/restore", restoreFromBackup);

export default router;