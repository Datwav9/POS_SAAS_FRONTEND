"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const Product_1 = require("../entities/Product");
const Category_1 = require("../entities/Category");
async function seedProducts() {
    try {
        await database_1.AppDataSource.initialize();
        console.log("📦 Conexión a SQLite establecida");
        const productRepo = database_1.AppDataSource.getRepository(Product_1.Product);
        const categoryRepo = database_1.AppDataSource.getRepository(Category_1.Category);
        // Obtener categorías existentes
        const categories = await categoryRepo.find();
        const categoryMap = new Map();
        categories.forEach(cat => {
            categoryMap.set(cat.name, cat.id);
        });
        const products = [
            // Ropa
            {
                name: "Camisa Polo Roja",
                barcode: "7501234567890",
                price: 299.99,
                cost: 150.00,
                stock: 50,
                categoryId: categoryMap.get("Ropa") || null,
                size: "M",
                color: "Rojo",
                requiresExpiry: false,
                taxRate: 16.00,
                description: "Camisa polo de algodón color rojo",
                isActive: true
            },
            {
                name: "Jeans Azul",
                barcode: "7501234567891",
                price: 599.99,
                cost: 300.00,
                stock: 30,
                categoryId: categoryMap.get("Ropa") || null,
                size: "32",
                color: "Azul",
                requiresExpiry: false,
                taxRate: 16.00,
                description: "Jeans de mezclilla azul",
                isActive: true
            },
            {
                name: "Playera Blanca",
                barcode: "7501234567892",
                price: 149.99,
                cost: 70.00,
                stock: 100,
                categoryId: categoryMap.get("Ropa") || null,
                size: "G",
                color: "Blanco",
                requiresExpiry: false,
                taxRate: 16.00,
                description: "Playera básica blanca",
                isActive: true
            },
            // Abarrotes
            {
                name: "Arroz 1kg",
                barcode: "7501234567893",
                price: 25.50,
                cost: 18.00,
                stock: 200,
                categoryId: categoryMap.get("Abarrotes") || null,
                requiresExpiry: true,
                expiryDate: new Date("2025-12-31"),
                taxRate: 16.00,
                description: "Arroz blanco de 1kg",
                isActive: true
            },
            {
                name: "Frijoles 1kg",
                barcode: "7501234567894",
                price: 35.00,
                cost: 25.00,
                stock: 150,
                categoryId: categoryMap.get("Abarrotes") || null,
                requiresExpiry: true,
                expiryDate: new Date("2025-12-31"),
                taxRate: 16.00,
                description: "Frijoles negros de 1kg",
                isActive: true
            },
            {
                name: "Coca-Cola 600ml",
                barcode: "7501234567895",
                price: 18.00,
                cost: 12.00,
                stock: 300,
                categoryId: categoryMap.get("Abarrotes") || null,
                requiresExpiry: true,
                expiryDate: new Date("2025-06-30"),
                taxRate: 16.00,
                description: "Refresco de cola 600ml",
                isActive: true
            },
            {
                name: "Papas Sabritas",
                barcode: "7501234567896",
                price: 22.00,
                cost: 15.00,
                stock: 120,
                categoryId: categoryMap.get("Abarrotes") || null,
                requiresExpiry: true,
                expiryDate: new Date("2025-05-15"),
                taxRate: 16.00,
                description: "Papas fritas sabor queso",
                isActive: true
            },
            {
                name: "Leche 1L",
                barcode: "7501234567897",
                price: 28.50,
                cost: 20.00,
                stock: 80,
                categoryId: categoryMap.get("Abarrotes") || null,
                requiresExpiry: true,
                expiryDate: new Date("2025-04-30"),
                taxRate: 16.00,
                description: "Leche entera 1 litro",
                isActive: true
            }
        ];
        for (const productData of products) {
            const existingProduct = await productRepo.findOne({
                where: { barcode: productData.barcode }
            });
            if (!existingProduct) {
                const product = productRepo.create(productData);
                await productRepo.save(product);
                console.log(`✅ Producto creado: ${productData.name}`);
            }
            else {
                console.log(`⏭️ Producto ya existe: ${productData.name}`);
            }
        }
        const allProducts = await productRepo.find();
        console.log(`\n📊 Total de productos en la base de datos: ${allProducts.length}`);
        await database_1.AppDataSource.destroy();
        console.log("\n✅ Seed de productos completado!");
    }
    catch (error) {
        console.error("❌ Error:", error);
        process.exit(1);
    }
}
seedProducts();
