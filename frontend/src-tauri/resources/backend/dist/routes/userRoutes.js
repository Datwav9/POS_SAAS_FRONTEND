"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userController_1 = require("../controllers/userController");
const auth_1 = require("../middlewares/auth");
const router = (0, express_1.Router)();
// Solo admin puede gestionar usuarios
router.use(auth_1.authenticateToken);
router.use((0, auth_1.authorizeRoles)("admin"));
router.get("/", userController_1.getAllUsers);
router.post("/", userController_1.createUser);
router.put("/:id", userController_1.updateUser);
router.delete("/:id", userController_1.deleteUser);
router.put("/:id/change-password", userController_1.changePassword);
exports.default = router;
