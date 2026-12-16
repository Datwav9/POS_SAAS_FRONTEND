"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeDefaultData = initializeDefaultData;
const database_1 = require("../config/database");
const User_1 = require("../entities/User");
async function initializeDefaultData() {
    try {
        const userRepository = database_1.AppDataSource.getRepository(User_1.User);
        console.log("🔍 Verificando si existe usuario por defecto...");
        // Verificar si ya existe el usuario admin
        const adminExists = await userRepository.findOne({
            where: { email: "admin@test.com" }
        });
        if (!adminExists) {
            console.log("📝 Creando usuario por defecto...");
            const defaultUser = userRepository.create({
                email: "admin@test.com",
                password: "admin123", // Se hashea automáticamente en @BeforeInsert
                fullName: "Administrador",
                role: User_1.UserRole.ADMIN,
                isActive: true,
            });
            await userRepository.save(defaultUser);
            console.log("✅ Usuario por defecto creado: admin@test.com / admin123");
            return true;
        }
        else {
            console.log("ℹ️  Usuario por defecto ya existe");
            return false;
        }
    }
    catch (error) {
        console.error("❌ Error al inicializar datos por defecto:", error);
        return false;
    }
}
