"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const categoryController_1 = require("../controllers/categoryController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticateToken);
// Rutas para todos los usuarios autenticados
router.get("/", categoryController_1.getCategories);
router.get("/:id", categoryController_1.getCategoryById);
// Rutas solo para admin y gerente
router.post("/", (0, auth_1.authorizeRoles)("admin", "gerente"), categoryController_1.createCategory);
router.put("/:id", (0, auth_1.authorizeRoles)("admin", "gerente"), categoryController_1.updateCategory);
router.delete("/:id", (0, auth_1.authorizeRoles)("admin"), categoryController_1.deleteCategory);
exports.default = router;
