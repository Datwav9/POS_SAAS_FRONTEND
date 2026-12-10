import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import path from "path";
import fs from "fs";
import { execSync } from "child_process";
import { AppDataSource } from "./config/database";
import { initSocket } from "./socket";
import { initializeCronJobs } from "./services/cronJobs";
import { initializeDefaultData } from "./seeds/initializeDefaultData";
import authRoutes from "./routes/authRoutes";
import productRoutes from "./routes/productRoutes";
import saleRoutes from "./routes/salesRoutes";
import cashDrawerRoutes from "./routes/cashDrawerRoutes";
import customerRoutes from "./routes/customerRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import notificationRoutes from "./routes/notificationsRoutes";
import categoryRoutes from "./routes/categoryRoutes";
import advancedReportsRoutes from "./routes/advancedReportsRoutes";
import supplierRoutes from "./routes/supplierRoutes";
import purchaseRoutes from "./routes/purchaseRoutes";
import expenseRoutes from "./routes/expenseRoutes";
import paymentRoutes from "./routes/paymentRoutes";
import ticketConfigRoutes from "./routes/ticketConfigRoutes";
import inventoryRoutes from "./routes/inventoryRoutes";
import backupRoutes from "./routes/backupRoutes";
import userRoutes from "./routes/userRoutes";
import printerRoutes from "./routes/printerRoutes";
import printRoutes from "./routes/printRoutes";

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// Función para arreglar permisos de BD SQLite
function fixDatabasePermissions() {
  try {
    const dbPath = process.env.DB_DATABASE || "./data/pos-saas.db";
    const dataDir = path.dirname(dbPath);
    
    console.log("🔐 Verificando permisos de base de datos...");
    console.log("🔧 Ruta BD:", dbPath);
    console.log("🔧 Carpeta datos:", dataDir);
    
    // Crear directorio si no existe
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
      console.log("📁 Directorio de datos creado:", dataDir);
    }
    
    // En Windows: usar icacls para dar permisos FULL a usuario actual
    if (process.platform === "win32") {
      try {
        const username = process.env.USERNAME || "Users";
        
        // Paso 1: Remover atributo readonly del archivo
        try {
          execSync(`attrib -R "${dbPath}" 2>nul`, { stdio: "ignore" });
          console.log("✓ Atributo readonly removido del archivo");
        } catch (e) {
          // Es ok si el archivo no existe aún
        }
        
        // Paso 2: Dar permisos FULL a la carpeta (OI=Object Inherit, CI=Container Inherit, F=Full)
        execSync(`icacls "${dataDir}" /grant:r "*S-1-1-0":(OI)(CI)F /T /C /Q 2>nul`, { stdio: "ignore" });
        console.log("✓ Permisos FULL otorgados a carpeta (Everyone)");
        
        // Paso 3: Dar permisos FULL al archivo específico
        try {
          execSync(`icacls "${dbPath}" /grant:r "*S-1-1-0":F /C /Q 2>nul`, { stdio: "ignore" });
          console.log("✓ Permisos FULL otorgados al archivo (Everyone)");
        } catch (e) {
          // Es ok si el archivo no existe aún
        }
        
        // Paso 4: Remover herencia bloqueada
        try {
          execSync(`icacls "${dataDir}" /inheritance:e /T /C /Q 2>nul`, { stdio: "ignore" });
          console.log("✓ Herencia de permisos habilitada en carpeta");
        } catch (e) {
          // No es crítico
        }
        
        // Paso 5: Verificar que realmente tiene permisos de escritura
        const testFile = path.join(dataDir, ".write-test-" + Date.now());
        try {
          fs.writeFileSync(testFile, "test");
          fs.unlinkSync(testFile);
          console.log("✅ Permisos de escritura verificados correctamente");
        } catch (testError: any) {
          console.error("❌ ADVERTENCIA: No se pueden escribir archivos en la carpeta:", testError.message);
          console.error("   Código de error:", testError.code);
          console.error("   Por favor, ejecuta el launcher como ADMINISTRADOR");
          
          // Intentar solución de último recurso: dar permisos a través de takeown
          try {
            execSync(`takeown /f "${dataDir}" /r /d y 2>nul`, { stdio: "ignore" });
            execSync(`icacls "${dataDir}" /grant:r "*S-1-1-0":(OI)(CI)F /T /C /Q 2>nul`, { stdio: "ignore" });
            console.log("🔧 Intento de reparación avanzada completado");
          } catch (e) {
            console.error("❌ No se pudo aplicar permisos avanzados");
          }
        }
      } catch (cmdError: any) {
        console.warn("⚠️  Error al aplicar permisos:", cmdError.message);
      }
    }
    // En Linux/Mac: usar chmod
    else {
      try {
        if (fs.existsSync(dbPath)) {
          fs.chmodSync(dbPath, 0o666);
        }
        fs.chmodSync(dataDir, 0o777);
        console.log("✅ Permisos de lectura/escritura otorgados (Linux/Mac)");
      } catch (chmodError: any) {
        console.warn("⚠️  No se pudieron cambiar permisos:", chmodError.message);
      }
    }
  } catch (error: any) {
    console.error("⚠️  Error al intentar reparar permisos:", error.message);
  }
}

// Middlewares
app.use(cors());
app.use(express.json({ limit: "50mb" }));

// Middleware para desabilitar caché
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

// Rutas
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/sales", saleRoutes);
app.use("/api/cash-drawer", cashDrawerRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/reports", advancedReportsRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/ticket-config", ticketConfigRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/backups", backupRoutes);
app.use("/api/users", userRoutes);
app.use("/api/printers", printerRoutes);
app.use("/api/print", printRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "OK", message: "Servidor funcionando correctamente" });
});

// Reparar permisos ANTES de inicializar BD
console.log("🔐 Verificando permisos de base de datos...");
fixDatabasePermissions();

// Inicializar base de datos y servidor
AppDataSource.initialize()
  .then(async () => {
    const dbType = process.env.DB_HOST ? "PostgreSQL" : "SQLite";
    console.log(`📦 Conexión a ${dbType} establecida`);
    
    // Inicializar datos por defecto
    const initialized = await initializeDefaultData();
    
    // Inicializar Socket.IO
    initSocket(server);
    console.log("🔌 WebSocket server inicializado");
    
    // Inicializar Cron Jobs
    initializeCronJobs();
    console.log("⏲️  Jobs cron inicializados");
    
    server.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("❌ Error al conectar con la base de datos:", error);
  });