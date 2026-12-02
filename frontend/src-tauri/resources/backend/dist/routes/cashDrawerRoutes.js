"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const cashDrawerController_1 = require("../controllers/cashDrawerController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
// Todas las rutas requieren autenticación
router.use(auth_1.authenticateToken);
// Rutas para todos los usuarios
router.post("/open", cashDrawerController_1.openDrawer);
router.get("/active", cashDrawerController_1.getActiveDrawer);
router.post("/close", cashDrawerController_1.closeDrawer);
router.get("/history", cashDrawerController_1.getDrawerHistory);
// Rutas solo para admin y gerente
router.get("/report/:date", (0, auth_1.authorizeRoles)("admin", "gerente"), cashDrawerController_1.getDrawerReport);
exports.default = router;
