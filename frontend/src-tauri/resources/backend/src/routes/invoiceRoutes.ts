import { Router } from "express";
import {
  getInvoices,
  getInvoiceById,
  createInvoice,
  cancelInvoice,
  downloadXML,
  downloadPDF
} from "../controllers/invoiceController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

router.use(authenticateToken);

// Rutas para todos los usuarios autenticados
router.get("/", authorizeRoles("admin", "gerente"), getInvoices);
router.get("/:id", authorizeRoles("admin", "gerente"), getInvoiceById);
router.get("/:id/xml", authorizeRoles("admin", "gerente"), downloadXML);
router.get("/:id/pdf", authorizeRoles("admin", "gerente"), downloadPDF);

// Rutas para admin
router.post("/", authorizeRoles("admin", "gerente"), createInvoice);
router.put("/:id/cancel", authorizeRoles("admin"), cancelInvoice);

export default router;