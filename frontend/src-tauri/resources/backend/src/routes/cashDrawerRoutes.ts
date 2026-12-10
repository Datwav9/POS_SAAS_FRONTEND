import { Router } from "express";
import {
  openDrawer,
  getActiveDrawer,
  closeDrawer,
  getDrawerHistory,
  getDrawerReport
} from "../controllers/cashDrawerController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// Rutas para todos los usuarios
router.post("/open", openDrawer);
router.get("/active", getActiveDrawer);
router.post("/close", closeDrawer);
router.get("/history", getDrawerHistory);

// Rutas solo para admin y gerente
router.get("/report/:date", authorizeRoles("admin", "gerente"), getDrawerReport);

export default router;