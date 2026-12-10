import { Router } from "express";
import {
  getPurchases,
  getPurchaseById,
  createPurchase,
  cancelPurchase,
  updatePurchaseStatus,
  updatePaymentStatus,
  getProductsBySupplier,
  getLowStockProductsBySupplier,
  getTodaysSalesForReordering,
  createBulkPurchaseOrders
} from "../controllers/purchaseController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

router.use(authenticateToken);
router.use(authorizeRoles("admin", "gerente"));

router.get("/", getPurchases);
router.post("/", createPurchase);
router.get("/low-stock", getLowStockProductsBySupplier);
router.get("/todays-sales/for-reordering", getTodaysSalesForReordering);
router.post("/bulk-orders/create", createBulkPurchaseOrders);
router.get("/supplier/:supplierId/products", getProductsBySupplier);
router.put("/:id/status", updatePurchaseStatus);
router.put("/:id/payment-status", updatePaymentStatus);
router.put("/:id/cancel", cancelPurchase);
router.get("/:id", getPurchaseById);

export default router;