"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const User_1 = require("../entities/User");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
async function seedAdmin() {
    try {
        console.log("🔄 Iniciando seed de administrador...");
        // Inicializar conexión
        await database_1.AppDataSource.initialize();
        console.log("📦 Conexión a SQLite establecida");
        const userRepository = database_1.AppDataSource.getRepository(User_1.User);
        // Verificar si ya existe un admin
        const existingAdmin = await userRepository.findOne({
            where: { email: "admin@example.com" }
        });
        if (!existingAdmin) {
            // Generar hash de la contraseña
            const hashedPassword = await bcryptjs_1.default.hash("admin123", 10);
            console.log("🔐 Hash generado:", hashedPassword);
            // Crear usuario admin
            const admin = userRepository.create({
                email: "admin@example.com",
                password: hashedPassword,
                fullName: "Administrador del Sistema",
                role: User_1.UserRole.ADMIN,
                isActive: true,
            });
            await userRepository.save(admin);
            console.log("✅ Usuario administrador creado exitosamente");
            console.log("📧 Email: admin@example.com");
            console.log("🔑 Password: admin123");
        }
        else {
            console.log("ℹ️ El usuario administrador ya existe");
            console.log("📧 Email:", existingAdmin.email);
            console.log("👤 Rol:", existingAdmin.role);
            // Opcional: Actualizar contraseña por si acaso
            const hashedPassword = await bcryptjs_1.default.hash("admin123", 10);
            existingAdmin.password = hashedPassword;
            await userRepository.save(existingAdmin);
            console.log("🔄 Contraseña actualizada/verificada");
        }
        // Listar todos los usuarios para verificar
        const allUsers = await userRepository.find();
        console.log("\n📊 Usuarios en la base de datos:");
        allUsers.forEach(user => {
            console.log(`   - ${user.email} (${user.role})`);
        });
        await database_1.AppDataSource.destroy();
        console.log("\n✅ Seed completado exitosamente!");
    }
    catch (error) {
        console.error("❌ Error en seed:", error);
        process.exit(1);
    }
}
seedAdmin();
