import { DataSource } from "typeorm";
import { User } from "../entities/User";
import { Product } from "../entities/Product";
import { Sale } from "../entities/Sale";
import { SaleItem } from "../entities/SaleItem";
import { CashDrawer } from "../entities/CashDrawer";
import { Customer } from "../entities/Customer";
import { Notification } from "../entities/Notification";
import { Category } from "../entities/Category";
import { Invoice } from "../entities/Invoice";
import { Supplier } from "../entities/Supplier";
import { Purchase } from "../entities/Purchase";
import { PurchaseItem } from "../entities/PurchaseItem";
import { ExpenseCategory } from "../entities/ExpenseCategory";
import { Expense } from "../entities/Expense";
import { Payment } from "../entities/Payment";
import { TicketConfiguration } from "../entities/TicketConfiguration";
import { InventoryMovement } from "../entities/InventoryMovement";
import { Printer } from "../entities/Printer";
import dotenv from "dotenv";
import * as path from "path";

dotenv.config();

// Detectar si usamos SQLite o PostgreSQL
const isPostgres = process.env.DB_HOST && process.env.DB_PORT && process.env.DB_USERNAME && process.env.DB_PASSWORD;

let dataSourceConfig: any;

if (isPostgres) {
  // Configuración PostgreSQL
  dataSourceConfig = {
    type: "postgres",
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || "5432"),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
  };
} else {
  // Configuración SQLite
  const dbPath = process.env.DB_DATABASE || path.join(process.cwd(), "data", "pos-saas.db");
  dataSourceConfig = {
    type: "sqlite",
    database: dbPath,
  };
}

export const AppDataSource = new DataSource({
  ...dataSourceConfig,
  synchronize: true,
  logging: false,
  entities: [User, Category, Product, Sale, SaleItem, CashDrawer, Customer, Notification, Invoice, Supplier, Purchase, PurchaseItem, ExpenseCategory, Expense, Payment, TicketConfiguration, InventoryMovement, Printer],
  migrations: [],
  subscribers: [],
});