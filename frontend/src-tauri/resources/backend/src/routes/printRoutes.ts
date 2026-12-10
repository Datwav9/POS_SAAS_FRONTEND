import { Router } from "express";
import { printDocument, getPrinterStatus } from "../controllers/printController";

const router = Router();

// POST - Imprimir documento a impresora específica
router.post("/document", printDocument);

// GET - Obtener estado de una impresora
router.get("/:name/status", getPrinterStatus);

export default router;
