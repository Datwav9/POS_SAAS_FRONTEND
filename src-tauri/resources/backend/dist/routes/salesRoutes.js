"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const saleController_1 = require("../controllers/saleController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
// Todas las rutas requieren autenticación
router.use(auth_1.authenticateToken);
// Rutas para todos los usuarios autenticados
router.post("/", saleController_1.createSale);
router.get("/", saleController_1.getSales);
router.get("/daily-summary", saleController_1.getDailySummary);
router.get("/:id", saleController_1.getSaleById);
// Rutas solo para admin y gerente
router.put("/:id/cancel", (0, auth_1.authorizeRoles)("admin", "gerente"), saleController_1.cancelSale);
exports.default = router;
