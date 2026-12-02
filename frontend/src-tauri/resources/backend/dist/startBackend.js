"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startBackendServer = startBackendServer;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const http_1 = __importDefault(require("http"));
const database_1 = require("./config/database");
const socket_1 = require("./socket");
const cronJobs_1 = require("./services/cronJobs");
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const productRoutes_1 = __importDefault(require("./routes/productRoutes"));
const salesRoutes_1 = __importDefault(require("./routes/salesRoutes"));
const cashDrawerRoutes_1 = __importDefault(require("./routes/cashDrawerRoutes"));
const customerRoutes_1 = __importDefault(require("./routes/customerRoutes"));
const dashboardRoutes_1 = __importDefault(require("./routes/dashboardRoutes"));
const notificationsRoutes_1 = __importDefault(require("./routes/notificationsRoutes"));
const categoryRoutes_1 = __importDefault(require("./routes/categoryRoutes"));
const advancedReportsRoutes_1 = __importDefault(require("./routes/advancedReportsRoutes"));
const supplierRoutes_1 = __importDefault(require("./routes/supplierRoutes"));
const purchaseRoutes_1 = __importDefault(require("./routes/purchaseRoutes"));
const expenseRoutes_1 = __importDefault(require("./routes/expenseRoutes"));
const paymentRoutes_1 = __importDefault(require("./routes/paymentRoutes"));
const ticketConfigRoutes_1 = __importDefault(require("./routes/ticketConfigRoutes"));
const inventoryRoutes_1 = __importDefault(require("./routes/inventoryRoutes"));
dotenv_1.default.config();
async function startBackendServer() {
    const app = (0, express_1.default)();
    const server = http_1.default.createServer(app);
    const PORT = process.env.PORT || 3000;
    // Middlewares
    app.use((0, cors_1.default)());
    app.use(express_1.default.json({ limit: "50mb" }));
    // Rutas
    app.use("/api/auth", authRoutes_1.default);
    app.use("/api/products", productRoutes_1.default);
    app.use("/api/sales", salesRoutes_1.default);
    app.use("/api/cash-drawer", cashDrawerRoutes_1.default);
    app.use("/api/customers", customerRoutes_1.default);
    app.use("/api/dashboard", dashboardRoutes_1.default);
    app.use("/api/notifications", notificationsRoutes_1.default);
    app.use("/api/categories", categoryRoutes_1.default);
    app.use("/api/reports", advancedReportsRoutes_1.default);
    app.use("/api/suppliers", supplierRoutes_1.default);
    app.use("/api/purchases", purchaseRoutes_1.default);
    app.use("/api/expenses", expenseRoutes_1.default);
    app.use("/api/payments", paymentRoutes_1.default);
    app.use("/api/ticket-config", ticketConfigRoutes_1.default);
    app.use("/api/inventory", inventoryRoutes_1.default);
    app.get("/api/health", (req, res) => {
        res.json({ status: "OK", message: "Servidor funcionando correctamente" });
    });
    return new Promise((resolve, reject) => {
        database_1.AppDataSource.initialize()
            .then(() => {
            console.log("[Backend] 📦 Conexión a SQLite establecida");
            (0, socket_1.initSocket)(server);
            console.log("[Backend] 🔌 WebSocket server inicializado");
            (0, cronJobs_1.initializeCronJobs)();
            console.log("[Backend] ⏲️  Jobs cron inicializados");
            server.listen(PORT, () => {
                console.log(`[Backend] 🚀 Servidor corriendo en http://localhost:${PORT}`);
                resolve();
            });
        })
            .catch((error) => {
            console.error("[Backend] ❌ Error al conectar con la base de datos:", error);
            reject(error);
        });
    });
}
