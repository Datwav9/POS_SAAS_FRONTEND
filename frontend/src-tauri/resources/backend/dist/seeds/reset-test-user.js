"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const User_1 = require("../entities/User");
async function resetTestUser() {
    try {
        if (!database_1.AppDataSource.isInitialized) {
            await database_1.AppDataSource.initialize();
        }
        const userRepo = database_1.AppDataSource.getRepository(User_1.User);
        // Eliminar usuario existente si existe
        await userRepo.delete({ email: "admin@pos.local" });
        console.log("🗑️  Usuario anterior eliminado");
        // Crear usuario nuevo
        const user = userRepo.create({
            email: "admin@pos.local",
            password: "admin123", // No hasheamos aquí, el @BeforeInsert lo hace
            fullName: "Admin User",
            role: User_1.UserRole.ADMIN,
            isActive: true
        });
        await userRepo.save(user);
        console.log("✅ Usuario de prueba recreado exitosamente");
        console.log("   Email: admin@pos.local");
        console.log("   Contraseña: admin123");
        console.log("   Rol: admin");
        console.log("   ID:", user.id);
    }
    catch (error) {
        console.error("❌ Error:", error);
    }
    finally {
        if (database_1.AppDataSource.isInitialized) {
            await database_1.AppDataSource.destroy();
        }
    }
}
resetTestUser();
