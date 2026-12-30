"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.exportToPDF = exports.getSalesByWeekdayReport = exports.getSalesByHourReport = exports.getInventoryReport = exports.getProfitReport = exports.getTopCustomersReport = exports.getTopProductsReport = exports.getSalesReport = void 0;
const database_1 = require("../config/database");
const Sale_1 = require("../entities/Sale");
const SaleItem_1 = require("../entities/SaleItem");
const Product_1 = require("../entities/Product");
const Customer_1 = require("../entities/Customer");
const User_1 = require("../entities/User");
const pdfService_1 = require("../services/pdfService");
const saleRepo = database_1.AppDataSource.getRepository(Sale_1.Sale);
const saleItemRepo = database_1.AppDataSource.getRepository(SaleItem_1.SaleItem);
const productRepo = database_1.AppDataSource.getRepository(Product_1.Product);
const customerRepo = database_1.AppDataSource.getRepository(Customer_1.Customer);
const userRepo = database_1.AppDataSource.getRepository(User_1.User);
// 1. Reporte de ventas por período
const getSalesReport = async (req, res) => {
    try {
        const { startDate, endDate, paymentMethod, userId } = req.query;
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
            "user.id",
            "user.fullName",
            "customer.id",
            "customer.name"
        ])
            .leftJoin("sale.user", "user")
            .leftJoin("sale.customer", "customer")
            .where("sale.status = :status", { status: "completed" });
        if (startDate && typeof startDate === 'string') {
            query = query.andWhere("sale.createdAt >= :startDate", { startDate });
        }
        if (endDate && typeof endDate === 'string') {
            query = query.andWhere("sale.createdAt <= :endDate", { endDate });
        }
        if (paymentMethod && paymentMethod !== 'all') {
            query = query.andWhere("sale.paymentMethod = :paymentMethod", { paymentMethod });
        }
        if (userId && userId !== 'all') {
            query = query.andWhere("sale.userId = :userId", { userId });
        }
        const sales = await query.getMany();
        // Estadísticas generales
        const totalSales = sales.length;
        const totalRevenue = sales.reduce((sum, sale) => sum + Number(sale.total), 0);
        const averageTicket = totalSales > 0 ? totalRevenue / totalSales : 0;
        // Ventas por método de pago
        const paymentsByMethod = {
            cash: sales.filter(s => s.paymentMethod === "cash").reduce((sum, s) => sum + Number(s.total), 0),
            card: sales.filter(s => s.paymentMethod === "card").reduce((sum, s) => sum + Number(s.total), 0),
            transfer: sales.filter(s => s.paymentMethod === "transfer").reduce((sum, s) => sum + Number(s.total), 0),
            credit: sales.filter(s => s.paymentMethod === "credit").reduce((sum, s) => sum + Number(s.total), 0)
        };
        // Ventas por día
        const salesByDay = {};
        for (const sale of sales) {
            const date = sale.createdAt.toISOString().split('T')[0];
            if (!salesByDay[date]) {
                salesByDay[date] = { date, sales: 0, revenue: 0 };
            }
            salesByDay[date].sales++;
            salesByDay[date].revenue += Number(sale.total);
        }
        res.json({
            summary: {
                totalSales,
                totalRevenue: Math.round(totalRevenue * 100) / 100,
                averageTicket: Math.round(averageTicket * 100) / 100,
                paymentsByMethod
            },
            salesByDay: Object.values(salesByDay).sort((a, b) => a.date.localeCompare(b.date)),
            sales
        });
    }
    catch (error) {
        console.error("Error en getSalesReport:", error);
        res.status(500).json({ message: "Error al generar reporte de ventas", error: String(error) });
    }
};
exports.getSalesReport = getSalesReport;
// 2. Reporte de productos más vendidos
const getTopProductsReport = async (req, res) => {
    try {
        const { startDate, endDate, limit = 20 } = req.query;
        // Obtener todos los sale items con sus ventas usando query builder
        let query = saleItemRepo.createQueryBuilder("item")
            .select([
            "item.id",
            "item.productId",
            "item.productName",
            "item.quantity",
            "item.unitPrice",
            "item.total",
            "sale.id",
            "sale.createdAt",
            "sale.status"
        ])
            .leftJoin("item.sale", "sale")
            .where("sale.status = :status", { status: "completed" });
        if (startDate && typeof startDate === 'string') {
            query = query.andWhere("sale.createdAt >= :startDate", { startDate });
        }
        if (endDate && typeof endDate === 'string') {
            query = query.andWhere("sale.createdAt <= :endDate", { endDate });
        }
        const saleItems = await query.getMany();
        // Agrupar por producto
        const productMap = {};
        for (const item of saleItems) {
            if (!productMap[item.productId]) {
                productMap[item.productId] = {
                    productId: item.productId,
                    productName: item.productName,
                    totalQuantity: 0,
                    totalRevenue: 0,
                    totalPrice: 0,
                    count: 0
                };
            }
            productMap[item.productId].totalQuantity += item.quantity;
            productMap[item.productId].totalRevenue += Number(item.total);
            productMap[item.productId].totalPrice += Number(item.unitPrice);
            productMap[item.productId].count++;
        }
        // Calcular promedio y convertir a array
        const topProducts = Object.values(productMap)
            .map(p => ({
            ...p,
            totalRevenue: Math.round(p.totalRevenue * 100) / 100,
            averagePrice: Math.round((p.totalPrice / p.count) * 100) / 100
        }))
            .sort((a, b) => b.totalQuantity - a.totalQuantity)
            .slice(0, Number(limit));
        res.json(topProducts);
    }
    catch (error) {
        console.error("Error en getTopProductsReport:", error);
        res.status(500).json({ message: "Error al generar reporte de productos", error: String(error) });
    }
};
exports.getTopProductsReport = getTopProductsReport;
// 3. Reporte de clientes frecuentes
const getTopCustomersReport = async (req, res) => {
    try {
        const { startDate, endDate, limit = 20 } = req.query;
        console.log("Generando reporte de clientes...");
        console.log("Filtros:", { startDate, endDate, limit });
        // Obtener todas las ventas con clientes
        let query = saleRepo.createQueryBuilder("sale")
            .leftJoinAndSelect("sale.customer", "customer")
            .where("sale.status = :status", { status: "completed" })
            .andWhere("sale.customerId IS NOT NULL");
        if (startDate && typeof startDate === 'string') {
            query = query.andWhere("sale.createdAt >= :startDate", { startDate });
        }
        if (endDate && typeof endDate === 'string') {
            query = query.andWhere("sale.createdAt <= :endDate", { endDate });
        }
        const sales = await query.getMany();
        console.log(`Ventas encontradas con clientes: ${sales.length}`);
        if (sales.length === 0) {
            console.log("No hay ventas con clientes asociados");
            return res.json([]);
        }
        // Agrupar por cliente
        const customerMap = {};
        for (const sale of sales) {
            const customer = sale.customer;
            if (!customer)
                continue;
            console.log(`Procesando venta de cliente: ${customer.name} ${customer.lastName || ''}`);
            if (!customerMap[customer.id]) {
                customerMap[customer.id] = {
                    customerId: customer.id,
                    customerName: customer.name,
                    customerLastName: customer.lastName || '',
                    customerEmail: customer.email || '',
                    customerPhone: customer.phone || '',
                    totalPurchases: 0,
                    totalSpent: 0,
                    averageTicket: 0
                };
            }
            customerMap[customer.id].totalPurchases++;
            customerMap[customer.id].totalSpent += Number(sale.total);
        }
        // Calcular promedio y convertir a array
        const topCustomers = Object.values(customerMap)
            .map(c => ({
            ...c,
            totalSpent: Math.round(c.totalSpent * 100) / 100,
            averageTicket: Math.round((c.totalSpent / c.totalPurchases) * 100) / 100
        }))
            .sort((a, b) => b.totalSpent - a.totalSpent)
            .slice(0, Number(limit));
        console.log(`Top clientes encontrados: ${topCustomers.length}`);
        console.log("Primer cliente:", topCustomers[0]);
        res.json(topCustomers);
    }
    catch (error) {
        console.error("Error en getTopCustomersReport:", error);
        res.status(500).json({ message: "Error al generar reporte de clientes", error: String(error) });
    }
};
exports.getTopCustomersReport = getTopCustomersReport;
// 4. Reporte de utilidades
const getProfitReport = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        // Obtener todos los sale items usando query builder
        let query = saleItemRepo.createQueryBuilder("item")
            .select([
            "item.id",
            "item.productId",
            "item.quantity",
            "item.unitPrice",
            "item.total",
            "sale.id",
            "sale.createdAt",
            "sale.status",
            "product.id",
            "product.cost"
        ])
            .leftJoin("item.sale", "sale")
            .leftJoin("item.product", "product")
            .where("sale.status = :status", { status: "completed" });
        if (startDate && typeof startDate === 'string') {
            query = query.andWhere("sale.createdAt >= :startDate", { startDate });
        }
        if (endDate && typeof endDate === 'string') {
            query = query.andWhere("sale.createdAt <= :endDate", { endDate });
        }
        const saleItems = await query.getMany();
        let totalRevenue = 0;
        let totalCost = 0;
        for (const item of saleItems) {
            totalRevenue += Number(item.total);
            if (item.product) {
                totalCost += (item.product.cost || 0) * item.quantity;
            }
        }
        const totalProfit = totalRevenue - totalCost;
        const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
        res.json({
            summary: {
                totalRevenue: Math.round(totalRevenue * 100) / 100,
                totalCost: Math.round(totalCost * 100) / 100,
                totalProfit: Math.round(totalProfit * 100) / 100,
                profitMargin: Math.round(profitMargin * 100) / 100
            }
        });
    }
    catch (error) {
        console.error("Error en getProfitReport:", error);
        res.status(500).json({ message: "Error al generar reporte de utilidades", error: String(error) });
    }
};
exports.getProfitReport = getProfitReport;
// 5. Reporte de inventario
const getInventoryReport = async (req, res) => {
    try {
        const products = await productRepo.find({
            where: { isActive: true },
            relations: ["category"]
        });
        const totalProducts = products.length;
        const totalValue = products.reduce((sum, p) => sum + (p.cost * p.stock), 0);
        const lowStockProducts = products.filter(p => p.stock <= 5);
        const outOfStockProducts = products.filter(p => p.stock === 0);
        // Productos por categoría
        const productsByCategory = {};
        for (const product of products) {
            const categoryName = product.category?.name || "Sin categoría";
            if (!productsByCategory[categoryName]) {
                productsByCategory[categoryName] = { category: categoryName, count: 0, value: 0 };
            }
            productsByCategory[categoryName].count++;
            productsByCategory[categoryName].value += product.cost * product.stock;
        }
        res.json({
            summary: {
                totalProducts,
                totalValue: Math.round(totalValue * 100) / 100,
                lowStockCount: lowStockProducts.length,
                outOfStockCount: outOfStockProducts.length
            },
            lowStockProducts: lowStockProducts.map(p => ({ id: p.id, name: p.name, stock: p.stock })),
            outOfStockProducts: outOfStockProducts.map(p => ({ id: p.id, name: p.name, stock: p.stock })),
            productsByCategory: Object.values(productsByCategory)
        });
    }
    catch (error) {
        console.error("Error en getInventoryReport:", error);
        res.status(500).json({ message: "Error al generar reporte de inventario", error: String(error) });
    }
};
exports.getInventoryReport = getInventoryReport;
// 6. Reporte de ventas por hora
const getSalesByHourReport = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        let salesQuery = saleRepo.createQueryBuilder("sale")
            .select([
            "sale.id",
            "sale.total",
            "sale.createdAt",
            "sale.status"
        ])
            .where("sale.status = :status", { status: "completed" });
        if (startDate && typeof startDate === 'string') {
            salesQuery = salesQuery.andWhere("sale.createdAt >= :startDate", { startDate });
        }
        if (endDate && typeof endDate === 'string') {
            salesQuery = salesQuery.andWhere("sale.createdAt <= :endDate", { endDate });
        }
        const sales = await salesQuery.getMany();
        // Agrupar por hora
        const hourMap = {};
        for (const sale of sales) {
            const hour = new Date(sale.createdAt).getHours();
            if (!hourMap[hour]) {
                hourMap[hour] = { hour, count: 0, revenue: 0 };
            }
            hourMap[hour].count++;
            hourMap[hour].revenue += Number(sale.total);
        }
        const salesByHour = Object.values(hourMap)
            .map(h => ({
            ...h,
            revenue: Math.round(h.revenue * 100) / 100
        }))
            .sort((a, b) => a.hour - b.hour);
        res.json(salesByHour);
    }
    catch (error) {
        console.error("Error en getSalesByHourReport:", error);
        res.status(500).json({ message: "Error al generar reporte por hora", error: String(error) });
    }
};
exports.getSalesByHourReport = getSalesByHourReport;
// 7. Reporte de ventas por día de la semana
const getSalesByWeekdayReport = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        let salesQuery = saleRepo.createQueryBuilder("sale")
            .select([
            "sale.id",
            "sale.total",
            "sale.createdAt",
            "sale.status"
        ])
            .where("sale.status = :status", { status: "completed" });
        if (startDate && typeof startDate === 'string') {
            salesQuery = salesQuery.andWhere("sale.createdAt >= :startDate", { startDate });
        }
        if (endDate && typeof endDate === 'string') {
            salesQuery = salesQuery.andWhere("sale.createdAt <= :endDate", { endDate });
        }
        const sales = await salesQuery.getMany();
        // Agrupar por día de la semana (0 = Domingo, 1 = Lunes, ...)
        const weekdayMap = {};
        const weekdayNames = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
        for (const sale of sales) {
            const weekday = new Date(sale.createdAt).getDay();
            if (!weekdayMap[weekday]) {
                weekdayMap[weekday] = { weekday, count: 0, revenue: 0 };
            }
            weekdayMap[weekday].count++;
            weekdayMap[weekday].revenue += Number(sale.total);
        }
        const salesByWeekday = Object.values(weekdayMap)
            .map(w => ({
            ...w,
            weekdayName: weekdayNames[w.weekday],
            revenue: Math.round(w.revenue * 100) / 100
        }))
            .sort((a, b) => a.weekday - b.weekday);
        res.json(salesByWeekday);
    }
    catch (error) {
        console.error("Error en getSalesByWeekdayReport:", error);
        res.status(500).json({ message: "Error al generar reporte por día", error: String(error) });
    }
};
exports.getSalesByWeekdayReport = getSalesByWeekdayReport;
// 8. Exportar reporte a PDF
const exportToPDF = async (req, res) => {
    try {
        const { type, startDate, endDate } = req.query;
        let data = null;
        if (type === 'sales') {
            // Obtener datos de ventas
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
                "user.id",
                "user.fullName",
                "customer.id",
                "customer.name"
            ])
                .leftJoin("sale.user", "user")
                .leftJoin("sale.customer", "customer")
                .where("sale.status = :status", { status: "completed" });
            if (startDate && typeof startDate === 'string') {
                query = query.andWhere("sale.createdAt >= :startDate", { startDate });
            }
            if (endDate && typeof endDate === 'string') {
                query = query.andWhere("sale.createdAt <= :endDate", { endDate });
            }
            const sales = await query.getMany();
            const totalSales = sales.length;
            const totalRevenue = sales.reduce((sum, sale) => sum + Number(sale.total), 0);
            const averageTicket = totalSales > 0 ? totalRevenue / totalSales : 0;
            const paymentsByMethod = {
                cash: sales.filter(s => s.paymentMethod === "cash").reduce((sum, s) => sum + Number(s.total), 0),
                card: sales.filter(s => s.paymentMethod === "card").reduce((sum, s) => sum + Number(s.total), 0),
                transfer: sales.filter(s => s.paymentMethod === "transfer").reduce((sum, s) => sum + Number(s.total), 0),
                credit: sales.filter(s => s.paymentMethod === "credit").reduce((sum, s) => sum + Number(s.total), 0)
            };
            const salesByDay = {};
            for (const sale of sales) {
                const date = sale.createdAt.toISOString().split('T')[0];
                if (!salesByDay[date]) {
                    salesByDay[date] = { date, sales: 0, revenue: 0 };
                }
                salesByDay[date].sales++;
                salesByDay[date].revenue += Number(sale.total);
            }
            data = {
                summary: {
                    totalSales,
                    totalRevenue: Math.round(totalRevenue * 100) / 100,
                    averageTicket: Math.round(averageTicket * 100) / 100,
                    paymentsByMethod
                },
                salesByDay: Object.values(salesByDay).sort((a, b) => a.date.localeCompare(b.date))
            };
            await pdfService_1.PDFService.generateSalesReport(data, res);
        }
        else if (type === 'products') {
            // Obtener top productos usando query builder
            let query = saleItemRepo.createQueryBuilder("item")
                .select([
                "item.id",
                "item.productId",
                "item.productName",
                "item.quantity",
                "item.unitPrice",
                "item.total",
                "sale.id",
                "sale.createdAt",
                "sale.status"
            ])
                .leftJoin("item.sale", "sale")
                .where("sale.status = :status", { status: "completed" });
            if (startDate && typeof startDate === 'string') {
                query = query.andWhere("sale.createdAt >= :startDate", { startDate });
            }
            if (endDate && typeof endDate === 'string') {
                query = query.andWhere("sale.createdAt <= :endDate", { endDate });
            }
            const saleItems = await query.getMany();
            const productMap = {};
            for (const item of saleItems) {
                if (!productMap[item.productId]) {
                    productMap[item.productId] = {
                        productId: item.productId,
                        productName: item.productName,
                        totalQuantity: 0,
                        totalRevenue: 0,
                        totalPrice: 0,
                        count: 0
                    };
                }
                productMap[item.productId].totalQuantity += item.quantity;
                productMap[item.productId].totalRevenue += Number(item.total);
                productMap[item.productId].totalPrice += Number(item.unitPrice);
                productMap[item.productId].count++;
            }
            data = Object.values(productMap)
                .map(p => ({
                ...p,
                totalRevenue: Math.round(p.totalRevenue * 100) / 100,
                averagePrice: Math.round((p.totalPrice / p.count) * 100) / 100
            }))
                .sort((a, b) => b.totalQuantity - a.totalQuantity)
                .slice(0, 20);
            await pdfService_1.PDFService.generateTopProductsReport(data, res);
        }
        else if (type === 'customers') {
            // Obtener top clientes
            let query = saleRepo.createQueryBuilder("sale")
                .select([
                "sale.id",
                "sale.total",
                "sale.customerId",
                "sale.createdAt",
                "sale.status",
                "customer.id",
                "customer.name",
                "customer.lastName",
                "customer.email",
                "customer.phone"
            ])
                .leftJoin("sale.customer", "customer")
                .where("sale.status = :status", { status: "completed" })
                .andWhere("sale.customerId IS NOT NULL");
            if (startDate && typeof startDate === 'string') {
                query = query.andWhere("sale.createdAt >= :startDate", { startDate });
            }
            if (endDate && typeof endDate === 'string') {
                query = query.andWhere("sale.createdAt <= :endDate", { endDate });
            }
            const sales = await query.getMany();
            const customerMap = {};
            for (const sale of sales) {
                const customer = sale.customer;
                if (!customer)
                    continue;
                if (!customerMap[customer.id]) {
                    customerMap[customer.id] = {
                        customerId: customer.id,
                        customerName: customer.name,
                        customerLastName: customer.lastName || '',
                        customerEmail: customer.email || '',
                        customerPhone: customer.phone || '',
                        totalPurchases: 0,
                        totalSpent: 0
                    };
                }
                customerMap[customer.id].totalPurchases++;
                customerMap[customer.id].totalSpent += Number(sale.total);
            }
            data = Object.values(customerMap)
                .map(c => ({
                ...c,
                totalSpent: Math.round(c.totalSpent * 100) / 100,
                averageTicket: Math.round((c.totalSpent / c.totalPurchases) * 100) / 100
            }))
                .sort((a, b) => b.totalSpent - a.totalSpent)
                .slice(0, 20);
            await pdfService_1.PDFService.generateTopCustomersReport(data, res);
        }
        else if (type === 'profit') {
            // Obtener utilidades usando query builder
            let query = saleItemRepo.createQueryBuilder("item")
                .select([
                "item.id",
                "item.productId",
                "item.quantity",
                "item.unitPrice",
                "item.total",
                "sale.id",
                "sale.createdAt",
                "sale.status",
                "product.id",
                "product.cost"
            ])
                .leftJoin("item.sale", "sale")
                .leftJoin("item.product", "product")
                .where("sale.status = :status", { status: "completed" });
            if (startDate && typeof startDate === 'string') {
                query = query.andWhere("sale.createdAt >= :startDate", { startDate });
            }
            if (endDate && typeof endDate === 'string') {
                query = query.andWhere("sale.createdAt <= :endDate", { endDate });
            }
            const saleItems = await query.getMany();
            let totalRevenue = 0;
            let totalCost = 0;
            for (const item of saleItems) {
                totalRevenue += Number(item.total);
                if (item.product) {
                    totalCost += (item.product.cost || 0) * item.quantity;
                }
            }
            const totalProfit = totalRevenue - totalCost;
            const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
            data = {
                summary: {
                    totalRevenue: Math.round(totalRevenue * 100) / 100,
                    totalCost: Math.round(totalCost * 100) / 100,
                    totalProfit: Math.round(totalProfit * 100) / 100,
                    profitMargin: Math.round(profitMargin * 100) / 100
                }
            };
            await pdfService_1.PDFService.generateProfitReport(data, res);
        }
        else if (type === 'inventory') {
            // Obtener inventario
            const products = await productRepo.find({
                where: { isActive: true },
                relations: ["category"]
            });
            const totalProducts = products.length;
            const totalValue = products.reduce((sum, p) => sum + (p.cost * p.stock), 0);
            const lowStockProducts = products.filter(p => p.stock <= 5);
            const outOfStockProducts = products.filter(p => p.stock === 0);
            data = {
                summary: {
                    totalProducts,
                    totalValue: Math.round(totalValue * 100) / 100,
                    lowStockCount: lowStockProducts.length,
                    outOfStockCount: outOfStockProducts.length
                },
                lowStockProducts: lowStockProducts.map(p => ({ id: p.id, name: p.name, stock: p.stock }))
            };
            await pdfService_1.PDFService.generateInventoryReport(data, res);
        }
        else {
            return res.status(400).json({ message: "Tipo de reporte no soportado" });
        }
    }
    catch (error) {
        console.error("Error al exportar a PDF:", error);
        res.status(500).json({ message: "Error al exportar reporte" });
    }
};
exports.exportToPDF = exportToPDF;
// Función auxiliar para obtener top productos
async function getTopProductsData(startDate, endDate) {
    const saleItems = await saleItemRepo.find({
        relations: ["sale"],
        where: {
            sale: {
                status: "completed"
            }
        }
    });
    let filteredItems = saleItems;
    if (startDate) {
        const start = new Date(startDate);
        filteredItems = filteredItems.filter(item => item.sale && new Date(item.sale.createdAt) >= start);
    }
    if (endDate) {
        const end = new Date(endDate);
        filteredItems = filteredItems.filter(item => item.sale && new Date(item.sale.createdAt) <= end);
    }
    const productMap = {};
    for (const item of filteredItems) {
        if (!productMap[item.productId]) {
            productMap[item.productId] = {
                productId: item.productId,
                productName: item.productName,
                totalQuantity: 0,
                totalRevenue: 0,
                totalPrice: 0,
                count: 0
            };
        }
        productMap[item.productId].totalQuantity += item.quantity;
        productMap[item.productId].totalRevenue += Number(item.total);
        productMap[item.productId].totalPrice += Number(item.unitPrice);
        productMap[item.productId].count++;
    }
    return Object.values(productMap)
        .map(p => ({
        ...p,
        totalRevenue: Math.round(p.totalRevenue * 100) / 100,
        averagePrice: Math.round((p.totalPrice / p.count) * 100) / 100
    }))
        .sort((a, b) => b.totalQuantity - a.totalQuantity)
        .slice(0, 20);
}
