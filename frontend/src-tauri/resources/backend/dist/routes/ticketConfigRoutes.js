"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ticketConfigController_1 = require("../controllers/ticketConfigController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
// Todas las rutas requieren autenticación
router.use(auth_1.authenticateToken);
// Obtener configuración (todos pueden verla)
router.get("/", ticketConfigController_1.getTicketConfiguration);
// Actualizar configuración (solo admin y gerente)
router.put("/", (0, auth_1.authorizeRoles)("admin", "gerente"), ticketConfigController_1.updateTicketConfiguration);
exports.default = router;
