import { Router } from "express";
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  generateNotifications,
  cleanupOldNotifications
} from "../controllers/notificationController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// Rutas disponibles
router.get("/", getNotifications);
router.put("/:id/read", markAsRead);
router.put("/read-all", markAllAsRead);
router.post("/generate", authorizeRoles("admin", "gerente"), generateNotifications);
router.delete("/cleanup", authorizeRoles("admin"), cleanupOldNotifications);

export default router;