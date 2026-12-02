"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const paymentController_1 = require("../controllers/paymentController");
const router = express_1.default.Router();
// Crear nuevo pago
router.post("/", paymentController_1.createPayment);
// Obtener pagos de un cliente
router.get("/customer/:customerId", paymentController_1.getCustomerPayments);
// Obtener resumen de crédito de un cliente
router.get("/credit-summary/:customerId", paymentController_1.getCustomerCreditSummary);
// Obtener todos los pagos (admin)
router.get("/", paymentController_1.getAllPayments);
// Cancelar un pago
router.put("/:id/cancel", paymentController_1.cancelPayment);
exports.default = router;
