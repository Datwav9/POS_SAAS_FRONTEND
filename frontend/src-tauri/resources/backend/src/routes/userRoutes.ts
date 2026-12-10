import { Router } from "express";
import {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  changePassword
} from "../controllers/userController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

// Solo admin puede gestionar usuarios
router.use(authenticateToken);
router.use(authorizeRoles("admin"));

router.get("/", getAllUsers);
router.post("/", createUser);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);
router.put("/:id/change-password", changePassword);

export default router;
