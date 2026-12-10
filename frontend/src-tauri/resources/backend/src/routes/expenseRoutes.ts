import { Router } from "express";
import {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseReport
} from "../controllers/expenseController";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
} from "../controllers/expenseCategoryController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

router.use(authenticateToken);
router.use(authorizeRoles("admin", "gerente"));

// Rutas de gastos
router.get("/", getExpenses);
router.post("/", createExpense);
router.put("/:id", updateExpense);
router.delete("/:id", deleteExpense);
router.get("/report", getExpenseReport);

// Rutas de categorías de gastos
router.get("/categories", getCategories);
router.post("/categories", createCategory);
router.put("/categories/:id", updateCategory);
router.delete("/categories/:id", deleteCategory);

export default router;