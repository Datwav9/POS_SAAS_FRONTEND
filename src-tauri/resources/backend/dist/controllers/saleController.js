"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDailySummary = exports.cancelSale = exports.getSaleById = exports.getSales = exports.createSale = void 0;
const database_1 = require("../config/database");
const Sale_1 = require("../entities/Sale");
const SaleItem_1 = require("../entities/SaleItem");
const Product_1 = require("../entities/Product");
const Customer_1 = require("../entities/Customer");
const Notification_1 = require("../entities/Notification");
const socket_1 = require("../socket");
const priceCalculator_1 = require("../utils/priceCalculator");
const saleRepo = database_1.AppDataSource.getRepository(Sale_1.Sale);
const saleItemRepo = database_1.AppDataSource.getRepository(SaleItem_1.SaleItem);
const productRepo = database_1.AppDataSource.getRepository(Product_1.Product);
const customerRepo = database_1.AppDataSource.getRepository(Customer_1.Customer);
const notificationRepo = database_1.AppDataSource.getRepository(Notification_1.Notification);
// Función para verificar y crear notificación de stock bajo
const checkAndNotifyLowStock = async (product) => {
    console.log(`🔍 Verificando stock de: ${product.name}, stock: ${product.stock}`);
    if (product.stock < 5) {
        console.log(`⚠️ Producto con stock bajo: ${product.name} (${product.stock})`);
        const recentNotification = await notificationRepo
            .createQueryBuilder("n")
            .where("n.type = :type", { type: "stock" })
            .andWhere("json_extract(n.metadata, '$.productId') = :productId", { productId: product.id })
            .andWhere("n.createdAt > :date", { date: new Date(Date.now() - 300000) })
            .getOne();
        console.log(`Notificación reciente: ${recentNotification ? 'SÍ existe' : 'NO existe'}`);
        if (!recentNotification) {
            const notification = notificationRepo.create({
                title: "⚠️ Stock Bajo",
                message: `El producto "${product.name}" tiene solo ${product.stock} unidades restantes.`,
                type: "stock",
                priority: product.stock <= 2 ? "high" : "medium",
                metadata: { productId: product.id, productName: product.name, stock: product.stock }
            });
            await notificationRepo.save(notification);
            console.log(`✅ Notificación guardada en BD: ${notification.id}`);
            (0, socket_1.broadcastNotification)(notification);
            console.log(`📨 broadcastNotification ejecutado`);
        }
        else {
            console.log(`⏭️ No se crea notificación porque ya existe una reciente`);
        }
    }
    else {
        console.log(`✅ Stock suficiente (${product.stock} >= 5), no se genera notificación`);
    }
};
// Función para verificar y crear notificación de crédito cercano al límite
const checkAndNotifyCredit = async (customer) => {
    const creditLimit = customer.creditLimit;
    const currentCredit = customer.currentCredit;
    const available = creditLimit - currentCredit;
    const usedPercentage = (currentCredit / creditLimit) * 100;
    // Solo si tiene límite de crédito y está cerca del límite (menos del 20% disponible)
    if (creditLimit > 0 && available < creditLimit * 0.2 && available >= 0) {
        // Verificar si ya existe una notificación reciente (último día)
        const recentNotification = await notificationRepo
            .createQueryBuilder("n")
            .where("n.type = :type", { type: "credit" })
            .andWhere("json_extract(n.metadata, '$.customerId') = :customerId", { customerId: customer.id })
            .andWhere("n.createdAt > :date", { date: new Date(Date.now() - 86400000) })
            .getOne();
        if (!recentNotification) {
            const notification = notificationRepo.create({
                title: "💰 Alerta de Crédito",
                message: `El cliente "${customer.name} ${customer.lastName || ''}" ha utilizado el ${usedPercentage.toFixed(0)}% de su límite de crédito. Le queda $${available.toFixed(2)} disponible.`,
                type: "credit",
                priority: available <= 0 ? "high" : "medium",
                metadata: { customerId: customer.id, customerName: customer.name, creditUsed: currentCredit, creditLimit, available }
            });
            await notificationRepo.save(notification);
            // Enviar notificación en tiempo real
            (0, socket_1.broadcastNotification)(notification);
            console.log(`📨 Notificación de crédito emitida: ${customer.name}`);
        }
    }
};
// Generar número de ticket único
const generateTicketNumber = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `TICKET-${year}${month}${day}-${hours}${minutes}${seconds}-${random}`;
};
// ==================== FUNCIONES PRINCIPALES ====================
// Crear nueva venta
const createSale = async (req, res) => {
    try {
        const { items, paymentMethod, paymentDetails, subtotal, tax, total, customerId } = req.body;
        const userId = req.user?.id;
        // Validaciones iniciales
        if (!userId) {
            return res.status(401).json({ message: "Usuario no autenticado" });
        }
        if (!items || items.length === 0) {
            return res.status(400).json({ message: "No hay productos en la venta" });
        }
        // Verificar stock disponible antes de procesar
        for (const item of items) {
            const product = await productRepo.findOne({ where: { id: item.productId } });
            if (!product) {
                return res.status(404).json({ message: `Producto ${item.productName} no encontrado` });
            }
            if (product.stock < item.quantity) {
                return res.status(400).json({
                    message: `Stock insuficiente para ${product.name}. Disponible: ${product.stock}`
                });
            }
        }
        // Procesar cliente según método de pago
        let finalCustomerId = customerId;
        let customer = null;
        if (paymentMethod === "credit") {
            // Venta a crédito - requiere cliente seleccionado
            if (!customerId) {
                return res.status(400).json({ message: "Para ventas a crédito debe seleccionar un cliente" });
            }
            customer = await customerRepo.findOne({ where: { id: customerId } });
            if (!customer) {
                return res.status(404).json({ message: "Cliente no encontrado" });
            }
            const availableCredit = customer.creditLimit - customer.currentCredit;
            if (availableCredit < total) {
                return res.status(400).json({
                    message: `Cliente excede límite de crédito. Disponible: $${availableCredit.toFixed(2)}`
                });
            }
        }
        else {
            // Venta normal - usar cliente "Mostrador" si no se seleccionó ninguno
            if (!finalCustomerId) {
                const defaultCustomer = await customerRepo.findOne({
                    where: { email: "mostrador@pos.com" }
                });
                if (defaultCustomer) {
                    finalCustomerId = defaultCustomer.id;
                }
            }
        }
        // Pre-crear la venta con valores iniciales (se actualizarán después)
        const sale = saleRepo.create({
            ticketNumber: generateTicketNumber(),
            userId,
            customerId: finalCustomerId,
            subtotal: 0,
            tax: 0,
            total: 0,
            paymentMethod: paymentMethod || "cash",
            paymentDetails: paymentDetails || {},
            status: "completed"
        });
        await saleRepo.save(sale);
        // Crear items de venta y actualizar stock
        const updatedProducts = [];
        let recalculatedSubtotal = 0;
        let recalculatedTax = 0;
        for (const item of items) {
            // Obtener el producto
            const product = await productRepo.findOne({ where: { id: item.productId } });
            if (!product) {
                return res.status(404).json({ message: `Producto ${item.productId} no encontrado` });
            }
            // El unitPrice YA INCLUYE IVA (es el precio final)
            // Solo desglosamos para contabilidad (base + IVA)
            const priceBreakdown = (0, priceCalculator_1.calculateBaseFromTotal)(item.unitPrice, 0.16);
            // Calcular subtotal y tax para este item
            const itemSubtotal = priceBreakdown.priceWithoutTax * item.quantity;
            const itemTax = priceBreakdown.taxAmount * item.quantity;
            const itemTotal = item.unitPrice * item.quantity;
            recalculatedSubtotal += itemSubtotal;
            recalculatedTax += itemTax;
            // Crear item de venta con valores correctos
            const saleItem = saleItemRepo.create({
                saleId: sale.id,
                productId: item.productId,
                productName: item.productName,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                subtotal: parseFloat(itemSubtotal.toFixed(2)),
                tax: parseFloat(itemTax.toFixed(2)),
                total: parseFloat(itemTotal.toFixed(2))
            });
            await saleItemRepo.save(saleItem);
            // Actualizar stock del producto
            product.stock -= item.quantity;
            await productRepo.save(product);
            updatedProducts.push(product);
        }
        // Actualizar la venta con los valores recalculados
        const recalculatedTotal = recalculatedSubtotal + recalculatedTax;
        sale.subtotal = parseFloat(recalculatedSubtotal.toFixed(2));
        sale.tax = parseFloat(recalculatedTax.toFixed(2));
        sale.total = parseFloat(recalculatedTotal.toFixed(2));
        await saleRepo.save(sale);
        // Actualizar crédito del cliente si es venta a crédito
        if (paymentMethod === "credit" && customer) {
            customer.currentCredit = Number(customer.currentCredit) + Number(total);
            await customerRepo.save(customer);
            // Verificar y notificar sobre crédito cercano al límite
            await checkAndNotifyCredit(customer);
        }
        // Verificar stock bajo para cada producto actualizado y generar notificaciones
        for (const product of updatedProducts) {
            await checkAndNotifyLowStock(product);
        }
        // Obtener la venta completa con relaciones
        const completedSale = await saleRepo.findOne({
            where: { id: sale.id },
            relations: ["items", "user", "customer"]
        });
        res.status(201).json(completedSale);
    }
    catch (error) {
        console.error("Error al crear venta:", error);
        res.status(500).json({ message: "Error al procesar la venta" });
    }
};
exports.createSale = createSale;
// Obtener todas las ventas
const getSales = async (req, res) => {
    try {
        const { startDate, endDate, status } = req.query;
        let query = saleRepo.createQueryBuilder("sale")
            .select([
            "sale.id",
            "sale.ticketNumber",
            "sale.total",
            "sale.subtotal",
            "sale.tax",
            "sale.paymentMethod",
            "sale.status",
            "sale.createdAt",
            "sale.userId",
            "sale.customerId",
            "items.id",
            "items.productId",
            "items.productName",
            "items.quantity",
            "items.unitPrice",
            "items.total",
            "user.id",
            "user.fullName",
            "customer.id",
            "customer.name"
        ])
            .leftJoin("sale.items", "items")
            .leftJoin("sale.user", "user")
            .leftJoin("sale.customer", "customer")
            .orderBy("sale.createdAt", "DESC");
        if (startDate && typeof startDate === 'string') {
            query = query.andWhere("sale.createdAt >= :startDate", { startDate });
        }
        if (endDate && typeof endDate === 'string') {
            query = query.andWhere("sale.createdAt <= :endDate", { endDate });
        }
        if (status && typeof status === 'string') {
            query = query.andWhere("sale.status = :status", { status });
        }
        const sales = await query.getMany();
        res.json(sales);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener ventas" });
    }
};
exports.getSales = getSales;
// Obtener venta por ID
const getSaleById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID inválido" });
        }
        const sale = await saleRepo.findOne({
            where: { id },
            relations: ["items", "items.product", "user", "customer"]
        });
        if (!sale) {
            return res.status(404).json({ message: "Venta no encontrada" });
        }
        res.json(sale);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener venta" });
    }
};
exports.getSaleById = getSaleById;
// Cancelar venta (devolver stock)
const cancelSale = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== 'string') {
            return res.status(400).json({ message: "ID inválido" });
        }
        const sale = await saleRepo.findOne({
            where: { id },
            relations: ["items"]
        });
        if (!sale) {
            return res.status(404).json({ message: "Venta no encontrada" });
        }
        if (sale.status === "cancelled") {
            return res.status(400).json({ message: "La venta ya está cancelada" });
        }
        // Devolver stock
        for (const item of sale.items) {
            const product = await productRepo.findOne({ where: { id: item.productId } });
            if (product) {
                product.stock += item.quantity;
                await productRepo.save(product);
            }
        }
        // Si era venta a crédito, devolver crédito
        if (sale.paymentMethod === "credit" && sale.customerId) {
            const customer = await customerRepo.findOne({ where: { id: sale.customerId } });
            if (customer) {
                customer.currentCredit = Number(customer.currentCredit) - Number(sale.total);
                await customerRepo.save(customer);
            }
        }
        sale.status = "cancelled";
        await saleRepo.save(sale);
        res.json({ message: "Venta cancelada exitosamente", sale });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al cancelar venta" });
    }
};
exports.cancelSale = cancelSale;
// Obtener resumen del día (corte de caja)
const getDailySummary = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const sales = await saleRepo.find({
            where: {
                createdAt: { $between: [today, tomorrow] },
                status: "completed"
            }
        });
        const summary = {
            date: today,
            totalSales: sales.length,
            totalRevenue: sales.reduce((sum, sale) => sum + Number(sale.total), 0),
            totalTax: sales.reduce((sum, sale) => sum + Number(sale.tax), 0),
            paymentsByMethod: {
                cash: sales.filter(s => s.paymentMethod === "cash").reduce((sum, s) => sum + Number(s.total), 0),
                card: sales.filter(s => s.paymentMethod === "card").reduce((sum, s) => sum + Number(s.total), 0),
                transfer: sales.filter(s => s.paymentMethod === "transfer").reduce((sum, s) => sum + Number(s.total), 0),
                credit: sales.filter(s => s.paymentMethod === "credit").reduce((sum, s) => sum + Number(s.total), 0)
            }
        };
        res.json(summary);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener resumen del día" });
    }
};
exports.getDailySummary = getDailySummary;
