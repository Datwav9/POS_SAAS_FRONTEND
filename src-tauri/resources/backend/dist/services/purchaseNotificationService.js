"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkExpiredPurchases = exports.checkPurchaseDueNotifications = void 0;
const database_1 = require("../config/database");
const Purchase_1 = require("../entities/Purchase");
const Notification_1 = require("../entities/Notification");
const User_1 = require("../entities/User");
const purchaseRepo = database_1.AppDataSource.getRepository(Purchase_1.Purchase);
const notificationRepo = database_1.AppDataSource.getRepository(Notification_1.Notification);
const userRepo = database_1.AppDataSource.getRepository(User_1.User);
const checkPurchaseDueNotifications = async () => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        // Calcular fecha de 5 días desde hoy
        const fiveDaysFromNow = new Date(today);
        fiveDaysFromNow.setDate(fiveDaysFromNow.getDate() + 5);
        fiveDaysFromNow.setHours(23, 59, 59, 999);
        // Buscar compras que vencen en los próximos 5 días y no están pagadas
        const upcomingPurchases = await purchaseRepo
            .createQueryBuilder("purchase")
            .where("purchase.dueDate BETWEEN :today AND :fiveDaysFromNow", {
            today,
            fiveDaysFromNow
        })
            .andWhere("purchase.paymentStatus IN (:...statuses)", {
            statuses: ["pending", "overdue"]
        })
            .leftJoinAndSelect("purchase.user", "user")
            .leftJoinAndSelect("purchase.supplier", "supplier")
            .getMany();
        console.log(`📋 Verificando compras pendientes de pago. Encontradas: ${upcomingPurchases.length}`);
        for (const purchase of upcomingPurchases) {
            const dueDate = new Date(purchase.dueDate);
            const daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            // Verificar si ya existe una notificación hoy para esta compra
            const existingNotification = await notificationRepo.findOne({
                where: {
                    userId: purchase.userId,
                    type: "purchase_due"
                }
            });
            if (!existingNotification) {
                // Crear nueva notificación
                const notification = notificationRepo.create({
                    title: `Compra próxima a vencer: ${purchase.purchaseNumber}`,
                    message: `La compra ${purchase.purchaseNumber} al proveedor ${purchase.supplier?.name} vence en ${daysUntilDue} día${daysUntilDue !== 1 ? 's' : ''}`,
                    userId: purchase.userId,
                    type: "purchase_due",
                    priority: daysUntilDue <= 2 ? "high" : "medium",
                    metadata: {
                        purchaseId: purchase.id,
                        purchaseNumber: purchase.purchaseNumber,
                        supplierId: purchase.supplierId,
                        supplierName: purchase.supplier?.name,
                        dueDate: purchase.dueDate,
                        total: purchase.total,
                        daysUntilDue
                    },
                    isRead: false
                });
                await notificationRepo.save(notification);
                console.log(`✅ Notificación creada para ${purchase.user?.fullName} - Compra ${purchase.purchaseNumber}`);
            }
        }
        return upcomingPurchases.length;
    }
    catch (error) {
        console.error("❌ Error en checkPurchaseDueNotifications:", error);
        throw error;
    }
};
exports.checkPurchaseDueNotifications = checkPurchaseDueNotifications;
const checkExpiredPurchases = async () => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        // Buscar compras que ya vencieron y aún no están pagadas
        const expiredPurchases = await purchaseRepo
            .createQueryBuilder("purchase")
            .where("purchase.dueDate < :today", { today })
            .andWhere("purchase.paymentStatus = :status", { status: "pending" })
            .leftJoinAndSelect("purchase.user", "user")
            .leftJoinAndSelect("purchase.supplier", "supplier")
            .getMany();
        console.log(`⏰ Actualizando compras vencidas. Encontradas: ${expiredPurchases.length}`);
        for (const purchase of expiredPurchases) {
            // Actualizar el estatus a "overdue"
            purchase.paymentStatus = "overdue";
            await purchaseRepo.save(purchase);
            // Crear notificación de vencimiento
            const existingNotification = await notificationRepo.findOne({
                where: {
                    userId: purchase.userId,
                    type: "purchase_overdue"
                }
            });
            if (!existingNotification) {
                const notification = notificationRepo.create({
                    title: `⚠️ Compra vencida: ${purchase.purchaseNumber}`,
                    message: `La compra ${purchase.purchaseNumber} al proveedor ${purchase.supplier?.name} ha vencido`,
                    userId: purchase.userId,
                    type: "purchase_overdue",
                    priority: "high",
                    metadata: {
                        purchaseId: purchase.id,
                        purchaseNumber: purchase.purchaseNumber,
                        supplierId: purchase.supplierId,
                        supplierName: purchase.supplier?.name,
                        dueDate: purchase.dueDate,
                        total: purchase.total
                    },
                    isRead: false
                });
                await notificationRepo.save(notification);
                console.log(`⚠️ Notificación de vencimiento creada para ${purchase.user?.fullName} - Compra ${purchase.purchaseNumber}`);
            }
        }
        return expiredPurchases.length;
    }
    catch (error) {
        console.error("❌ Error en checkExpiredPurchases:", error);
        throw error;
    }
};
exports.checkExpiredPurchases = checkExpiredPurchases;
