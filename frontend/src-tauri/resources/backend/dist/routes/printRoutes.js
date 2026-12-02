"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const printController_1 = require("../controllers/printController");
const router = (0, express_1.Router)();
// POST - Imprimir documento a impresora específica
router.post("/document", printController_1.printDocument);
// GET - Obtener estado de una impresora
router.get("/:name/status", printController_1.getPrinterStatus);
exports.default = router;
