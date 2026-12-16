"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const Product_1 = require("../entities/Product");
const Category_1 = require("../entities/Category");
async function seedAutoPartProducts() {
    try {
        await database_1.AppDataSource.initialize();
        console.log("📦 Conexión a base de datos establecida");
        const productRepo = database_1.AppDataSource.getRepository(Product_1.Product);
        const categoryRepo = database_1.AppDataSource.getRepository(Category_1.Category);
        // Obtener o crear categorías de refaccionaria
        const autoPartsCategories = [
            { name: "🛑 Frenos", icon: "🛑", color: "#ef4444" },
            { name: "🔧 Filtros", icon: "🔧", color: "#f59e0b" },
            { name: "⚙️ Correas", icon: "⚙️", color: "#6366f1" },
            { name: "💡 Iluminación", icon: "💡", color: "#fbbf24" },
            { name: "🔌 Baterías", icon: "🔌", color: "#ec4899" },
            { name: "🛢️ Aceites", icon: "🛢️", color: "#8b5cf6" },
            { name: "🔩 Hardware", icon: "🔩", color: "#64748b" },
            { name: "🧻 Mantenimiento", icon: "🧻", color: "#10b981" }
        ];
        const categoryMap = new Map();
        for (const catData of autoPartsCategories) {
            let category = await categoryRepo.findOne({ where: { name: catData.name } });
            if (!category) {
                category = categoryRepo.create({
                    name: catData.name,
                    icon: catData.icon,
                    color: catData.color,
                    isActive: true
                });
                await categoryRepo.save(category);
                console.log(`✅ Categoría creada: ${catData.name}`);
            }
            categoryMap.set(catData.name, category.id);
        }
        // Productos de refaccionaria de autos
        const autoPartProducts = [
            // FRENOS
            {
                name: "Pastillas de Freno Delanteras",
                barcode: "7501001234501",
                partNumber: "PF-001-DELANT",
                brand: "Brembo",
                price: 450.00,
                cost: 220.00,
                stock: 25,
                categoryId: categoryMap.get("🛑 Frenos"),
                description: "Pastillas de freno delanteras para freno de disco",
                isActive: true
            },
            {
                name: "Pastillas de Freno Traseras",
                barcode: "7501001234502",
                partNumber: "PF-002-TRAS",
                brand: "Brembo",
                price: 380.00,
                cost: 190.00,
                stock: 30,
                categoryId: categoryMap.get("🛑 Frenos"),
                description: "Pastillas de freno traseras para freno de disco",
                isActive: true
            },
            {
                name: "Discos de Freno",
                barcode: "7501001234503",
                partNumber: "DF-003",
                brand: "ATE",
                price: 580.00,
                cost: 280.00,
                stock: 15,
                categoryId: categoryMap.get("🛑 Frenos"),
                description: "Disco de freno ventilado 300mm",
                isActive: true
            },
            {
                name: "Cilindro Maestro de Freno",
                barcode: "7501001234504",
                partNumber: "CMF-004",
                brand: "Bosch",
                price: 850.00,
                cost: 420.00,
                stock: 8,
                categoryId: categoryMap.get("🛑 Frenos"),
                description: "Cilindro maestro de freno hidráulico",
                isActive: true
            },
            // FILTROS
            {
                name: "Filtro de Aire",
                barcode: "7501001234505",
                partNumber: "FA-005",
                brand: "Mann-Filter",
                price: 220.00,
                cost: 110.00,
                stock: 50,
                categoryId: categoryMap.get("🔧 Filtros"),
                description: "Filtro de aire para motor",
                isActive: true
            },
            {
                name: "Filtro de Aceite",
                barcode: "7501001234506",
                partNumber: "FO-006",
                brand: "Mobil 1",
                price: 180.00,
                cost: 90.00,
                stock: 60,
                categoryId: categoryMap.get("🔧 Filtros"),
                description: "Filtro de aceite tipo rosca",
                isActive: true
            },
            {
                name: "Filtro de Cabina",
                barcode: "7501001234507",
                partNumber: "FC-007",
                brand: "Bosch",
                price: 320.00,
                cost: 160.00,
                stock: 40,
                categoryId: categoryMap.get("🔧 Filtros"),
                description: "Filtro de cabina antipolvo y alérgenos",
                isActive: true
            },
            {
                name: "Filtro Diesel",
                barcode: "7501001234508",
                partNumber: "FD-008",
                brand: "Baldwin",
                price: 450.00,
                cost: 225.00,
                stock: 20,
                categoryId: categoryMap.get("🔧 Filtros"),
                description: "Filtro separador de agua para diesel",
                isActive: true
            },
            // CORREAS
            {
                name: "Correa de Distribución",
                barcode: "7501001234509",
                partNumber: "CD-009",
                brand: "Dayco",
                price: 650.00,
                cost: 325.00,
                stock: 12,
                categoryId: categoryMap.get("⚙️ Correas"),
                description: "Correa de distribución de goma sintética",
                isActive: true
            },
            {
                name: "Correa Serpentina",
                barcode: "7501001234510",
                partNumber: "CS-010",
                brand: "Gates",
                price: 380.00,
                cost: 190.00,
                stock: 25,
                categoryId: categoryMap.get("⚙️ Correas"),
                description: "Correa serpentina para accesorios del motor",
                isActive: true
            },
            {
                name: "Tensor de Correa",
                barcode: "7501001234511",
                partNumber: "TC-011",
                brand: "Bosch",
                price: 420.00,
                cost: 210.00,
                stock: 18,
                categoryId: categoryMap.get("⚙️ Correas"),
                description: "Tensor automático de correa de distribución",
                isActive: true
            },
            // ILUMINACIÓN
            {
                name: "Bombilla LED H7",
                barcode: "7501001234512",
                partNumber: "BL-H7-012",
                brand: "Philips",
                price: 580.00,
                cost: 290.00,
                stock: 35,
                categoryId: categoryMap.get("💡 Iluminación"),
                description: "Bombilla LED H7 6000K blanca",
                isActive: true
            },
            {
                name: "Bombilla LED H4",
                barcode: "7501001234513",
                partNumber: "BL-H4-013",
                brand: "OSRAM",
                price: 620.00,
                cost: 310.00,
                stock: 30,
                categoryId: categoryMap.get("💡 Iluminación"),
                description: "Bombilla LED H4 bicolor",
                isActive: true
            },
            {
                name: "Faro Delantero",
                barcode: "7501001234514",
                partNumber: "FD-014",
                brand: "TYC",
                price: 1200.00,
                cost: 600.00,
                stock: 10,
                categoryId: categoryMap.get("💡 Iluminación"),
                description: "Faro delantero completo con lentes",
                isActive: true
            },
            {
                name: "Calavera Trasera",
                barcode: "7501001234515",
                partNumber: "CT-015",
                brand: "TYC",
                price: 850.00,
                cost: 425.00,
                stock: 12,
                categoryId: categoryMap.get("💡 Iluminación"),
                description: "Calavera trasera con LED",
                isActive: true
            },
            // BATERÍAS
            {
                name: "Batería 12V 65Ah",
                barcode: "7501001234516",
                partNumber: "BA-65-016",
                brand: "Optima",
                price: 1850.00,
                cost: 925.00,
                stock: 10,
                categoryId: categoryMap.get("🔌 Baterías"),
                description: "Batería de gel 12V 65 Amperes hora",
                isActive: true
            },
            {
                name: "Batería 12V 50Ah",
                barcode: "7501001234517",
                partNumber: "BA-50-017",
                brand: "Bosch",
                price: 1500.00,
                cost: 750.00,
                stock: 15,
                categoryId: categoryMap.get("🔌 Baterías"),
                description: "Batería de plomo 12V 50 Amperes hora",
                isActive: true
            },
            {
                name: "Terminal de Batería",
                barcode: "7501001234518",
                partNumber: "TB-018",
                brand: "Genérico",
                price: 85.00,
                cost: 42.00,
                stock: 100,
                categoryId: categoryMap.get("🔌 Baterías"),
                description: "Terminal de batería cobre puro",
                isActive: true
            },
            {
                name: "Cargador de Batería",
                barcode: "7501001234519",
                partNumber: "CB-019",
                brand: "NOCO",
                price: 2200.00,
                cost: 1100.00,
                stock: 5,
                categoryId: categoryMap.get("🔌 Baterías"),
                description: "Cargador inteligente 12V 40A",
                isActive: true
            },
            // ACEITES
            {
                name: "Aceite 10W-40 5L",
                barcode: "7501001234520",
                partNumber: "AC-10W40-020",
                brand: "Castrol",
                price: 480.00,
                cost: 240.00,
                stock: 50,
                categoryId: categoryMap.get("🛢️ Aceites"),
                description: "Aceite sintético 10W-40 para motor",
                isActive: true
            },
            {
                name: "Aceite 5W-30 5L",
                barcode: "7501001234521",
                partNumber: "AC-5W30-021",
                brand: "Mobil 1",
                price: 520.00,
                cost: 260.00,
                stock: 45,
                categoryId: categoryMap.get("🛢️ Aceites"),
                description: "Aceite sintetizado 5W-30 premium",
                isActive: true
            },
            {
                name: "Aceite de Transmisión ATF",
                barcode: "7501001234522",
                partNumber: "AT-022",
                brand: "Dexron",
                price: 420.00,
                cost: 210.00,
                stock: 30,
                categoryId: categoryMap.get("🛢️ Aceites"),
                description: "Fluido de transmisión automática",
                isActive: true
            },
            {
                name: "Refrigerante Rojo 1L",
                barcode: "7501001234523",
                partNumber: "RF-023",
                brand: "Prestone",
                price: 180.00,
                cost: 90.00,
                stock: 40,
                categoryId: categoryMap.get("🛢️ Aceites"),
                description: "Refrigerante para radiador rojo",
                isActive: true
            },
            // HARDWARE
            {
                name: "Juego de Cables de Bujía",
                barcode: "7501001234524",
                partNumber: "JCB-024",
                brand: "Bosch",
                price: 350.00,
                cost: 175.00,
                stock: 20,
                categoryId: categoryMap.get("🔩 Hardware"),
                description: "Juego de cables de bujía con conectores",
                isActive: true
            },
            {
                name: "Bujías de Encendido",
                barcode: "7501001234525",
                partNumber: "BUJ-025",
                brand: "NGK",
                price: 280.00,
                cost: 140.00,
                stock: 50,
                categoryId: categoryMap.get("🔩 Hardware"),
                description: "Juego de 4 bujías de encendido",
                isActive: true
            },
            {
                name: "Sensor MAF",
                barcode: "7501001234526",
                partNumber: "MAF-026",
                brand: "Bosch",
                price: 650.00,
                cost: 325.00,
                stock: 10,
                categoryId: categoryMap.get("🔩 Hardware"),
                description: "Sensor de flujo de aire masa",
                isActive: true
            },
            {
                name: "Sensor de Oxígeno",
                barcode: "7501001234527",
                partNumber: "OXY-027",
                brand: "Bosch",
                price: 580.00,
                cost: 290.00,
                stock: 15,
                categoryId: categoryMap.get("🔩 Hardware"),
                description: "Sensor lambda O2",
                isActive: true
            },
            // MANTENIMIENTO
            {
                name: "Pastilla Limpiaparabrisas",
                barcode: "7501001234528",
                partNumber: "LP-028",
                brand: "Bosch",
                price: 220.00,
                cost: 110.00,
                stock: 70,
                categoryId: categoryMap.get("🧻 Mantenimiento"),
                description: "Escobilla limpiaparabrisas frontal",
                isActive: true
            },
            {
                name: "Líquido Limpiaparabrisas 2L",
                barcode: "7501001234529",
                partNumber: "LLP-029",
                brand: "Prestone",
                price: 95.00,
                cost: 47.00,
                stock: 100,
                categoryId: categoryMap.get("🧻 Mantenimiento"),
                description: "Líquido limpiador para parabrisas",
                isActive: true
            },
            {
                name: "Kit de Embrague",
                barcode: "7501001234530",
                partNumber: "KEM-030",
                brand: "LUK",
                price: 1850.00,
                cost: 925.00,
                stock: 6,
                categoryId: categoryMap.get("🧻 Mantenimiento"),
                description: "Kit completo de embrague disco + plato",
                isActive: true
            },
            {
                name: "Pastilla de Desgarre Piso",
                barcode: "7501001234531",
                partNumber: "PDP-031",
                brand: "Genérico",
                price: 150.00,
                cost: 75.00,
                stock: 80,
                categoryId: categoryMap.get("🧻 Mantenimiento"),
                description: "Productos para limpieza y detalle automotriz",
                isActive: true
            }
        ];
        let createdCount = 0;
        let skippedCount = 0;
        for (const productData of autoPartProducts) {
            const existingProduct = await productRepo.findOne({
                where: { barcode: productData.barcode }
            });
            if (!existingProduct) {
                const product = productRepo.create(productData);
                await productRepo.save(product);
                console.log(`✅ ${productData.name}`);
                createdCount++;
            }
            else {
                console.log(`⏭️  ${productData.name} (ya existe)`);
                skippedCount++;
            }
        }
        const totalProducts = await productRepo.count();
        console.log("\n" + "=".repeat(60));
        console.log("📊 RESUMEN DEL SEED DE AUTO PARTES");
        console.log("=".repeat(60));
        console.log(`✅ Productos creados: ${createdCount}`);
        console.log(`⏭️  Productos omitidos: ${skippedCount}`);
        console.log(`📦 Total de productos en BD: ${totalProducts}`);
        console.log("=".repeat(60) + "\n");
        await database_1.AppDataSource.destroy();
        console.log("✅ Seed de refaccionaria completado!");
    }
    catch (error) {
        console.error("❌ Error:", error);
        process.exit(1);
    }
}
seedAutoPartProducts();
