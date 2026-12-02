"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const dashboardController_1 = require("../controllers/dashboardController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
// Solo admin y gerente pueden ver el dashboard
router.get("/stats", auth_1.authenticateToken, (0, auth_1.authorizeRoles)("admin", "gerente"), dashboardController_1.getDashboardStats);
exports.default = router;
