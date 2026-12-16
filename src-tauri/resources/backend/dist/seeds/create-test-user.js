"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const User_1 = require("../entities/User");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
async function seedTestUser() {
    try {
        if (!database_1.AppDataSource.isInitialized) {
            await database_1.AppDataSource.initialize();
        }
        const userRepo = database_1.AppDataSource.getRepository(User_1.User);
        // Verificar si el usuario ya existe
        const existingUser = await userRepo.findOne({
            where: { email: "admin@pos.local" }
        });
        if (existingUser) {
            console.log("✅ Usuario de prueba ya existe");
            return;
        }
        // Crear usuario de prueba
        const hashedPassword = await bcryptjs_1.default.hash("admin123", 10);
        const user = userRepo.create({
            email: "admin@pos.local",
            password: hashedPassword,
            fullName: "Admin User",
            role: User_1.UserRole.ADMIN,
            isActive: true
        });
        await userRepo.save(user);
        console.log("✅ Usuario de prueba creado exitosamente");
        console.log("   Email: admin@pos.local");
        console.log("   Contraseña: admin123");
        console.log("   ID:", user.id);
    }
    catch (error) {
        console.error("❌ Error al crear usuario de prueba:", error);
    }
    finally {
        if (database_1.AppDataSource.isInitialized) {
            await database_1.AppDataSource.destroy();
        }
    }
}
seedTestUser();
