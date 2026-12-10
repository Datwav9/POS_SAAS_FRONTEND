import express from "express";
import { 
  createPayment, 
  getCustomerPayments, 
  getCustomerCreditSummary, 
  getAllPayments,
  cancelPayment 
} from "../controllers/paymentController";

const router = express.Router();

// Crear nuevo pago
router.post("/", createPayment);

// Obtener pagos de un cliente
router.get("/customer/:customerId", getCustomerPayments);

// Obtener resumen de crédito de un cliente
router.get("/credit-summary/:customerId", getCustomerCreditSummary);

// Obtener todos los pagos (admin)
router.get("/", getAllPayments);

// Cancelar un pago
router.put("/:id/cancel", cancelPayment);

export default router;
