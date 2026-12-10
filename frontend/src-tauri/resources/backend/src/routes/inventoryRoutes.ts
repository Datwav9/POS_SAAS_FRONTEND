import { Router } from "express";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";
import {
  searchProduct,
  addStock,
  getMovements,
  getStockSummary
} from "../controllers/inventoryController";

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// Buscar producto por barcode, nombre o número de parte
router.get("/search", searchProduct);

// Ingresar stock a un producto
router.post("/add-stock", authorizeRoles("admin", "gerente", "almacen"), addStock);

// Obtener historial de movimientos
router.get("/movements", authorizeRoles("admin", "gerente", "almacen"), getMovements);

// Obtener resumen de stock
router.get("/summary", authorizeRoles("admin", "gerente", "almacen"), getStockSummary);

export default router;
