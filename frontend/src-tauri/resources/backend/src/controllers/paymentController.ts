import { Request, Response } from "express";
import { AppDataSource } from "../config/database";
import { Payment } from "../entities/Payment";
import { Customer } from "../entities/Customer";
import { Sale } from "../entities/Sale";
import { Notification } from "../entities/Notification";
import { broadcastNotification } from "../socket";

const paymentRepo = AppDataSource.getRepository(Payment);
const customerRepo = AppDataSource.getRepository(Customer);
const saleRepo = AppDataSource.getRepository(Sale);
const notificationRepo = AppDataSource.getRepository(Notification);

// Crear un nuevo pago (abono a crédito)
export const createPayment = async (req: Request, res: Response) => {
  try {
    const { customerId, saleId, amount, paymentMethod, notes } = req.body;

    if (!customerId || !amount) {
      return res.status(400).json({ message: "customerId y amount son requeridos" });
    }

    const customer = await customerRepo.findOne({ where: { id: customerId } });
    if (!customer) {
      return res.status(404).json({ message: "Cliente no encontrado" });
    }

    // Validar que el pago no exceda el crédito actual
    if (Number(amount) > Number(customer.currentCredit)) {
      return res.status(400).json({ 
        message: `El monto del pago ($${amount}) no puede ser mayor al crédito actual ($${customer.currentCredit})` 
      });
    }

    // Crear el pago
    const payment = paymentRepo.create({
      customerId,
      saleId: saleId || null,
      amount: Number(amount),
      paymentMethod: paymentMethod || "cash",
      notes: notes || null,
      status: "completed"
    });

    await paymentRepo.save(payment);

    // Actualizar el crédito del cliente (restar el pago)
    customer.currentCredit = Number(customer.currentCredit) - Number(amount);
    await customerRepo.save(customer);

    // Crear notificación de pago registrado
    const notification = notificationRepo.create({
      title: "💳 Pago Registrado",
      message: `Pago de $${amount} registrado para ${customer.name} ${customer.lastName || ''}. Crédito restante: $${customer.currentCredit.toFixed(2)}`,
      type: "payment",
      priority: "medium",
      metadata: { 
        customerId, 
        paymentId: payment.id, 
        amount, 
        customerName: customer.name,
        creditRemaining: customer.currentCredit
      }
    });
    await notificationRepo.save(notification);
    broadcastNotification(notification);

    res.status(201).json({ 
      message: "Pago registrado exitosamente", 
      payment,
      creditRemaining: customer.currentCredit
    });
  } catch (error) {
    console.error("Error al crear pago:", error);
    res.status(500).json({ message: "Error al registrar el pago" });
  }
};

// Obtener pagos de un cliente
export const getCustomerPayments = async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;

    if (!customerId || typeof customerId !== 'string') {
      return res.status(400).json({ message: "customerId inválido" });
    }

    const payments = await paymentRepo.find({
      where: { customerId },
      order: { createdAt: "DESC" },
      relations: ["sale"]
    });

    res.json(payments);
  } catch (error) {
    console.error("Error al obtener pagos:", error);
    res.status(500).json({ message: "Error al obtener pagos" });
  }
};

// Obtener resumen de crédito de un cliente
export const getCustomerCreditSummary = async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;

    if (!customerId || typeof customerId !== 'string') {
      return res.status(400).json({ message: "customerId inválido" });
    }

    const customer = await customerRepo.findOne({ where: { id: customerId } });
    if (!customer) {
      return res.status(404).json({ message: "Cliente no encontrado" });
    }

    // Obtener todas las ventas a crédito
    const creditSales = await saleRepo.find({
      where: { 
        customerId, 
        paymentMethod: "credit" 
      }
    });

    // Calcular total vendido a crédito
    const totalCreditSales = creditSales.reduce((sum, sale) => sum + Number(sale.total), 0);

    // Obtener todos los pagos del cliente
    const payments = await paymentRepo.find({
      where: { customerId }
    });

    // Calcular total pagado
    const totalPaid = payments.reduce((sum, payment) => sum + Number(payment.amount), 0);

    res.json({
      customer: {
        id: customer.id,
        name: customer.name,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone
      },
      creditLimit: customer.creditLimit,
      currentCredit: customer.currentCredit,
      totalCreditSales,
      totalPaid,
      creditUtilization: {
        percentage: customer.creditLimit > 0 ? (Number(customer.currentCredit) / Number(customer.creditLimit) * 100).toFixed(2) : 0,
        available: Number(customer.creditLimit) - Number(customer.currentCredit)
      },
      salesCount: creditSales.length,
      paymentsCount: payments.length
    });
  } catch (error) {
    console.error("Error al obtener resumen de crédito:", error);
    res.status(500).json({ message: "Error al obtener resumen de crédito" });
  }
};

// Obtener todos los pagos (para admin)
export const getAllPayments = async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, customerId } = req.query;

    let query = paymentRepo.createQueryBuilder("payment")
      .leftJoinAndSelect("payment.customer", "customer")
      .leftJoinAndSelect("payment.sale", "sale")
      .orderBy("payment.createdAt", "DESC");

    if (customerId && typeof customerId === 'string') {
      query = query.andWhere("payment.customerId = :customerId", { customerId });
    }

    if (startDate && typeof startDate === 'string') {
      query = query.andWhere("payment.createdAt >= :startDate", { startDate });
    }

    if (endDate && typeof endDate === 'string') {
      query = query.andWhere("payment.createdAt <= :endDate", { endDate });
    }

    const payments = await query.getMany();

    // Calcular estadísticas
    const totalAmount = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const paymentsByMethod = payments.reduce((acc, p) => {
      acc[p.paymentMethod] = (acc[p.paymentMethod] || 0) + Number(p.amount);
      return acc;
    }, {} as Record<string, number>);

    res.json({
      payments,
      summary: {
        totalPayments: payments.length,
        totalAmount,
        paymentsByMethod
      }
    });
  } catch (error) {
    console.error("Error al obtener pagos:", error);
    res.status(500).json({ message: "Error al obtener pagos" });
  }
};

// Cancelar un pago
export const cancelPayment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID inválido" });
    }

    const payment = await paymentRepo.findOne({
      where: { id },
      relations: ["customer"]
    });

    if (!payment) {
      return res.status(404).json({ message: "Pago no encontrado" });
    }

    if (payment.status === "cancelled") {
      return res.status(400).json({ message: "El pago ya está cancelado" });
    }

    // Actualizar el crédito del cliente (devolver el monto pagado)
    const customer = payment.customer;
    customer.currentCredit = Number(customer.currentCredit) + Number(payment.amount);
    await customerRepo.save(customer);

    // Marcar pago como cancelado
    payment.status = "cancelled";
    await paymentRepo.save(payment);

    // Notificación
    const notification = notificationRepo.create({
      title: "🔙 Pago Cancelado",
      message: `Pago de $${payment.amount} cancelado para ${customer.name}. Crédito ajustado a $${customer.currentCredit.toFixed(2)}`,
      type: "payment",
      priority: "medium",
      metadata: { customerId: customer.id, paymentId: payment.id }
    });
    await notificationRepo.save(notification);
    broadcastNotification(notification);

    res.json({ message: "Pago cancelado exitosamente", payment });
  } catch (error) {
    console.error("Error al cancelar pago:", error);
    res.status(500).json({ message: "Error al cancelar pago" });
  }
};
