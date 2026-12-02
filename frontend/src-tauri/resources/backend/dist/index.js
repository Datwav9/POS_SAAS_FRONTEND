"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const http_1 = __importDefault(require("http"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const child_process_1 = require("child_process");
const database_1 = require("./config/database");
const socket_1 = require("./socket");
const cronJobs_1 = require("./services/cronJobs");
const initializeDefaultData_1 = require("./seeds/initializeDefaultData");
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
const backupRoutes_1 = __importDefault(require("./routes/backupRoutes"));
const userRoutes_1 = __importDefault(require("./routes/userRoutes"));
const printerRoutes_1 = __importDefault(require("./routes/printerRoutes"));
const printRoutes_1 = __importDefault(require("./routes/printRoutes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const server = http_1.default.createServer(app);
const PORT = process.env.PORT || 3000;
// Función para arreglar permisos de BD SQLite
function fixDatabasePermissions() {
    try {
        const dbPath = process.env.DB_DATABASE || "./data/pos-saas.db";
        const dataDir = path_1.default.dirname(dbPath);
        console.log("🔐 Verificando permisos de base de datos...");
        console.log("🔧 Ruta BD:", dbPath);
        console.log("🔧 Carpeta datos:", dataDir);
        // Crear directorio si no existe
        if (!fs_1.default.existsSync(dataDir)) {
            fs_1.default.mkdirSync(dataDir, { recursive: true });
            console.log("📁 Directorio de datos creado:", dataDir);
        }
        // En Windows: usar icacls para dar permisos FULL a usuario actual
        if (process.platform === "win32") {
            try {
                const username = process.env.USERNAME || "Users";
                // Paso 1: Remover atributo readonly del archivo
                try {
                    (0, child_process_1.execSync)(`attrib -R "${dbPath}" 2>nul`, { stdio: "ignore" });
                    console.log("✓ Atributo readonly removido del archivo");
                }
                catch (e) {
                    // Es ok si el archivo no existe aún
                }
                // Paso 2: Dar permisos FULL a la carpeta (OI=Object Inherit, CI=Container Inherit, F=Full)
                (0, child_process_1.execSync)(`icacls "${dataDir}" /grant:r "*S-1-1-0":(OI)(CI)F /T /C /Q 2>nul`, { stdio: "ignore" });
                console.log("✓ Permisos FULL otorgados a carpeta (Everyone)");
                // Paso 3: Dar permisos FULL al archivo específico
                try {
                    (0, child_process_1.execSync)(`icacls "${dbPath}" /grant:r "*S-1-1-0":F /C /Q 2>nul`, { stdio: "ignore" });
                    console.log("✓ Permisos FULL otorgados al archivo (Everyone)");
                }
                catch (e) {
                    // Es ok si el archivo no existe aún
                }
                // Paso 4: Remover herencia bloqueada
                try {
                    (0, child_process_1.execSync)(`icacls "${dataDir}" /inheritance:e /T /C /Q 2>nul`, { stdio: "ignore" });
                    console.log("✓ Herencia de permisos habilitada en carpeta");
                }
                catch (e) {
                    // No es crítico
                }
                // Paso 5: Verificar que realmente tiene permisos de escritura
                const testFile = path_1.default.join(dataDir, ".write-test-" + Date.now());
                try {
                    fs_1.default.writeFileSync(testFile, "test");
                    fs_1.default.unlinkSync(testFile);
                    console.log("✅ Permisos de escritura verificados correctamente");
                }
                catch (testError) {
                    console.error("❌ ADVERTENCIA: No se pueden escribir archivos en la carpeta:", testError.message);
                    console.error("   Código de error:", testError.code);
                    console.error("   Por favor, ejecuta el launcher como ADMINISTRADOR");
                    // Intentar solución de último recurso: dar permisos a través de takeown
                    try {
                        (0, child_process_1.execSync)(`takeown /f "${dataDir}" /r /d y 2>nul`, { stdio: "ignore" });
                        (0, child_process_1.execSync)(`icacls "${dataDir}" /grant:r "*S-1-1-0":(OI)(CI)F /T /C /Q 2>nul`, { stdio: "ignore" });
                        console.log("🔧 Intento de reparación avanzada completado");
                    }
                    catch (e) {
                        console.error("❌ No se pudo aplicar permisos avanzados");
                    }
                }
            }
            catch (cmdError) {
                console.warn("⚠️  Error al aplicar permisos:", cmdError.message);
            }
        }
        // En Linux/Mac: usar chmod
        else {
            try {
                if (fs_1.default.existsSync(dbPath)) {
                    fs_1.default.chmodSync(dbPath, 0o666);
                }
                fs_1.default.chmodSync(dataDir, 0o777);
                console.log("✅ Permisos de lectura/escritura otorgados (Linux/Mac)");
            }
            catch (chmodError) {
                console.warn("⚠️  No se pudieron cambiar permisos:", chmodError.message);
            }
        }
    }
    catch (error) {
        console.error("⚠️  Error al intentar reparar permisos:", error.message);
    }
}
// Middlewares
app.use((0, cors_1.default)());
app.use(express_1.default.json({ limit: "50mb" }));
// Middleware para desabilitar caché
app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    next();
});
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
app.use("/api/backups", backupRoutes_1.default);
app.use("/api/users", userRoutes_1.default);
app.use("/api/printers", printerRoutes_1.default);
app.use("/api/print", printRoutes_1.default);
app.get("/api/health", (req, res) => {
    res.json({ status: "OK", message: "Servidor funcionando correctamente" });
});
// Reparar permisos ANTES de inicializar BD
console.log("🔐 Verificando permisos de base de datos...");
fixDatabasePermissions();
// Inicializar base de datos y servidor
database_1.AppDataSource.initialize()
    .then(async () => {
    const dbType = process.env.DB_HOST ? "PostgreSQL" : "SQLite";
    console.log(`📦 Conexión a ${dbType} establecida`);
    // Inicializar datos por defecto
    const initialized = await (0, initializeDefaultData_1.initializeDefaultData)();
    // Inicializar Socket.IO
    (0, socket_1.initSocket)(server);
    console.log("🔌 WebSocket server inicializado");
    // Inicializar Cron Jobs
    (0, cronJobs_1.initializeCronJobs)();
    console.log("⏲️  Jobs cron inicializados");
    server.listen(PORT, () => {
        console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    });
})
    .catch((error) => {
    console.error("❌ Error al conectar con la base de datos:", error);
});
