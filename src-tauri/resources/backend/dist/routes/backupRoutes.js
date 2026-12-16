"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const backupController_1 = require("../controllers/backupController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
// Ruta pública para crear backup (para testing y automático)
router.post("/create-public", backupController_1.createNewBackup);
// Rutas que requieren autenticación
router.use(auth_1.authenticateToken);
router.use((0, auth_1.authorizeRoles)("admin")); // Solo admin puede gestionar backups
router.post("/create", backupController_1.createNewBackup);
router.get("/list", backupController_1.getBackups);
router.delete("/cleanup", backupController_1.cleanupBackups);
router.get("/download/:filename", backupController_1.downloadBackup);
router.post("/restore", backupController_1.restoreFromBackup);
exports.default = router;
