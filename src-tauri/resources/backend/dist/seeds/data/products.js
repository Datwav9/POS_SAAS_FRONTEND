"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedProducts = void 0;
const seedProducts = async (productRepo) => {
    const products = [
        // Ropa
        {
            name: "Camisa Polo Roja",
            barcode: "7501234567890",
            price: 299.99,
            cost: 150.00,
            stock: 50,
            category: "Ropa - Camisas",
            partNumber: "CSP-RJ-001",
            brand: "Polo Ralph Lauren",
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
            category: "Ropa - Pantalones",
            partNumber: "JNS-AZ-032",
            brand: "Levi's",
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
            category: "Ropa - Playeras",
            partNumber: "PLY-BL-L",
            brand: "Hanes",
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
            category: "Abarrotes - Granos",
            partNumber: "ARZ-1K-001",
            brand: "Mazorca",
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
            category: "Abarrotes - Granos",
            partNumber: "FRJ-1K-001",
            brand: "Goya",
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
            category: "Bebidas - Refrescos",
            partNumber: "CCA-600ML",
            brand: "Coca-Cola",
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
            category: "Snacks - Papas",
            partNumber: "PPT-SAB-01",
            brand: "Sabritas",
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
            category: "Lácteos - Leche",
            partNumber: "LCH-1L-001",
            brand: "Lala",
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
};
exports.seedProducts = seedProducts;
