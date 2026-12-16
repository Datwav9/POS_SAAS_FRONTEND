"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadProductsFromFile = void 0;
const database_1 = require("../config/database");
const Product_1 = require("../entities/Product");
const Category_1 = require("../entities/Category");
const XLSX = __importStar(require("xlsx"));
const productRepo = database_1.AppDataSource.getRepository(Product_1.Product);
const categoryRepo = database_1.AppDataSource.getRepository(Category_1.Category);
const uploadProductsFromFile = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No file provided" });
        }
        // Parsear el archivo
        const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(worksheet);
        if (!data || data.length === 0) {
            return res.status(400).json({ message: "El archivo está vacío" });
        }
        // Validar y procesar datos
        const productsToCreate = [];
        const errors = [];
        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const rowNum = i + 2; // +1 por header, +1 por index empezando en 0
            // Validar campos requeridos
            if (!row.name || !row.name.toString().trim()) {
                errors.push(`Fila ${rowNum}: Nombre es requerido`);
                continue;
            }
            if (!row.price && row.price !== 0) {
                errors.push(`Fila ${rowNum}: Precio es requerido`);
                continue;
            }
            if (!row.stock && row.stock !== 0) {
                errors.push(`Fila ${rowNum}: Stock es requerido`);
                continue;
            }
            try {
                const price = parseFloat(row.price.toString());
                const stock = parseInt(row.stock.toString());
                const cost = row.cost ? parseFloat(row.cost.toString()) : 0;
                const marginPercentage = row.marginPercentage ? parseFloat(row.marginPercentage.toString()) : 35;
                const taxRate = row.taxRate ? parseFloat(row.taxRate.toString()) : 16;
                if (isNaN(price) || price <= 0) {
                    errors.push(`Fila ${rowNum}: Precio debe ser un número válido > 0`);
                    continue;
                }
                if (isNaN(stock)) {
                    errors.push(`Fila ${rowNum}: Stock debe ser un número válido`);
                    continue;
                }
                productsToCreate.push({
                    name: row.name.toString().trim(),
                    barcode: row.barcode ? row.barcode.toString().trim() : undefined,
                    price,
                    cost,
                    marginPercentage,
                    stock,
                    categoryId: row.categoryId ? row.categoryId.toString().trim() : undefined,
                    categoryName: row.categoryName ? row.categoryName.toString().trim() : undefined,
                    partNumber: row.partNumber ? row.partNumber.toString().trim() : undefined,
                    brand: row.brand ? row.brand.toString().trim() : undefined,
                    taxRate,
                    description: row.description ? row.description.toString().trim() : undefined,
                });
            }
            catch (error) {
                errors.push(`Fila ${rowNum}: Error al parsear datos - ${String(error)}`);
            }
        }
        if (productsToCreate.length === 0) {
            return res.status(400).json({
                message: "No hay productos válidos para crear",
                errors,
            });
        }
        // Crear productos
        const createdProducts = [];
        const creationErrors = [];
        for (let i = 0; i < productsToCreate.length; i++) {
            const productData = productsToCreate[i];
            try {
                // Resolver categoría
                let categoryId = productData.categoryId;
                if (!categoryId && productData.categoryName) {
                    const category = await categoryRepo.findOne({
                        where: { name: productData.categoryName },
                    });
                    if (category) {
                        categoryId = category.id;
                    }
                    else {
                        // Crear categoría si no existe
                        const newCategory = categoryRepo.create({
                            name: productData.categoryName,
                            icon: "📦",
                            color: "#6366f1",
                            isActive: true,
                        });
                        const savedCategory = await categoryRepo.save(newCategory);
                        categoryId = savedCategory.id;
                    }
                }
                // Verificar que el barcode sea único
                if (productData.barcode) {
                    const existing = await productRepo.findOne({
                        where: { barcode: productData.barcode },
                    });
                    if (existing) {
                        creationErrors.push(`Producto "${productData.name}": Código de barras duplicado`);
                        continue;
                    }
                }
                // Crear producto
                const product = productRepo.create({
                    name: productData.name,
                    barcode: productData.barcode,
                    price: productData.price,
                    cost: productData.cost,
                    marginPercentage: productData.marginPercentage,
                    stock: productData.stock,
                    categoryId: categoryId || null,
                    partNumber: productData.partNumber,
                    brand: productData.brand,
                    taxRate: productData.taxRate,
                    description: productData.description,
                    isActive: true,
                });
                const saved = await productRepo.save(product);
                createdProducts.push(saved);
            }
            catch (error) {
                creationErrors.push(`Error creando producto "${productData.name}": ${String(error)}`);
            }
        }
        res.status(201).json({
            message: `${createdProducts.length} productos creados exitosamente`,
            created: createdProducts.length,
            errors: creationErrors.length > 0 ? creationErrors : undefined,
            products: createdProducts,
        });
    }
    catch (error) {
        console.error("Error en upload masivo:", error);
        res.status(500).json({ message: "Error procesando archivo", error: String(error) });
    }
};
exports.uploadProductsFromFile = uploadProductsFromFile;
