"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const invoiceController_1 = require("../controllers/invoiceController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticateToken);
// Rutas para todos los usuarios autenticados
router.get("/", (0, auth_1.authorizeRoles)("admin", "gerente"), invoiceController_1.getInvoices);
router.get("/:id", (0, auth_1.authorizeRoles)("admin", "gerente"), invoiceController_1.getInvoiceById);
router.get("/:id/xml", (0, auth_1.authorizeRoles)("admin", "gerente"), invoiceController_1.downloadXML);
router.get("/:id/pdf", (0, auth_1.authorizeRoles)("admin", "gerente"), invoiceController_1.downloadPDF);
// Rutas para admin
router.post("/", (0, auth_1.authorizeRoles)("admin", "gerente"), invoiceController_1.createInvoice);
router.put("/:id/cancel", (0, auth_1.authorizeRoles)("admin"), invoiceController_1.cancelInvoice);
exports.default = router;
