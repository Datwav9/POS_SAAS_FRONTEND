import { Router } from "express";
import {
  getPrinters,
  getDefaultPrinter,
  getPrinterById,
  detectPrinters,
  savePrinter,
  updatePrinter,
  setDefaultPrinter,
  deletePrinter
} from "../controllers/printerController";

const router = Router();

// Obtener todas las impresoras
router.get("/", getPrinters);

// Detectar impresoras del sistema (DEBE IR ANTES DE /:id)
router.get("/detect", detectPrinters);

// Obtener impresora predeterminada
router.get("/default", getDefaultPrinter);

// Obtener impresora por ID
router.get("/:id", getPrinterById);

// Crear/guardar impresora
router.post("/", savePrinter);

// Actualizar impresora
router.put("/:id", updatePrinter);

// Marcar como predeterminada
router.put("/:id/set-default", setDefaultPrinter);

// Eliminar impresora
router.delete("/:id", deletePrinter);

export default router;
