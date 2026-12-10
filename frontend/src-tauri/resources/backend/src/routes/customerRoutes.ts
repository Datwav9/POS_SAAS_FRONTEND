import { Router } from "express";
import {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerPurchaseHistory,
  reactivateCustomer,
  getInactiveCustomers
} from "../controllers/customerController";
import { authenticateToken, authorizeRoles } from "../middlewares/auth";

const router = Router();

router.use(authenticateToken);

// Rutas para todos los usuarios autenticados
router.get("/", getCustomers);
router.get("/inactive", authorizeRoles("admin"), getInactiveCustomers);
router.get("/:id", getCustomerById);
router.get("/:id/purchases", getCustomerPurchaseHistory);

// Rutas solo para admin y gerente
router.post("/", authorizeRoles("admin", "gerente"), createCustomer);
router.put("/:id", authorizeRoles("admin", "gerente"), updateCustomer);
router.delete("/:id", authorizeRoles("admin"), deleteCustomer);
router.patch("/:id/reactivate", authorizeRoles("admin"), reactivateCustomer);

export default router;