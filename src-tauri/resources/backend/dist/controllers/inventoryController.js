"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStockSummary = exports.getMovements = exports.addStock = exports.searchProduct = void 0;
const database_1 = require("../config/database");
const Product_1 = require("../entities/Product");
const InventoryMovement_1 = require("../entities/InventoryMovement");
/**
 * Buscar producto por barcode, nombre o nÃºmero de parte
 */
const searchProduct = async (req, res) => {
    try {
        const { query } = req.query;
        if (!query || typeof query !== "string") {
            return res.status(400).json({ message: "Query parameter required" });
        }
        const productRepository = database_1.AppDataSource.getRepository(Product_1.Product);
        const products = await productRepository
            .createQueryBuilder("product")
            .leftJoinAndSelect("product.category", "category")
            .where("product.barcode LIKE :query OR product.name LIKE :query OR product.partNumber LIKE :query", { query: `%${query}%` })
            .andWhere("product.isActive = :active", { active: true })
            .limit(10)
            .getMany();
        res.json(products);
    }
    catch (error) {
        console.error("Error searching product:", error);
        res.status(500).json({ message: "Error searching product" });
    }
};
exports.searchProduct = searchProduct;
/**
 * Ingresar stock a un producto
 */
const addStock = async (req, res) => {
    try {
        const { productId, quantity, reference, notes } = req.body;
        const userId = req.user?.id;
        if (!productId || !quantity || quantity <= 0) {
            return res.status(400).json({
                message: "productId and quantity (> 0) are required"
            });
        }
        const productRepository = database_1.AppDataSource.getRepository(Product_1.Product);
        const movementRepository = database_1.AppDataSource.getRepository(InventoryMovement_1.InventoryMovement);
        // Buscar producto
        const product = await productRepository.findOne({
            where: { id: productId }
        });
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        const previousStock = product.stock;
        const newStock = previousStock + quantity;
        // Actualizar stock del producto
        product.stock = newStock;
        await productRepository.save(product);
        // Registrar movimiento
        const movement = movementRepository.create({
            product,
            productId,
            type: "entry",
            quantity,
            reference: reference || null,
            notes: notes || null,
            previousStock,
            newStock,
            userId
        });
        await movementRepository.save(movement);
        res.json({
            message: "Stock added successfully",
            product: {
                id: product.id,
                name: product.name,
                barcode: product.barcode,
                previousStock,
                quantity,
                newStock
            },
            movement
        });
    }
    catch (error) {
        console.error("Error adding stock:", error);
        res.status(500).json({ message: "Error adding stock" });
    }
};
exports.addStock = addStock;
/**
 * Obtener historial de movimientos de inventario
 */
const getMovements = async (req, res) => {
    try {
        const { productId, limit = 20, offset = 0 } = req.query;
        const movementRepository = database_1.AppDataSource.getRepository(InventoryMovement_1.InventoryMovement);
        let query = movementRepository
            .createQueryBuilder("movement")
            .leftJoinAndSelect("movement.product", "product")
            .leftJoinAndSelect("movement.user", "user")
            .orderBy("movement.createdAt", "DESC");
        if (productId && typeof productId === "string") {
            query = query.where("movement.productId = :productId", { productId });
        }
        const [movements, total] = await query
            .skip(Number(offset))
            .take(Number(limit))
            .getManyAndCount();
        res.json({
            movements,
            total,
            limit: Number(limit),
            offset: Number(offset)
        });
    }
    catch (error) {
        console.error("Error getting movements:", error);
        res.status(500).json({ message: "Error getting movements" });
    }
};
exports.getMovements = getMovements;
/**
 * Obtener resumen de stock por producto
 */
const getStockSummary = async (req, res) => {
    try {
        const productRepository = database_1.AppDataSource.getRepository(Product_1.Product);
        const products = await productRepository
            .createQueryBuilder("product")
            .leftJoinAndSelect("product.category", "category")
            .where("product.isActive = :active", { active: true })
            .orderBy("product.stock", "ASC") // Mostrar primero los de bajo stock
            .getMany();
        const summary = products.map(p => ({
            id: p.id,
            name: p.name,
            barcode: p.barcode,
            partNumber: p.partNumber,
            stock: p.stock,
            price: p.price,
            category: p.category?.name || "Sin categorÃ­a",
            lowStock: p.stock <= 10 // Flag para productos con bajo stock
        }));
        res.json(summary);
    }
    catch (error) {
        console.error("Error getting stock summary:", error);
        res.status(500).json({ message: "Error getting stock summary" });
    }
};
exports.getStockSummary = getStockSummary;
