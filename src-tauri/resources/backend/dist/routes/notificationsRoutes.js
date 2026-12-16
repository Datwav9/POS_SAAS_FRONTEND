"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const notificationController_1 = require("../controllers/notificationController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
// Todas las rutas requieren autenticación
router.use(auth_1.authenticateToken);
// Rutas disponibles
router.get("/", notificationController_1.getNotifications);
router.put("/:id/read", notificationController_1.markAsRead);
router.put("/read-all", notificationController_1.markAllAsRead);
router.post("/generate", (0, auth_1.authorizeRoles)("admin", "gerente"), notificationController_1.generateNotifications);
router.delete("/cleanup", (0, auth_1.authorizeRoles)("admin"), notificationController_1.cleanupOldNotifications);
exports.default = router;
