"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateBarcode = exports.updateStock = exports.restoreProduct = exports.deleteProduct = exports.updateProduct = exports.createProduct = exports.getProductByBarcode = exports.getProductById = exports.getProducts = void 0;
const database_1 = require("../config/database");
const Product_1 = require("../entities/Product");
const Category_1 = require("../entities/Category");
const Supplier_1 = require("../entities/Supplier");
const productRepo = database_1.AppDataSource.getRepository(Product_1.Product);
const categoryRepo = database_1.AppDataSource.getRepository(Category_1.Category);
const supplierRepo = database_1.AppDataSource.getRepository(Supplier_1.Supplier);
// Obtener todos los productos
const getProducts = async (req, res) => {
    try {
        const { search, categoryId, minStock, includeInactive } = req.query;
        let query = productRepo.createQueryBuilder("product")
            .leftJoinAndSelect("product.category", "category")
            .leftJoinAndSelect("product.suppliers", "suppliers");
        if (includeInactive !== 'true') {
            query = query.where("product.isActive = true");
        }
        if (search && typeof search === 'string') {
            // Dividir la búsqueda en palabras individuales
            const searchTerms = search.trim().split(/\s+/).filter(term => term.length > 0);
            if (searchTerms.length > 0) {
                // Crear condición que busque TODAS las palabras en CUALQUIER campo
                let whereConditions = [];
                const params = {};
                searchTerms.forEach((term, index) => {
                    const paramName = `search${index}`;
                    params[paramName] = `%${term}%`;
                    // Cada palabra debe estar en al menos uno de estos campos
                    whereConditions.push(`(product.name LIKE :${paramName} OR product.barcode LIKE :${paramName} OR product.partNumber LIKE :${paramName} OR product.brand LIKE :${paramName})`);
                });
                // Unir todas las condiciones con AND
                const finalCondition = whereConditions.join(" AND ");
                query = query.andWhere(finalCondition, params);
            }
        }
        if (categoryId && typeof categoryId === 'string') {
            query = query.andWhere("product.categoryId = :categoryId", { categoryId });
        }
        if (minStock) {
            query = query.andWhere("product.stock <= :minStock", { minStock });
        }
        const products = await query.getMany();
        res.json(products);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener productos" });
    }
};
exports.getProducts = getProducts;
// Obtener producto por ID
const getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID inválido" });
        }
        const product = await productRepo.findOne({
            where: { id },
            relations: ["category", "suppliers"]
        });
        if (!product) {
            return res.status(404).json({ message: "Producto no encontrado" });
        }
        res.json(product);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener producto" });
    }
};
exports.getProductById = getProductById;
// Obtener producto por código de barras
const getProductByBarcode = async (req, res) => {
    try {
        const { barcode } = req.params;
        if (!barcode || typeof barcode !== 'string') {
            return res.status(400).json({ message: "Código de barras inválido" });
        }
        const product = await productRepo.createQueryBuilder("product")
            .leftJoinAndSelect("product.category", "category")
            .leftJoinAndSelect("product.suppliers", "suppliers")
            .where("UPPER(product.barcode) = UPPER(:barcode)", { barcode })
            .getOne();
        if (!product) {
            return res.status(404).json({ message: "Producto no encontrado" });
        }
        res.json(product);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener producto" });
    }
};
exports.getProductByBarcode = getProductByBarcode;
// Crear producto (versión simplificada)
const createProduct = async (req, res) => {
    try {
        const { supplierIds, ...productData } = req.body;
        if (!productData.name || !productData.price) {
            return res.status(400).json({ message: "Nombre y precio son requeridos" });
        }
        // Verificar código de barras único
        if (productData.barcode) {
            const existingProduct = await productRepo.findOne({
                where: { barcode: productData.barcode }
            });
            if (existingProduct) {
                return res.status(400).json({ message: "Ya existe un producto con este código de barras" });
            }
        }
        // Verificar que la categoría existe si se proporcionó
        if (productData.categoryId) {
            const category = await categoryRepo.findOne({ where: { id: productData.categoryId } });
            if (!category) {
                return res.status(400).json({ message: "La categoría seleccionada no existe" });
            }
        }
        // Verificar que los proveedores existen si se proporcionaron
        let suppliers = [];
        if (supplierIds && Array.isArray(supplierIds) && supplierIds.length > 0) {
            suppliers = await supplierRepo.find({
                where: supplierIds.map(id => ({ id }))
            });
            if (suppliers.length !== supplierIds.length) {
                return res.status(400).json({ message: "Uno o más proveedores seleccionados no existen" });
            }
        }
        // Crear y guardar el producto
        const product = productRepo.create({
            ...productData,
            suppliers: suppliers.length > 0 ? suppliers : []
        });
        await productRepo.save(product);
        // Devolver el producto con sus relaciones
        const savedProduct = await productRepo.findOne({
            where: { id: product.id },
            relations: ["category", "suppliers"]
        });
        res.status(201).json(savedProduct);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al crear producto" });
    }
};
exports.createProduct = createProduct;
// Actualizar producto
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID inválido" });
        }
        const { supplierIds, ...productData } = req.body;
        const product = await productRepo.findOne({
            where: { id },
            relations: ["suppliers"]
        });
        if (!product) {
            return res.status(404).json({ message: "Producto no encontrado" });
        }
        // Verificar código de barras único
        if (productData.barcode && productData.barcode !== product.barcode) {
            const existingProduct = await productRepo.findOne({
                where: { barcode: productData.barcode }
            });
            if (existingProduct) {
                return res.status(400).json({ message: "Ya existe otro producto con este código de barras" });
            }
        }
        // Verificar que la categoría existe si se está actualizando
        if (productData.categoryId) {
            const category = await categoryRepo.findOne({ where: { id: productData.categoryId } });
            if (!category) {
                return res.status(400).json({ message: "La categoría seleccionada no existe" });
            }
        }
        // Actualizar suppliers si se proporcionaron
        if (supplierIds !== undefined && Array.isArray(supplierIds)) {
            let suppliers = [];
            if (supplierIds.length > 0) {
                suppliers = await supplierRepo.find({
                    where: supplierIds.map(id => ({ id }))
                });
                if (suppliers.length !== supplierIds.length) {
                    return res.status(400).json({ message: "Uno o más proveedores seleccionados no existen" });
                }
            }
            product.suppliers = suppliers;
        }
        productRepo.merge(product, productData);
        const updated = await productRepo.save(product);
        const updatedProduct = await productRepo.findOne({
            where: { id: updated.id },
            relations: ["category", "suppliers"]
        });
        res.json(updatedProduct);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al actualizar producto" });
    }
};
exports.updateProduct = updateProduct;
// Eliminar producto (soft delete)
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID inválido" });
        }
        const product = await productRepo.findOne({ where: { id } });
        if (!product) {
            return res.status(404).json({ message: "Producto no encontrado" });
        }
        product.isActive = false;
        await productRepo.save(product);
        res.json({ message: "Producto desactivado correctamente" });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al eliminar producto" });
    }
};
exports.deleteProduct = deleteProduct;
// Restaurar producto
const restoreProduct = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID inválido" });
        }
        const product = await productRepo.findOne({ where: { id } });
        if (!product) {
            return res.status(404).json({ message: "Producto no encontrado" });
        }
        product.isActive = true;
        await productRepo.save(product);
        res.json({ message: "Producto restaurado correctamente", product });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al restaurar producto" });
    }
};
exports.restoreProduct = restoreProduct;
// Actualizar stock
const updateStock = async (req, res) => {
    try {
        const { id } = req.params;
        const { quantity, operation } = req.body;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID inválido" });
        }
        if (quantity === undefined || typeof quantity !== 'number') {
            return res.status(400).json({ message: "Cantidad inválida" });
        }
        if (!operation || (operation !== 'add' && operation !== 'subtract')) {
            return res.status(400).json({ message: "Operación inválida. Use 'add' o 'subtract'" });
        }
        const product = await productRepo.findOne({ where: { id } });
        if (!product) {
            return res.status(404).json({ message: "Producto no encontrado" });
        }
        if (operation === 'add') {
            product.stock += quantity;
        }
        else if (operation === 'subtract') {
            if (product.stock < quantity) {
                return res.status(400).json({ message: "Stock insuficiente" });
            }
            product.stock -= quantity;
        }
        await productRepo.save(product);
        res.json(product);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al actualizar stock" });
    }
};
exports.updateStock = updateStock;
// Generar código de barras
const generateBarcode = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID inválido" });
        }
        const product = await productRepo.findOne({ where: { id } });
        if (!product) {
            return res.status(404).json({ message: "Producto no encontrado" });
        }
        if (product.barcode) {
            return res.status(400).json({ message: "El producto ya tiene un código de barras" });
        }
        // Generar código: PROD + primeros 12 caracteres del UUID
        const generatedBarcode = `PROD${id.replace(/-/g, '').substring(0, 12).toUpperCase()}`;
        product.barcode = generatedBarcode;
        await productRepo.save(product);
        res.json({
            message: "Código de barras generado correctamente",
            product
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al generar código de barras" });
    }
};
exports.generateBarcode = generateBarcode;
