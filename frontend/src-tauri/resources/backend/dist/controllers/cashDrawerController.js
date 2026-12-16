"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDrawerReport = exports.getDrawerHistory = exports.closeDrawer = exports.getActiveDrawer = exports.openDrawer = void 0;
const database_1 = require("../config/database");
const CashDrawer_1 = require("../entities/CashDrawer");
const Sale_1 = require("../entities/Sale");
const User_1 = require("../entities/User");
const Payment_1 = require("../entities/Payment");
const drawerRepo = database_1.AppDataSource.getRepository(CashDrawer_1.CashDrawer);
const saleRepo = database_1.AppDataSource.getRepository(Sale_1.Sale);
const userRepo = database_1.AppDataSource.getRepository(User_1.User);
const paymentRepo = database_1.AppDataSource.getRepository(Payment_1.Payment);
// Abrir caja
const openDrawer = async (req, res) => {
    try {
        const { initialAmount, notes } = req.body;
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: "Usuario no autenticado" });
        }
        // Verificar si ya hay una caja abierta para este usuario
        const existingOpenDrawer = await drawerRepo.findOne({
            where: { userId, status: "open" }
        });
        if (existingOpenDrawer) {
            return res.status(400).json({ message: "Ya tienes una caja abierta" });
        }
        const drawer = drawerRepo.create({
            userId,
            initialAmount: initialAmount || 0,
            expectedAmount: 0,
            actualAmount: 0,
            difference: 0,
            status: "open",
            openedAt: new Date(),
            notes: JSON.stringify({ openingNotes: notes, openedBy: userId })
        });
        await drawerRepo.save(drawer);
        res.status(201).json({
            message: "Caja abierta exitosamente",
            drawer
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al abrir caja" });
    }
};
exports.openDrawer = openDrawer;
// Obtener caja activa del usuario
const getActiveDrawer = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: "Usuario no autenticado" });
        }
        const activeDrawer = await drawerRepo.findOne({
            where: { userId, status: "open" },
            relations: ["user"]
        });
        if (!activeDrawer) {
            return res.status(404).json({ message: "No hay caja abierta" });
        }
        // Calcular ventas del turno actual
        const sales = await saleRepo
            .createQueryBuilder("sale")
            .where("sale.userId = :userId", { userId })
            .andWhere("sale.createdAt >= :openedAt", { openedAt: activeDrawer.openedAt })
            .andWhere("sale.status = :status", { status: "completed" })
            .getMany();
        // DEBUG: Log de ventas encontradas
        console.log(`🔍 DEBUG - Ventas encontradas para usuario ${userId} desde ${activeDrawer.openedAt}:`, sales.length);
        sales.forEach((s, i) => {
            console.log(`  [${i}] ID: ${s.id}, Total: ${s.total}, Método: ${s.paymentMethod}, Fecha: ${s.createdAt}`);
        });
        // Calcular pagos de crédito del turno actual
        const payments = await paymentRepo
            .createQueryBuilder("payment")
            .where("payment.createdAt >= :openedAt", { openedAt: activeDrawer.openedAt })
            .andWhere("payment.status = :status", { status: "completed" })
            .getMany();
        const totalSales = sales.length;
        // Calcular totales con precisión
        let totalRevenue = 0;
        let cashSales = 0;
        let cardSales = 0;
        let transferSales = 0;
        for (const sale of sales) {
            const saleTotal = typeof sale.total === 'number' ? sale.total : parseFloat(sale.total);
            totalRevenue += saleTotal;
            if (sale.paymentMethod === "cash") {
                cashSales += saleTotal;
            }
            else if (sale.paymentMethod === "card") {
                cardSales += saleTotal;
            }
            else if (sale.paymentMethod === "transfer") {
                transferSales += saleTotal;
            }
        }
        // Calcular pagos de crédito
        let creditPayments = 0;
        for (const payment of payments) {
            const paymentAmount = typeof payment.amount === 'number' ? payment.amount : parseFloat(payment.amount);
            creditPayments += paymentAmount;
        }
        // Redondear a 2 decimales
        totalRevenue = Math.round(totalRevenue * 100) / 100;
        cashSales = Math.round(cashSales * 100) / 100;
        cardSales = Math.round(cardSales * 100) / 100;
        transferSales = Math.round(transferSales * 100) / 100;
        creditPayments = Math.round(creditPayments * 100) / 100;
        const totalTax = Math.round(sales.reduce((sum, sale) => sum + (typeof sale.tax === 'number' ? sale.tax : parseFloat(sale.tax)), 0) * 100) / 100;
        const paymentsByMethod = {
            cash: cashSales,
            card: cardSales,
            transfer: transferSales
        };
        // Calcular monto esperado: inicial + ventas en efectivo + pagos de crédito en efectivo
        const initialAmountNum = typeof activeDrawer.initialAmount === 'number'
            ? activeDrawer.initialAmount
            : parseFloat(activeDrawer.initialAmount);
        // Contar pagos de crédito en efectivo
        let creditPaymentsCash = 0;
        for (const payment of payments) {
            if (payment.paymentMethod === "cash") {
                const paymentAmount = typeof payment.amount === 'number' ? payment.amount : parseFloat(payment.amount);
                creditPaymentsCash += paymentAmount;
            }
        }
        creditPaymentsCash = Math.round(creditPaymentsCash * 100) / 100;
        const expectedCashAmount = Math.round((initialAmountNum + cashSales + creditPaymentsCash) * 100) / 100;
        // Actualizar el registro con el monto esperado
        activeDrawer.expectedAmount = expectedCashAmount;
        await drawerRepo.save(activeDrawer);
        res.json({
            drawer: {
                id: activeDrawer.id,
                initialAmount: initialAmountNum,
                expectedAmount: expectedCashAmount,
                openedAt: activeDrawer.openedAt,
                status: activeDrawer.status
            },
            stats: {
                totalSales,
                totalRevenue,
                totalTax,
                initialAmount: initialAmountNum,
                expectedCashAmount,
                cashSales,
                cardSales,
                transferSales,
                creditPayments,
                creditPaymentsCash,
                paymentsByMethod
            }
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener caja activa" });
    }
};
exports.getActiveDrawer = getActiveDrawer;
// Cerrar caja
const closeDrawer = async (req, res) => {
    try {
        const { actualAmount, notes } = req.body;
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: "Usuario no autenticado" });
        }
        const activeDrawer = await drawerRepo.findOne({
            where: { userId, status: "open" }
        });
        if (!activeDrawer) {
            return res.status(404).json({ message: "No hay caja abierta para cerrar" });
        }
        // Calcular ventas del turno
        const sales = await saleRepo
            .createQueryBuilder("sale")
            .where("sale.userId = :userId", { userId })
            .andWhere("sale.createdAt >= :openedAt", { openedAt: activeDrawer.openedAt })
            .andWhere("sale.status = :status", { status: "completed" })
            .getMany();
        // DEBUG: Log de ventas encontradas
        console.log(`🔍 DEBUG CLOSE - Ventas encontradas para usuario ${userId} desde ${activeDrawer.openedAt}:`, sales.length);
        console.log(`   Initial Amount: ${activeDrawer.initialAmount}`);
        sales.forEach((s, i) => {
            console.log(`  [${i}] ID: ${s.id}, Total: ${s.total}, Método: ${s.paymentMethod}, Fecha: ${s.createdAt}`);
        });
        // Calcular pagos de crédito del turno
        const payments = await paymentRepo
            .createQueryBuilder("payment")
            .where("payment.createdAt >= :openedAt", { openedAt: activeDrawer.openedAt })
            .andWhere("payment.status = :status", { status: "completed" })
            .getMany();
        // Calcular ventas en efectivo
        let cashSales = 0;
        for (const sale of sales) {
            if (sale.paymentMethod === "cash") {
                const saleTotal = typeof sale.total === 'number' ? sale.total : parseFloat(sale.total);
                cashSales += saleTotal;
            }
        }
        // Calcular pagos de crédito en efectivo
        let creditPaymentsCash = 0;
        for (const payment of payments) {
            if (payment.paymentMethod === "cash") {
                const paymentAmount = typeof payment.amount === 'number' ? payment.amount : parseFloat(payment.amount);
                creditPaymentsCash += paymentAmount;
            }
        }
        // Calcular montos con 2 decimales
        const initialAmountNum = typeof activeDrawer.initialAmount === 'number'
            ? activeDrawer.initialAmount
            : parseFloat(activeDrawer.initialAmount);
        const expectedAmountNum = Math.round((initialAmountNum + cashSales + creditPaymentsCash) * 100) / 100;
        const actualAmountNum = Math.round(actualAmount * 100) / 100;
        const differenceNum = Math.round((actualAmountNum - expectedAmountNum) * 100) / 100;
        // Actualizar la caja
        activeDrawer.expectedAmount = expectedAmountNum;
        activeDrawer.actualAmount = actualAmountNum;
        activeDrawer.difference = differenceNum;
        activeDrawer.status = "closed";
        activeDrawer.closedAt = new Date();
        activeDrawer.notes = {
            ...activeDrawer.notes,
            closingNotes: notes,
            closedBy: userId,
            actualAmount: actualAmountNum,
            difference: differenceNum
        };
        await drawerRepo.save(activeDrawer);
        // Calcular total revenue
        let totalRevenue = 0;
        for (const sale of sales) {
            const saleTotal = typeof sale.total === 'number' ? sale.total : parseFloat(sale.total);
            totalRevenue += saleTotal;
        }
        totalRevenue = Math.round(totalRevenue * 100) / 100;
        // Calcular total de pagos de crédito
        let creditPayments = 0;
        for (const payment of payments) {
            const paymentAmount = typeof payment.amount === 'number' ? payment.amount : parseFloat(payment.amount);
            creditPayments += paymentAmount;
        }
        creditPayments = Math.round(creditPayments * 100) / 100;
        creditPaymentsCash = Math.round(creditPaymentsCash * 100) / 100;
        // Generar reporte de cierre
        const report = {
            drawer: activeDrawer,
            summary: {
                openedAt: activeDrawer.openedAt,
                closedAt: activeDrawer.closedAt,
                initialAmount: initialAmountNum,
                totalSales: sales.length,
                totalRevenue,
                cashSales: Math.round(cashSales * 100) / 100,
                creditPayments,
                creditPaymentsCash,
                expectedAmount: expectedAmountNum,
                actualAmount: actualAmountNum,
                difference: differenceNum,
                differenceStatus: differenceNum === 0 ? "exacto" : differenceNum > 0 ? "sobrante" : "faltante"
            }
        };
        // Obtener información de reorden (productos vendidos hoy para reabastecimiento)
        const SaleItem = database_1.AppDataSource.getRepository("SaleItem");
        const salesItems = await SaleItem
            .createQueryBuilder("saleItem")
            .innerJoinAndSelect("saleItem.sale", "sale")
            .innerJoinAndSelect("saleItem.product", "product")
            .leftJoinAndSelect("product.suppliers", "suppliers")
            .leftJoinAndSelect("product.category", "category")
            .where("sale.createdAt >= :openedAt", { openedAt: activeDrawer.openedAt })
            .andWhere("sale.status = :status", { status: "completed" })
            .andWhere("product.isActive = true")
            .getMany();
        // Agrupar por proveedor para reorden
        const reorderBySupplier = {};
        for (const item of salesItems) {
            const product = item.product;
            if (product.suppliers && product.suppliers.length > 0) {
                for (const supplier of product.suppliers) {
                    if (!supplier.isActive)
                        continue;
                    if (!reorderBySupplier[supplier.id]) {
                        reorderBySupplier[supplier.id] = {
                            supplier: {
                                id: supplier.id,
                                name: supplier.name,
                                phone: supplier.phone,
                                email: supplier.email
                            },
                            products: []
                        };
                    }
                    const existingProduct = reorderBySupplier[supplier.id].products.find((p) => p.id === product.id);
                    if (!existingProduct) {
                        reorderBySupplier[supplier.id].products.push({
                            id: product.id,
                            name: product.name,
                            barcode: product.barcode,
                            cost: product.cost,
                            currentStock: product.stock,
                            category: product.category?.name || 'Sin categoría'
                        });
                    }
                }
            }
        }
        const reorderSuggestions = Object.values(reorderBySupplier);
        res.json({
            message: "Caja cerrada exitosamente",
            report,
            reorderAvailable: reorderSuggestions.length > 0,
            reorderSuggestions
        });
    }
    catch (error) {
        console.error("Error al cerrar caja:", error);
        res.status(500).json({ message: "Error al cerrar caja" });
    }
};
exports.closeDrawer = closeDrawer;
// Historial de cierres de caja
const getDrawerHistory = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { startDate, endDate } = req.query;
        if (!userId) {
            return res.status(401).json({ message: "Usuario no autenticado" });
        }
        let query = drawerRepo
            .createQueryBuilder("drawer")
            .where("drawer.userId = :userId", { userId })
            .orderBy("drawer.closedAt", "DESC");
        if (startDate && typeof startDate === 'string') {
            query = query.andWhere("drawer.closedAt >= :startDate", { startDate });
        }
        if (endDate && typeof endDate === 'string') {
            query = query.andWhere("drawer.closedAt <= :endDate", { endDate });
        }
        const history = await query.getMany();
        res.json(history);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener historial" });
    }
};
exports.getDrawerHistory = getDrawerHistory;
// Reporte de caja por fecha
const getDrawerReport = async (req, res) => {
    try {
        const { date } = req.params;
        // Validar que date es string y no está vacío
        if (!date || typeof date !== 'string') {
            return res.status(400).json({ message: "Fecha inválida" });
        }
        const targetDate = new Date(date);
        // Validar que la fecha es válida
        if (isNaN(targetDate.getTime())) {
            return res.status(400).json({ message: "Formato de fecha inválido" });
        }
        targetDate.setHours(0, 0, 0, 0);
        const nextDay = new Date(targetDate);
        nextDay.setDate(nextDay.getDate() + 1);
        const drawers = await drawerRepo
            .createQueryBuilder("drawer")
            .where("drawer.openedAt >= :targetDate", { targetDate })
            .andWhere("drawer.openedAt < :nextDay", { nextDay })
            .andWhere("drawer.status = :status", { status: "closed" })
            .leftJoinAndSelect("drawer.user", "user")
            .getMany();
        const totalDrawers = drawers.length;
        const totalRevenue = drawers.reduce((sum, d) => sum + Number(d.expectedAmount - d.initialAmount), 0);
        const totalDifference = drawers.reduce((sum, d) => sum + Number(d.difference), 0);
        res.json({
            date: targetDate,
            totalDrawers,
            totalRevenue,
            totalDifference,
            drawers
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener reporte" });
    }
};
exports.getDrawerReport = getDrawerReport;
