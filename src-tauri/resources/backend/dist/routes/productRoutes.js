"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const productController_1 = require("../controllers/productController");
const productBulkController_1 = require("../controllers/productBulkController");
const auth_1 = require("../middlewares/auth");
const multer_1 = __importDefault(require("multer"));
const router = (0, express_1.Router)();
const upload = (0, multer_1.default)({ storage: multer_1.default.memoryStorage() });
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
// Ruta para carga masiva (bulk upload)
router.post("/bulk/upload", (0, auth_1.authorizeRoles)("admin"), upload.single("file"), productBulkController_1.uploadProductsFromFile);
exports.default = router;
