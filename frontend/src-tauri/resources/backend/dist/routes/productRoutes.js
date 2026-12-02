"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const productController_1 = require("../controllers/productController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
// Todas las rutas requieren autenticación
router.use(auth_1.authenticateToken);
// Rutas públicas para todos los usuarios autenticados
router.get("/", productController_1.getProducts);
router.get("/:id", productController_1.getProductById);
router.get("/barcode/:barcode", productController_1.getProductByBarcode);
// Rutas solo para admin y gerente
router.post("/", (0, auth_1.authorizeRoles)("admin", "gerente"), productController_1.createProduct);
router.put("/:id", (0, auth_1.authorizeRoles)("admin", "gerente"), productController_1.updateProduct);
router.patch("/:id/barcode/generate", (0, auth_1.authorizeRoles)("admin", "gerente"), productController_1.generateBarcode);
router.delete("/:id", (0, auth_1.authorizeRoles)("admin"), productController_1.deleteProduct);
router.patch("/:id/restore", (0, auth_1.authorizeRoles)("admin"), productController_1.restoreProduct);
router.patch("/:id/stock", (0, auth_1.authorizeRoles)("admin", "gerente"), productController_1.updateStock);
exports.default = router;
