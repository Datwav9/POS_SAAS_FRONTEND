"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardStats = void 0;
const database_1 = require("../config/database");
const Sale_1 = require("../entities/Sale");
const Product_1 = require("../entities/Product");
const User_1 = require("../entities/User");
// Obtener los repositorios
const saleRepo = database_1.AppDataSource.getRepository(Sale_1.Sale);
const productRepo = database_1.AppDataSource.getRepository(Product_1.Product);
const userRepo = database_1.AppDataSource.getRepository(User_1.User);
// Función para formatear fechas manualmente
const formatDate = (date) => {
    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    return days[date.getDay()];
};
const getStartOfWeek = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
};
const getEndOfWeek = (date) => {
    const start = getStartOfWeek(date);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return end;
};
const eachDayOfInterval = (start, end) => {
    const days = [];
    const current = new Date(start);
    while (current <= end) {
        days.push(new Date(current));
        current.setDate(current.getDate() + 1);
    }
    return days;
};
const getDashboardStats = async (req, res) => {
    try {
        const { range = 'week' } = req.query;
        // Fechas para el rango
        const endDate = new Date();
        let startDate;
        if (range === 'week') {
            startDate = new Date();
            startDate.setDate(endDate.getDate() - 7);
        }
        else if (range === 'month') {
            startDate = new Date();
            startDate.setDate(endDate.getDate() - 30);
        }
        else {
            startDate = new Date();
            startDate.setDate(endDate.getDate() - 365);
        }
        startDate.setHours(0, 0, 0, 0);
        // Ventas totales - Usar query builder para evitar problemas con JSON parsing
        const allSales = await saleRepo.createQueryBuilder("sale")
            .select([
            "sale.id",
            "sale.ticketNumber",
            "sale.total",
            "sale.paymentMethod",
            "sale.status",
            "sale.createdAt",
            "sale.userId"
        ])
            .where("sale.status = :status", { status: "completed" })
            .getMany();
        const totalSales = allSales.length;
        let totalRevenue = 0;
        for (const sale of allSales) {
            totalRevenue += Number(sale.total);
        }
        totalRevenue = Math.round(totalRevenue * 100) / 100;
        // Productos totales
        const allProducts = await productRepo.find({ where: { isActive: true } });
        const totalProducts = allProducts.length;
        let lowStockProducts = 0;
        for (const product of allProducts) {
            if (product.stock <= 5) {
                lowStockProducts++;
            }
        }
        // Usuarios totales
        const totalUsers = await userRepo.count({ where: { isActive: true } });
        // Ventas de hoy
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        let todaySales = 0;
        let todayRevenue = 0;
        for (const sale of allSales) {
            const saleDate = new Date(sale.createdAt);
            if (saleDate >= today && saleDate < tomorrow) {
                todaySales++;
                todayRevenue += Number(sale.total);
            }
        }
        todayRevenue = Math.round(todayRevenue * 100) / 100;
        // Ventas semanales para gráfica
        const weekStart = getStartOfWeek(endDate);
        const weekEnd = getEndOfWeek(endDate);
        const daysOfWeek = eachDayOfInterval(weekStart, weekEnd);
        const weeklyRevenue = [];
        for (const day of daysOfWeek) {
            const dayStart = new Date(day);
            dayStart.setHours(0, 0, 0, 0);
            const dayEnd = new Date(day);
            dayEnd.setHours(23, 59, 59, 999);
            let revenue = 0;
            let salesCount = 0;
            for (const sale of allSales) {
                const saleDate = new Date(sale.createdAt);
                if (saleDate >= dayStart && saleDate <= dayEnd) {
                    revenue += Number(sale.total);
                    salesCount++;
                }
            }
            weeklyRevenue.push({
                day: formatDate(day),
                revenue: Math.round(revenue * 100) / 100,
                sales: salesCount
            });
        }
        // Productos más vendidos
        const salesWithItems = await saleRepo.createQueryBuilder("sale")
            .leftJoinAndSelect("sale.items", "items")
            .where("sale.status = :status", { status: "completed" })
            .select([
            "sale.id",
            "items.id",
            "items.productId",
            "items.productName",
            "items.quantity",
            "items.total"
        ])
            .getMany();
        const productSales = {};
        for (const sale of salesWithItems) {
            if (sale.items && sale.items.length > 0) {
                for (const item of sale.items) {
                    if (!productSales[item.productId]) {
                        productSales[item.productId] = {
                            name: item.productName,
                            quantity: 0,
                            revenue: 0
                        };
                    }
                    productSales[item.productId].quantity += item.quantity;
                    productSales[item.productId].revenue += Number(item.total);
                }
            }
        }
        const topProducts = Object.values(productSales)
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 5)
            .map(p => ({
            ...p,
            revenue: Math.round(p.revenue * 100) / 100
        }));
        // Ventas por método de pago
        let cashSales = 0;
        let cardSales = 0;
        let transferSales = 0;
        for (const sale of allSales) {
            const amount = Number(sale.total);
            if (sale.paymentMethod === "cash") {
                cashSales += amount;
            }
            else if (sale.paymentMethod === "card") {
                cardSales += amount;
            }
            else if (sale.paymentMethod === "transfer") {
                transferSales += amount;
            }
        }
        const salesByMethod = [
            { method: "Efectivo", value: Math.round(cashSales * 100) / 100, color: "#10b981" },
            { method: "Tarjeta", value: Math.round(cardSales * 100) / 100, color: "#6366f1" },
            { method: "Transferencia", value: Math.round(transferSales * 100) / 100, color: "#8b5cf6" }
        ];
        // Ventas recientes
        const recentSales = await saleRepo.createQueryBuilder("sale")
            .leftJoinAndSelect("sale.user", "user")
            .select([
            "sale.id",
            "sale.ticketNumber",
            "sale.total",
            "sale.createdAt",
            "user.id",
            "user.fullName"
        ])
            .where("sale.status = :status", { status: "completed" })
            .orderBy("sale.createdAt", "DESC")
            .take(10)
            .getMany();
        const formattedRecentSales = [];
        for (const sale of recentSales) {
            formattedRecentSales.push({
                ticketNumber: sale.ticketNumber,
                total: Math.round(Number(sale.total) * 100) / 100,
                createdAt: sale.createdAt,
                user: { fullName: sale.user?.fullName || "N/A" }
            });
        }
        res.json({
            totalSales,
            totalRevenue,
            totalProducts,
            totalUsers,
            lowStockProducts,
            todaySales,
            todayRevenue,
            weeklyRevenue,
            topProducts,
            salesByMethod,
            recentSales: formattedRecentSales
        });
    }
    catch (error) {
        console.error("Error en dashboard:", error);
        res.status(500).json({ message: "Error al obtener estadísticas" });
    }
};
exports.getDashboardStats = getDashboardStats;
