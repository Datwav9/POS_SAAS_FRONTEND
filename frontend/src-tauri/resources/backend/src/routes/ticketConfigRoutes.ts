import { Router } from "express";
import {
  getTicketConfiguration,
  updateTicketConfiguration
} from "../controllers/ticketConfigController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// Obtener configuración (todos pueden verla)
router.get("/", getTicketConfiguration);

// Actualizar configuración (solo admin y gerente)
router.put("/", authorizeRoles("admin", "gerente"), updateTicketConfiguration);

export default router;
