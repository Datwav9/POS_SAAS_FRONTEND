import cron from "node-cron";
import { checkPurchaseDueNotifications, checkExpiredPurchases } from "./purchaseNotificationService";

export const initializeCronJobs = () => {
  console.log("⏲️  Inicializando jobs cron...");

  // Ejecutar cada día a las 6:00 AM (06:00)
  cron.schedule("0 6 * * *", async () => {
    console.log("\n📅 Ejecutando verificación diaria de notificaciones de compras...");
    try {
      const upcomingCount = await checkPurchaseDueNotifications();
      const expiredCount = await checkExpiredPurchases();
      console.log(`✅ Verificación completada: ${upcomingCount} pendientes, ${expiredCount} vencidas\n`);
    } catch (error) {
      console.error("❌ Error en cron job de notificaciones:", error);
    }
  });

  console.log("✅ Jobs cron inicializados correctamente");
};

// Alternativa: ejecutar inmediatamente al iniciar (solo para pruebas)
export const runNotificationCheckNow = async () => {
  console.log("\n🚀 Ejecutando verificación de notificaciones de compras ahora...");
  try {
    const upcomingCount = await checkPurchaseDueNotifications();
    const expiredCount = await checkExpiredPurchases();
    console.log(`✅ Verificación completada: ${upcomingCount} pendientes, ${expiredCount} vencidas\n`);
  } catch (error) {
    console.error("❌ Error en verificación inmediata:", error);
  }
};
