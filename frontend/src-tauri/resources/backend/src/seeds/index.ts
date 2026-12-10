import { AppDataSource } from "../config/database";
import { User } from "../entities/User";
import { Product } from "../entities/Product";
import { seedUsers } from "./data/users";
import { seedProducts } from "./data/products";

async function runSeeds() {
  try {
    console.log("🌱 Iniciando seeds...");
    
    // Conectar a la base de datos
    await AppDataSource.initialize();
    console.log("📦 Conexión a SQLite establecida");
    
    // Obtener repositorios
    const userRepo = AppDataSource.getRepository(User);
    const productRepo = AppDataSource.getRepository(Product);
    
    // Ejecutar seeds
    console.log("\n📝 Sembrando usuarios...");
    await seedUsers(userRepo);
    
    console.log("\n📝 Sembrando productos...");
    await seedProducts(productRepo);
    
    console.log("\n✅ Seeds completados exitosamente!");
    
    // Mostrar resumen
    const userCount = await userRepo.count();
    const productCount = await productRepo.count();
    
    console.log("\n📊 Resumen final:");
    console.log(`   - Usuarios: ${userCount}`);
    console.log(`   - Productos: ${productCount}`);
    
    await AppDataSource.destroy();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error en seeds:", error);
    process.exit(1);
  }
}

runSeeds();