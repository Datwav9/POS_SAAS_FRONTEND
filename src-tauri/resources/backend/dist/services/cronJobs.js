"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runNotificationCheckNow = exports.initializeCronJobs = void 0;
const node_cron_1 = __importDefault(require("node-cron"));
const purchaseNotificationService_1 = require("./purchaseNotificationService");
const initializeCronJobs = () => {
    console.log("⏲️  Inicializando jobs cron...");
    // Ejecutar cada día a las 6:00 AM (06:00)
    node_cron_1.default.schedule("0 6 * * *", async () => {
        console.log("\n📅 Ejecutando verificación diaria de notificaciones de compras...");
        try {
            const upcomingCount = await (0, purchaseNotificationService_1.checkPurchaseDueNotifications)();
            const expiredCount = await (0, purchaseNotificationService_1.checkExpiredPurchases)();
            console.log(`✅ Verificación completada: ${upcomingCount} pendientes, ${expiredCount} vencidas\n`);
        }
        catch (error) {
            console.error("❌ Error en cron job de notificaciones:", error);
        }
    });
    console.log("✅ Jobs cron inicializados correctamente");
};
exports.initializeCronJobs = initializeCronJobs;
// Alternativa: ejecutar inmediatamente al iniciar (solo para pruebas)
const runNotificationCheckNow = async () => {
    console.log("\n🚀 Ejecutando verificación de notificaciones de compras ahora...");
    try {
        const upcomingCount = await (0, purchaseNotificationService_1.checkPurchaseDueNotifications)();
        const expiredCount = await (0, purchaseNotificationService_1.checkExpiredPurchases)();
        console.log(`✅ Verificación completada: ${upcomingCount} pendientes, ${expiredCount} vencidas\n`);
    }
    catch (error) {
        console.error("❌ Error en verificación inmediata:", error);
    }
};
exports.runNotificationCheckNow = runNotificationCheckNow;
