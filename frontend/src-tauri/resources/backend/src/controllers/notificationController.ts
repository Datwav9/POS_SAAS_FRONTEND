import { Request, Response } from "express";
import { AppDataSource } from "../config/database";
import { Notification } from "../entities/Notification";
import { Product } from "../entities/Product";
import { Customer } from "../entities/Customer";
import { LessThan } from "typeorm";

const notificationRepo = AppDataSource.getRepository(Notification);
const productRepo = AppDataSource.getRepository(Product);
const customerRepo = AppDataSource.getRepository(Customer);

// Obtener notificaciones del usuario
export const getNotifications = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { unreadOnly } = req.query;

    let query = notificationRepo
      .createQueryBuilder("notification")
      .select([
        "notification.id",
        "notification.title",
        "notification.message",
        "notification.type",
        "notification.priority",
        "notification.userId",
        "notification.isRead",
        "notification.createdAt",
        "notification.updatedAt"
      ])
      .where("notification.userId IS NULL OR notification.userId = :userId", { userId })
      .orderBy("notification.createdAt", "DESC")
      .take(50);

    if (unreadOnly === 'true') {
      query = query.andWhere("notification.isRead = false");
    }

    const notifications = await query.getMany();
    res.json(notifications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener notificaciones" });
  }
};

// Marcar notificación como leída
export const markAsRead = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: "ID inválido" });
    }
    
    const notification = await notificationRepo.findOne({ where: { id } });
    
    if (!notification) {
      return res.status(404).json({ message: "Notificación no encontrada" });
    }
    
    notification.isRead = true;
    await notificationRepo.save(notification);
    
    res.json({ message: "Notificación marcada como leída" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al marcar notificación" });
  }
};

// Marcar todas como leídas
export const markAllAsRead = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    await notificationRepo
      .createQueryBuilder()
      .update()
      .set({ isRead: true })
      .where("userId IS NULL OR userId = :userId", { userId })
      .execute();
    
    res.json({ message: "Todas las notificaciones marcadas como leídas" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al marcar notificaciones" });
  }
};

// Generar notificaciones automáticas (versión que puede usarse sin req/res)
export const generateNotifications = async (req?: Request, res?: Response): Promise<Notification[]> => {
  try {
    const notifications: Notification[] = [];
    
    console.log("🔍 Buscando productos con stock bajo...");
    
    // 1. Alertas de stock bajo (productos con menos de 5 unidades)
    const lowStockProducts = await productRepo.find({
      where: { stock: LessThan(5), isActive: true }
    });
    
    console.log(`📦 Productos con stock bajo: ${lowStockProducts.length}`);
    
    for (const product of lowStockProducts) {
      // Buscar notificación reciente para este producto
      const recentNotification = await notificationRepo
        .createQueryBuilder("n")
        .where("n.type = :type", { type: "stock" })
        .andWhere("n.metadata->>'productId' = :productId", { productId: product.id })
        .orderBy("n.createdAt", "DESC")
        .getOne();
      
      const shouldCreate = !recentNotification || 
        (new Date().getTime() - new Date(recentNotification.createdAt).getTime()) > 86400000; // 24 horas
      
      if (shouldCreate) {
        const notification = notificationRepo.create({
          title: "⚠️ Stock Bajo",
          message: `El producto "${product.name}" tiene solo ${product.stock} unidades restantes.`,
          type: "stock",
          priority: product.stock <= 2 ? "high" : "medium",
          metadata: { productId: product.id, productName: product.name, stock: product.stock }
        });
        await notificationRepo.save(notification);
        notifications.push(notification);
        console.log(`✅ Notificación stock: ${product.name} (${product.stock} unidades)`);
      }
    }
    
    // 2. Alertas de crédito cercano al límite
    console.log("🔍 Buscando clientes con crédito cercano al límite...");
    const customers = await customerRepo.find({
      where: { isActive: true }
    });
    
    console.log(`👥 Clientes activos: ${customers.length}`);
    
    for (const customer of customers) {
      const creditUsed = customer.currentCredit;
      const creditLimit = customer.creditLimit;
      const available = creditLimit - creditUsed;
      
      // Solo si tiene límite de crédito > 0 y disponible < 20% del límite
      if (creditLimit > 0 && available < creditLimit * 0.2 && available >= 0) {
        // Buscar notificación reciente
        const recentNotification = await notificationRepo
          .createQueryBuilder("n")
          .where("n.type = :type", { type: "credit" })
          .andWhere("n.metadata->>'customerId' = :customerId", { customerId: customer.id })
          .orderBy("n.createdAt", "DESC")
          .getOne();
        
        const shouldCreate = !recentNotification || 
          (new Date().getTime() - new Date(recentNotification.createdAt).getTime()) > 86400000;
        
        if (shouldCreate) {
          const percentage = (creditUsed / creditLimit) * 100;
          const notification = notificationRepo.create({
            title: "💰 Alerta de Crédito",
            message: `El cliente "${customer.name} ${customer.lastName || ''}" ha utilizado el ${percentage.toFixed(0)}% de su límite de crédito.`,
            type: "credit",
            priority: available <= 0 ? "high" : "medium",
            metadata: { customerId: customer.id, customerName: customer.name, creditUsed, creditLimit, available }
          });
          await notificationRepo.save(notification);
          notifications.push(notification);
          console.log(`✅ Notificación crédito: ${customer.name} (${percentage.toFixed(0)}% usado)`);
        }
      }
    }
    
    // Si hay res, enviar respuesta HTTP
    if (res) {
      res.json({ message: `Se generaron ${notifications.length} notificaciones`, notifications });
    }
    
    return notifications;
    
  } catch (error) {
    console.error("Error al generar notificaciones:", error);
    if (res) {
      res.status(500).json({ message: "Error al generar notificaciones" });
    }
    throw error;
  }
};

// Eliminar notificaciones antiguas
export const cleanupOldNotifications = async (req: Request, res: Response) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const result = await notificationRepo
      .createQueryBuilder()
      .delete()
      .where("createdAt < :date", { date: thirtyDaysAgo })
      .execute();
    
    res.json({ message: `Se eliminaron ${result.affected} notificaciones antiguas` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al limpiar notificaciones" });
  }
};