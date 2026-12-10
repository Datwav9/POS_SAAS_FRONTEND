import { Router } from "express";
import {
  getProducts,
  getProductById,
  getProductByBarcode,
  createProduct,
  updateProduct,
  deleteProduct,
  restoreProduct,
  updateStock,
  generateBarcode
} from "../controllers/productController";
import { uploadProductsFromFile } from "../controllers/productBulkController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";
import multer from "multer";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// Rutas públicas para todos los usuarios autenticados
router.get("/", getProducts);
router.get("/:id", getProductById);
router.get("/barcode/:barcode", getProductByBarcode);

// Rutas solo para admin y gerente
router.post("/", authorizeRoles("admin", "gerente"), createProduct);
router.put("/:id", authorizeRoles("admin", "gerente"), updateProduct);
router.patch("/:id/barcode/generate", authorizeRoles("admin", "gerente"), generateBarcode);
router.delete("/:id", authorizeRoles("admin"), deleteProduct);
router.patch("/:id/restore", authorizeRoles("admin"), restoreProduct);
router.patch("/:id/stock", authorizeRoles("admin", "gerente"), updateStock);

// Ruta para carga masiva (bulk upload)
router.post("/bulk/upload", authorizeRoles("admin"), upload.single("file"), uploadProductsFromFile);

export default router;