"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const inventoryController_1 = require("../controllers/inventoryController");
const router = (0, express_1.Router)();
// Todas las rutas requieren autenticación
router.use(auth_1.authenticateToken);
// Buscar producto por barcode, nombre o número de parte
router.get("/search", inventoryController_1.searchProduct);
// Ingresar stock a un producto
router.post("/add-stock", (0, auth_1.authorizeRoles)("admin", "gerente", "almacen"), inventoryController_1.addStock);
// Obtener historial de movimientos
router.get("/movements", (0, auth_1.authorizeRoles)("admin", "gerente", "almacen"), inventoryController_1.getMovements);
// Obtener resumen de stock
router.get("/summary", (0, auth_1.authorizeRoles)("admin", "gerente", "almacen"), inventoryController_1.getStockSummary);
exports.default = router;
