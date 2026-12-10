import { Router } from "express";
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
} from "../controllers/categoryController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

router.use(authenticateToken);

// Rutas para todos los usuarios autenticados
router.get("/", getCategories);
router.get("/:id", getCategoryById);

// Rutas solo para admin y gerente
router.post("/", authorizeRoles("admin", "gerente"), createCategory);
router.put("/:id", authorizeRoles("admin", "gerente"), updateCategory);
router.delete("/:id", authorizeRoles("admin"), deleteCategory);

export default router;