"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const notificationController_1 = require("../controllers/notificationController");
async function run() {
    try {
        await database_1.AppDataSource.initialize();
        console.log("📦 Conexión a SQLite establecida");
        console.log("🔔 Generando notificaciones...");
        // Llamar a la función sin necesidad de req/res
        const notifications = await (0, notificationController_1.generateNotifications)();
        if (notifications && notifications.length > 0) {
            console.log(`✅ Se generaron ${notifications.length} notificaciones:`);
            notifications.forEach((n) => {
                console.log(`   - ${n.title}: ${n.message.substring(0, 50)}...`);
            });
        }
        else {
            console.log("ℹ️ No se generaron nuevas notificaciones");
        }
        await database_1.AppDataSource.destroy();
        console.log("✅ Proceso completado");
        process.exit(0);
    }
    catch (error) {
        console.error("❌ Error:", error);
        process.exit(1);
    }
}
run();
