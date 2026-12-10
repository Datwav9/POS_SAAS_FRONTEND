import { Router } from "express";
import { getDashboardStats } from "../controllers/dashboardController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

// Solo admin y gerente pueden ver el dashboard
router.get("/stats", authenticateToken, authorizeRoles("admin", "gerente"), getDashboardStats);

export default router;