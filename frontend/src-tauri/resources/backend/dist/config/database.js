"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
const typeorm_1 = require("typeorm");
const User_1 = require("../entities/User");
const Product_1 = require("../entities/Product");
const Sale_1 = require("../entities/Sale");
const SaleItem_1 = require("../entities/SaleItem");
const CashDrawer_1 = require("../entities/CashDrawer");
const Customer_1 = require("../entities/Customer");
const Notification_1 = require("../entities/Notification");
const Category_1 = require("../entities/Category");
const Invoice_1 = require("../entities/Invoice");
const Supplier_1 = require("../entities/Supplier");
const Purchase_1 = require("../entities/Purchase");
const PurchaseItem_1 = require("../entities/PurchaseItem");
const ExpenseCategory_1 = require("../entities/ExpenseCategory");
const Expense_1 = require("../entities/Expense");
const Payment_1 = require("../entities/Payment");
const TicketConfiguration_1 = require("../entities/TicketConfiguration");
const InventoryMovement_1 = require("../entities/InventoryMovement");
const Printer_1 = require("../entities/Printer");
const dotenv_1 = __importDefault(require("dotenv"));
const path = __importStar(require("path"));
dotenv_1.default.config();
// Detectar si usamos SQLite o PostgreSQL
const isPostgres = process.env.DB_HOST && process.env.DB_PORT && process.env.DB_USERNAME && process.env.DB_PASSWORD;
let dataSourceConfig;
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
}
else {
    // Configuración SQLite
    const dbPath = process.env.DB_DATABASE || path.join(process.cwd(), "data", "pos-saas.db");
    dataSourceConfig = {
        type: "sqlite",
        database: dbPath,
    };
}
exports.AppDataSource = new typeorm_1.DataSource({
    ...dataSourceConfig,
    synchronize: true,
    logging: false,
    entities: [User_1.User, Category_1.Category, Product_1.Product, Sale_1.Sale, SaleItem_1.SaleItem, CashDrawer_1.CashDrawer, Customer_1.Customer, Notification_1.Notification, Invoice_1.Invoice, Supplier_1.Supplier, Purchase_1.Purchase, PurchaseItem_1.PurchaseItem, ExpenseCategory_1.ExpenseCategory, Expense_1.Expense, Payment_1.Payment, TicketConfiguration_1.TicketConfiguration, InventoryMovement_1.InventoryMovement, Printer_1.Printer],
    migrations: [],
    subscribers: [],
});
