import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { AppDataSource } from "./config/database";
import { initSocket } from "./socket";
import { initializeCronJobs } from "./services/cronJobs";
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

dotenv.config();

export async function startBackendServer() {
  const app = express();
  const server = http.createServer(app);
  const PORT = process.env.PORT || 3000;

  // Middlewares
  app.use(cors());
  app.use(express.json({ limit: "50mb" }));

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

  app.get("/api/health", (req, res) => {
    res.json({ status: "OK", message: "Servidor funcionando correctamente" });
  });

  return new Promise<void>((resolve, reject) => {
    AppDataSource.initialize()
      .then(() => {
        console.log("[Backend] 📦 Conexión a SQLite establecida");

        initSocket(server);
        console.log("[Backend] 🔌 WebSocket server inicializado");

        initializeCronJobs();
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
