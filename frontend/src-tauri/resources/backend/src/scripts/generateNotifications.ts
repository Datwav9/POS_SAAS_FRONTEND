import { AppDataSource } from "../config/database";
import { generateNotifications as generateNotificationsFn } from "../controllers/notificationController";

async function run() {
  try {
    await AppDataSource.initialize();
    console.log("📦 Conexión a SQLite establecida");
    
    console.log("🔔 Generando notificaciones...");
    
    // Llamar a la función sin necesidad de req/res
    const notifications = await generateNotificationsFn();
    
    if (notifications && notifications.length > 0) {
      console.log(`✅ Se generaron ${notifications.length} notificaciones:`);
      notifications.forEach((n: any) => {
        console.log(`   - ${n.title}: ${n.message.substring(0, 50)}...`);
      });
    } else {
      console.log("ℹ️ No se generaron nuevas notificaciones");
    }
    
    await AppDataSource.destroy();
    console.log("✅ Proceso completado");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

run();