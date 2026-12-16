"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createBulkPurchaseOrders = exports.getTodaysSalesForReordering = exports.getLowStockProductsBySupplier = exports.calculatePaymentStatuses = exports.updatePaymentStatus = exports.updatePurchaseStatus = exports.cancelPurchase = exports.createPurchase = exports.getPurchaseById = exports.getPurchases = exports.getProductsBySupplier = void 0;
const database_1 = require("../config/database");
const Purchase_1 = require("../entities/Purchase");
const PurchaseItem_1 = require("../entities/PurchaseItem");
const Product_1 = require("../entities/Product");
const Supplier_1 = require("../entities/Supplier");
const purchaseRepo = database_1.AppDataSource.getRepository(Purchase_1.Purchase);
const purchaseItemRepo = database_1.AppDataSource.getRepository(PurchaseItem_1.PurchaseItem);
const productRepo = database_1.AppDataSource.getRepository(Product_1.Product);
const supplierRepo = database_1.AppDataSource.getRepository(Supplier_1.Supplier);
// Generar número de compra
const generatePurchaseNumber = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `COMPRA-${year}${month}${day}-${random}`;
};
// Obtener productos por proveedor
const getProductsBySupplier = async (req, res) => {
    try {
        const { supplierId } = req.params;
        if (!supplierId || typeof supplierId !== 'string') {
            return res.status(400).json({ message: "ID de proveedor inválido" });
        }
        // Verificar que el proveedor existe
        const supplier = await supplierRepo.findOne({ where: { id: supplierId } });
        if (!supplier) {
            return res.status(404).json({ message: "Proveedor no encontrado" });
        }
        // Obtener productos que vende este proveedor
        const products = await productRepo
            .createQueryBuilder("product")
            .innerJoinAndSelect("product.suppliers", "suppliers")
            .where("suppliers.id = :supplierId", { supplierId })
            .andWhere("product.isActive = true")
            .leftJoinAndSelect("product.category", "category")
            .orderBy("product.name", "ASC")
            .getMany();
        res.json(products);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener productos del proveedor" });
    }
};
exports.getProductsBySupplier = getProductsBySupplier;
// Obtener todas las compras
const getPurchases = async (req, res) => {
    try {
        const purchases = await purchaseRepo.find({
            relations: ["supplier", "user", "items"],
            order: { createdAt: "DESC" }
        });
        res.json(purchases);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener compras" });
    }
};
exports.getPurchases = getPurchases;
// Obtener compra por ID
const getPurchaseById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID inválido" });
        }
        const purchase = await purchaseRepo.findOne({
            where: { id },
            relations: ["supplier", "user", "items"]
        });
        if (!purchase) {
            return res.status(404).json({ message: "Compra no encontrada" });
        }
        res.json(purchase);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener compra" });
    }
};
exports.getPurchaseById = getPurchaseById;
// Crear compra
const createPurchase = async (req, res) => {
    try {
        const { supplierId, items, notes, invoiceNumber, status } = req.body;
        const userId = req.user?.id;
        if (!supplierId) {
            return res.status(400).json({ message: "Debe seleccionar un proveedor" });
        }
        if (!items || items.length === 0) {
            return res.status(400).json({ message: "Debe agregar al menos un producto" });
        }
        // Verificar proveedor
        const supplier = await supplierRepo.findOne({ where: { id: supplierId } });
        if (!supplier) {
            return res.status(404).json({ message: "Proveedor no encontrado" });
        }
        // Calcular totales
        // EL PRECIO INGRESADO YA INCLUYE IVA, así que necesitamos extraerlo
        let subtotal = 0;
        let tax = 0;
        for (const item of items) {
            const totalWithIva = item.unitCost * item.quantity;
            // Desglosar IVA: total / 1.16 = precio sin IVA
            const itemSubtotal = totalWithIva / 1.16;
            const itemTax = totalWithIva - itemSubtotal;
            subtotal += itemSubtotal;
            tax += itemTax;
        }
        const total = subtotal + tax;
        // Crear compra con estado 'pending' por defecto
        // Calcular fecha de vencimiento: 30 días a partir de hoy
        const purchaseDate = new Date();
        const dueDate = new Date(purchaseDate);
        dueDate.setDate(dueDate.getDate() + 30);
        const purchase = purchaseRepo.create({
            purchaseNumber: generatePurchaseNumber(),
            supplierId,
            userId,
            subtotal,
            tax,
            total,
            status: status || 'pending',
            purchaseDate,
            dueDate,
            paymentStatus: 'pending',
            notes,
            invoiceNumber
        });
        await purchaseRepo.save(purchase);
        // Crear items de compra y actualizar stock SOLO cuando se complete
        // Por ahora solo guardamos los items sin actualizar stock
        for (const item of items) {
            // EL PRECIO YA INCLUYE IVA, extraerlo
            const totalWithIva = item.unitCost * item.quantity;
            const itemSubtotal = totalWithIva / 1.16;
            const itemTax = totalWithIva - itemSubtotal;
            const purchaseItem = purchaseItemRepo.create({
                purchaseId: purchase.id,
                productId: item.productId,
                productName: item.productName,
                quantity: item.quantity,
                unitCost: item.unitCost,
                subtotal: itemSubtotal,
                tax: itemTax,
                total: totalWithIva
            });
            await purchaseItemRepo.save(purchaseItem);
            // NO actualizar stock aquí - solo cuando la compra se complete
        }
        const completedPurchase = await purchaseRepo.findOne({
            where: { id: purchase.id },
            relations: ["supplier", "user", "items"]
        });
        res.status(201).json(completedPurchase);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al crear compra" });
    }
};
exports.createPurchase = createPurchase;
// Cancelar compra
const cancelPurchase = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID inválido" });
        }
        const purchase = await purchaseRepo.findOne({
            where: { id },
            relations: ["items"]
        });
        if (!purchase) {
            return res.status(404).json({ message: "Compra no encontrada" });
        }
        if (purchase.status === "cancelled") {
            return res.status(400).json({ message: "La compra ya está cancelada" });
        }
        // Devolver stock
        for (const item of purchase.items) {
            const product = await productRepo.findOne({ where: { id: item.productId } });
            if (product) {
                product.stock -= item.quantity;
                await productRepo.save(product);
            }
        }
        purchase.status = "cancelled";
        await purchaseRepo.save(purchase);
        res.json({ message: "Compra cancelada exitosamente", purchase });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al cancelar compra" });
    }
};
exports.cancelPurchase = cancelPurchase;
// Actualizar estado de compra
const updatePurchaseStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID inválido" });
        }
        const purchase = await purchaseRepo.findOne({
            where: { id },
            relations: ["items"]
        });
        if (!purchase) {
            return res.status(404).json({ message: "Compra no encontrada" });
        }
        const oldStatus = purchase.status;
        purchase.status = status;
        // Si se está completando la compra (cambiando a 'completed'), actualizar stock
        if (status === 'completed' && oldStatus !== 'completed') {
            for (const item of purchase.items) {
                const product = await productRepo.findOne({ where: { id: item.productId } });
                if (product) {
                    product.stock += item.quantity;
                    await productRepo.save(product);
                    console.log(`✅ Stock actualizado: ${product.name} +${item.quantity} (nuevo stock: ${product.stock})`);
                }
            }
        }
        // Si se está cancelando la compra y ya estaba completada, devolver stock
        if (status === 'cancelled' && oldStatus === 'completed') {
            for (const item of purchase.items) {
                const product = await productRepo.findOne({ where: { id: item.productId } });
                if (product) {
                    product.stock -= item.quantity;
                    await productRepo.save(product);
                    console.log(`⚠️ Stock revertido: ${product.name} -${item.quantity} (nuevo stock: ${product.stock})`);
                }
            }
        }
        await purchaseRepo.save(purchase);
        res.json({ message: "Estado actualizado correctamente", purchase });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al actualizar estado" });
    }
};
exports.updatePurchaseStatus = updatePurchaseStatus;
// Actualizar estatus de pago
const updatePaymentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { paymentStatus } = req.body;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID inválido" });
        }
        if (!['pending', 'paid', 'overdue'].includes(paymentStatus)) {
            return res.status(400).json({ message: "Estatus de pago inválido" });
        }
        const purchase = await purchaseRepo.findOne({ where: { id } });
        if (!purchase) {
            return res.status(404).json({ message: "Compra no encontrada" });
        }
        const today = new Date();
        const dueDate = new Date(purchase.dueDate);
        const isOverdue = today > dueDate;
        // Validar transiciones de estado permitidas
        // De pending solo se puede ir a "paid"
        if (purchase.paymentStatus === 'pending') {
            if (paymentStatus === 'paid') {
                purchase.paymentStatus = 'paid';
            }
            else if (paymentStatus === 'overdue') {
                // Si la fecha pasó, se puede marcar como vencida
                if (isOverdue) {
                    purchase.paymentStatus = 'overdue';
                }
                else {
                    return res.status(400).json({ message: "La compra aún no está vencida" });
                }
            }
            else {
                return res.status(400).json({ message: "No se puede cambiar el estatus de esta manera" });
            }
        }
        // De paid no se puede cambiar
        else if (purchase.paymentStatus === 'paid') {
            return res.status(400).json({ message: "Una compra pagada no puede cambiar su estatus" });
        }
        // De overdue no se puede cambiar
        else if (purchase.paymentStatus === 'overdue') {
            return res.status(400).json({ message: "Una compra vencida no puede cambiar su estatus" });
        }
        await purchaseRepo.save(purchase);
        res.json({ message: "Estatus de pago actualizado", purchase });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al actualizar estatus de pago" });
    }
};
exports.updatePaymentStatus = updatePaymentStatus;
// Calcular estatus de pago automáticamente para todas las compras
const calculatePaymentStatuses = async () => {
    try {
        const purchases = await purchaseRepo.find();
        const today = new Date();
        for (const purchase of purchases) {
            if (purchase.paymentStatus === 'paid')
                continue; // Si ya está pagada, no cambiar
            const dueDate = new Date(purchase.dueDate);
            if (today > dueDate) {
                purchase.paymentStatus = 'overdue';
            }
            else {
                purchase.paymentStatus = 'pending';
            }
            await purchaseRepo.save(purchase);
        }
    }
    catch (error) {
        console.error('Error calculando estatuses de pago:', error);
    }
};
exports.calculatePaymentStatuses = calculatePaymentStatuses;
// Obtener productos de bajo stock agrupados por proveedor
const getLowStockProductsBySupplier = async (req, res) => {
    try {
        const { threshold = 10 } = req.query;
        const stockThreshold = parseInt(threshold) || 10;
        // Obtener productos activos con stock bajo
        const products = await productRepo
            .createQueryBuilder("product")
            .leftJoinAndSelect("product.suppliers", "suppliers")
            .leftJoinAndSelect("product.category", "category")
            .where("product.isActive = true")
            .andWhere("product.stock <= :threshold", { threshold: stockThreshold })
            .andWhere("suppliers.id IS NOT NULL")
            .andWhere("suppliers.isActive = true")
            .orderBy("suppliers.name", "ASC")
            .addOrderBy("product.name", "ASC")
            .getMany();
        // Agrupar por proveedor
        const groupedBySupplier = {};
        for (const product of products) {
            if (product.suppliers && product.suppliers.length > 0) {
                for (const supplier of product.suppliers) {
                    if (!groupedBySupplier[supplier.id]) {
                        groupedBySupplier[supplier.id] = {
                            supplier: {
                                id: supplier.id,
                                name: supplier.name,
                                phone: supplier.phone,
                                email: supplier.email
                            },
                            products: []
                        };
                    }
                    groupedBySupplier[supplier.id].products.push({
                        id: product.id,
                        name: product.name,
                        barcode: product.barcode,
                        currentStock: product.stock,
                        reorderLevel: product.reorderLevel || 10,
                        category: product.category?.name || 'Sin categoría'
                    });
                }
            }
        }
        const result = Object.values(groupedBySupplier);
        res.json(result);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener productos de bajo stock" });
    }
};
exports.getLowStockProductsBySupplier = getLowStockProductsBySupplier;
// Obtener productos vendidos hoy agrupados por proveedor
const getTodaysSalesForReordering = async (req, res) => {
    try {
        console.log("🔍 Buscando productos vendidos hoy...");
        // Obtener ventas de hoy - usar UTC para ser consistentes
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
        console.log(`Buscando ventas entre ${today} y ${tomorrow}`);
        // Obtener items de ventas de hoy sin las restricciones de proveedores activos
        const SaleItem = database_1.AppDataSource.getRepository("SaleItem");
        const salesItems = await SaleItem
            .createQueryBuilder("saleItem")
            .innerJoinAndSelect("saleItem.sale", "sale")
            .innerJoinAndSelect("saleItem.product", "product")
            .leftJoinAndSelect("product.suppliers", "suppliers")
            .leftJoinAndSelect("product.category", "category")
            .where("sale.createdAt >= :today", { today })
            .andWhere("sale.createdAt < :tomorrow", { tomorrow })
            .andWhere("sale.status = :status", { status: "completed" })
            .andWhere("product.isActive = true")
            .getMany();
        console.log(`📦 Encontrados ${salesItems.length} items de venta`);
        // Agrupar por proveedor y sumar cantidades
        const groupedBySupplier = {};
        const quantitiesSold = {};
        for (const item of salesItems) {
            const product = item.product;
            const quantity = item.quantity || 0;
            console.log(`  Producto: ${product.name}, Cantidad: ${quantity}, Proveedores: ${product.suppliers?.length || 0}`);
            // Sumar cantidad total vendida por producto
            quantitiesSold[product.id] = (quantitiesSold[product.id] || 0) + quantity;
            // Agrupar solo si el producto tiene proveedores
            if (product.suppliers && product.suppliers.length > 0) {
                for (const supplier of product.suppliers) {
                    // Solo incluir proveedores activos
                    if (!supplier.isActive)
                        continue;
                    if (!groupedBySupplier[supplier.id]) {
                        groupedBySupplier[supplier.id] = {
                            supplier: {
                                id: supplier.id,
                                name: supplier.name,
                                phone: supplier.phone,
                                email: supplier.email,
                                contactName: supplier.contactName,
                                address: supplier.address,
                                rfc: supplier.rfc
                            },
                            products: []
                        };
                    }
                    // Buscar si el producto ya existe en este proveedor
                    const existingProduct = groupedBySupplier[supplier.id].products.find((p) => p.id === product.id);
                    if (!existingProduct) {
                        groupedBySupplier[supplier.id].products.push({
                            id: product.id,
                            name: product.name,
                            barcode: product.barcode,
                            cost: product.cost,
                            currentStock: product.stock,
                            quantitySoldToday: quantitiesSold[product.id],
                            category: product.category?.name || 'Sin categoría'
                        });
                    }
                }
            }
            else {
                console.log(`  ⚠️ ${product.name} no tiene proveedores asignados`);
            }
        }
        const result = Object.values(groupedBySupplier);
        console.log(`✅ Retornando ${result.length} grupo(s) de proveedor`);
        res.json(result);
    }
    catch (error) {
        console.error("❌ Error en getTodaysSalesForReordering:", error);
        res.status(500).json({ message: "Error al obtener productos vendidos hoy" });
    }
};
exports.getTodaysSalesForReordering = getTodaysSalesForReordering;
// Crear múltiples órdenes de compra (una por proveedor)
const createBulkPurchaseOrders = async (req, res) => {
    try {
        const { orders } = req.body; // Array de { supplierId, items: [{productId, quantity, unitCost}] }
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: "Usuario no autenticado" });
        }
        if (!orders || !Array.isArray(orders) || orders.length === 0) {
            return res.status(400).json({ message: "Debe proporcionar al menos una orden de compra" });
        }
        const createdPurchases = [];
        for (const order of orders) {
            const { supplierId, items } = order;
            if (!supplierId) {
                continue; // Saltar órdenes sin proveedor
            }
            if (!items || items.length === 0) {
                continue; // Saltar órdenes sin items
            }
            // Verificar proveedor
            const supplier = await supplierRepo.findOne({ where: { id: supplierId } });
            if (!supplier) {
                continue; // Saltar si proveedor no existe
            }
            // Calcular totales
            // EL PRECIO INGRESADO YA INCLUYE IVA, así que necesitamos extraerlo
            let subtotal = 0;
            let tax = 0;
            for (const item of items) {
                const totalWithIva = item.unitCost * item.quantity;
                // Desglosar IVA: total / 1.16 = precio sin IVA
                const itemSubtotal = totalWithIva / 1.16;
                const itemTax = totalWithIva - itemSubtotal;
                subtotal += itemSubtotal;
                tax += itemTax;
            }
            const total = subtotal + tax;
            // Crear compra
            const purchaseDate = new Date();
            const dueDate = new Date(purchaseDate);
            dueDate.setDate(dueDate.getDate() + 30);
            const purchase = purchaseRepo.create({
                purchaseNumber: generatePurchaseNumber(),
                supplierId,
                userId,
                subtotal,
                tax,
                total,
                status: 'pending',
                purchaseDate,
                dueDate,
                paymentStatus: 'pending',
                notes: 'Orden de reabastecimiento generada al cierre de turno'
            });
            await purchaseRepo.save(purchase);
            // Crear items de compra
            for (const item of items) {
                const product = await productRepo.findOne({ where: { id: item.productId } });
                const productName = product?.name || 'Producto desconocido';
                // EL PRECIO YA INCLUYE IVA, extraerlo
                const totalWithIva = item.unitCost * item.quantity;
                const itemSubtotal = totalWithIva / 1.16;
                const itemTax = totalWithIva - itemSubtotal;
                const purchaseItem = purchaseItemRepo.create({
                    purchaseId: purchase.id,
                    productId: item.productId,
                    productName,
                    quantity: item.quantity,
                    unitCost: item.unitCost,
                    subtotal: itemSubtotal,
                    tax: itemTax,
                    total: totalWithIva
                });
                await purchaseItemRepo.save(purchaseItem);
            }
            // Obtener compra completa
            const completedPurchase = await purchaseRepo.findOne({
                where: { id: purchase.id },
                relations: ["supplier", "user", "items"]
            });
            createdPurchases.push(completedPurchase);
        }
        res.status(201).json({
            message: `${createdPurchases.length} orden(es) de compra creada(s) exitosamente`,
            purchases: createdPurchases
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al crear órdenes de compra" });
    }
};
exports.createBulkPurchaseOrders = createBulkPurchaseOrders;
