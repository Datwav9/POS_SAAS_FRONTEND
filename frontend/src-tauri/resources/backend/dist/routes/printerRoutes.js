"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const printerController_1 = require("../controllers/printerController");
const router = (0, express_1.Router)();
// Obtener todas las impresoras
router.get("/", printerController_1.getPrinters);
// Detectar impresoras del sistema (DEBE IR ANTES DE /:id)
router.get("/detect", printerController_1.detectPrinters);
// Obtener impresora predeterminada
router.get("/default", printerController_1.getDefaultPrinter);
// Obtener impresora por ID
router.get("/:id", printerController_1.getPrinterById);
// Crear/guardar impresora
router.post("/", printerController_1.savePrinter);
// Actualizar impresora
router.put("/:id", printerController_1.updatePrinter);
// Marcar como predeterminada
router.put("/:id/set-default", printerController_1.setDefaultPrinter);
// Eliminar impresora
router.delete("/:id", printerController_1.deletePrinter);
exports.default = router;
