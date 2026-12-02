"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const User_1 = require("../entities/User");
const Product_1 = require("../entities/Product");
const users_1 = require("./data/users");
const products_1 = require("./data/products");
async function runSeeds() {
    try {
        console.log("🌱 Iniciando seeds...");
        // Conectar a la base de datos
        await database_1.AppDataSource.initialize();
        console.log("📦 Conexión a SQLite establecida");
        // Obtener repositorios
        const userRepo = database_1.AppDataSource.getRepository(User_1.User);
        const productRepo = database_1.AppDataSource.getRepository(Product_1.Product);
        // Ejecutar seeds
        console.log("\n📝 Sembrando usuarios...");
        await (0, users_1.seedUsers)(userRepo);
        console.log("\n📝 Sembrando productos...");
        await (0, products_1.seedProducts)(productRepo);
        console.log("\n✅ Seeds completados exitosamente!");
        // Mostrar resumen
        const userCount = await userRepo.count();
        const productCount = await productRepo.count();
        console.log("\n📊 Resumen final:");
        console.log(`   - Usuarios: ${userCount}`);
        console.log(`   - Productos: ${productCount}`);
        await database_1.AppDataSource.destroy();
        process.exit(0);
    }
    catch (error) {
        console.error("❌ Error en seeds:", error);
        process.exit(1);
    }
}
runSeeds();
