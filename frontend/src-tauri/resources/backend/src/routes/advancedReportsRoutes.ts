import { Router } from "express";
import {
  getSalesReport,
  getTopProductsReport,
  getTopCustomersReport,
  getProfitReport,
  getInventoryReport,
  getSalesByHourReport,
  getSalesByWeekdayReport,
  exportToPDF
} from "../controllers/advancedReportsController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

router.use(authenticateToken);
router.use(authorizeRoles("admin", "gerente"));

router.get("/sales", getSalesReport);
router.get("/top-products", getTopProductsReport);
router.get("/top-customers", getTopCustomersReport);
router.get("/profit", getProfitReport);
router.get("/inventory", getInventoryReport);
router.get("/by-hour", getSalesByHourReport);
router.get("/by-weekday", getSalesByWeekdayReport);
router.get("/export-pdf", exportToPDF);

export default router;