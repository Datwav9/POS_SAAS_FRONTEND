"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const customerController_1 = require("../controllers/customerController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticateToken);
// Rutas para todos los usuarios autenticados
router.get("/", customerController_1.getCustomers);
router.get("/inactive", (0, auth_1.authorizeRoles)("admin"), customerController_1.getInactiveCustomers);
router.get("/:id", customerController_1.getCustomerById);
router.get("/:id/purchases", customerController_1.getCustomerPurchaseHistory);
// Rutas solo para admin y gerente
router.post("/", (0, auth_1.authorizeRoles)("admin", "gerente"), customerController_1.createCustomer);
router.put("/:id", (0, auth_1.authorizeRoles)("admin", "gerente"), customerController_1.updateCustomer);
router.delete("/:id", (0, auth_1.authorizeRoles)("admin"), customerController_1.deleteCustomer);
router.patch("/:id/reactivate", (0, auth_1.authorizeRoles)("admin"), customerController_1.reactivateCustomer);
exports.default = router;
