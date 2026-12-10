import { Router } from "express";
import {
  createSale,
  getSales,
  getSaleById,
  cancelSale,
  getDailySummary
} from "../controllers/saleController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// Rutas para todos los usuarios autenticados
router.post("/", createSale);
router.get("/", getSales);
router.get("/daily-summary", getDailySummary);
router.get("/:id", getSaleById);

// Rutas solo para admin y gerente
router.put("/:id/cancel", authorizeRoles("admin", "gerente"), cancelSale);

export default router;