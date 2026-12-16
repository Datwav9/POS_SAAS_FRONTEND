"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const expenseController_1 = require("../controllers/expenseController");
const expenseCategoryController_1 = require("../controllers/expenseCategoryController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticateToken);
router.use((0, auth_1.authorizeRoles)("admin", "gerente"));
// Rutas de gastos
router.get("/", expenseController_1.getExpenses);
router.post("/", expenseController_1.createExpense);
router.put("/:id", expenseController_1.updateExpense);
router.delete("/:id", expenseController_1.deleteExpense);
router.get("/report", expenseController_1.getExpenseReport);
// Rutas de categorías de gastos
router.get("/categories", expenseCategoryController_1.getCategories);
router.post("/categories", expenseCategoryController_1.createCategory);
router.put("/categories/:id", expenseCategoryController_1.updateCategory);
router.delete("/categories/:id", expenseCategoryController_1.deleteCategory);
exports.default = router;
