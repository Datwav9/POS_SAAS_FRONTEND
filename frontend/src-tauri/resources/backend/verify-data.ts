import { AppDataSource } from "./src/config/database";
import { Product } from "./src/entities/Product";
import { Category } from "./src/entities/Category";

async function verifyData() {
  try {
    await AppDataSource.initialize();
    console.log("📦 Conectado a SQLite");
    
    const productRepo = AppDataSource.getRepository(Product);
    const categoryRepo = AppDataSource.getRepository(Category);
    
    const totalProducts = await productRepo.count();
    const totalCategories = await categoryRepo.count();
    
    console.log("\n" + "=".repeat(60));
    console.log("📊 VERIFICACIÓN DE DATOS EN SQLITE");
    console.log("=".repeat(60));
    console.log(`✅ Total de categorías: ${totalCategories}`);
    console.log(`✅ Total de productos: ${totalProducts}`);
    console.log("=".repeat(60) + "\n");
    
    // Mostrar últimos 5 productos
    const latestProducts = await productRepo.find({
      order: { createdAt: "DESC" },
      take: 5,
      relations: ["category"]
    });
    
    console.log("📝 Últimos 5 productos insertados:");
    console.log("-".repeat(60));
    latestProducts.forEach((p, i) => {
      console.log(`${i + 1}. ${p.name}`);
      console.log(`   - Marca: ${p.brand}`);
      console.log(`   - Número de Parte: ${p.partNumber}`);
      console.log(`   - Precio: $${p.price}`);
      console.log(`   - Stock: ${p.stock}`);
      console.log(`   - Categoría: ${p.category?.name}`);
      console.log();
    });
    
    // Mostrar productos por categoría
    const categories = await categoryRepo.find();
    console.log("📂 Productos por categoría:");
    console.log("-".repeat(60));
    for (const cat of categories) {
      const count = await productRepo.count({ where: { categoryId: cat.id } });
      if (count > 0) {
        console.log(`${cat.name}: ${count} productos`);
      }
    }
    
    console.log("=".repeat(60));
    
    await AppDataSource.destroy();
    
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

verifyData();
