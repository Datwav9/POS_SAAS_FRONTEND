"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const child_process_1 = require("child_process");
const util_1 = require("util");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
async function resetDatabase() {
    console.log("🔄 Iniciando reset completo de la base de datos...\n");
    try {
        // 1. Revertir todas las migraciones
        console.log("📉 Revirtiendo migraciones...");
        await execAsync("npm run migration:revert");
        console.log("✅ Migraciones revertidas\n");
        // 2. Ejecutar migraciones nuevamente
        console.log("📈 Aplicando migraciones...");
        await execAsync("npm run migration:run");
        console.log("✅ Migraciones aplicadas\n");
        // 3. Ejecutar seeds
        console.log("🌱 Sembrando datos...");
        await execAsync("npm run seed:run");
        console.log("✅ Seeds completados\n");
        console.log("🎉 Base de datos reseteada exitosamente!");
        process.exit(0);
    }
    catch (error) {
        console.error("❌ Error al resetear la base de datos:", error);
        process.exit(1);
    }
}
resetDatabase();
