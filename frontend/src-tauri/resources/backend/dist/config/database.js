"use strict";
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
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
exports.AppDataSource = new typeorm_1.DataSource({
    type: "sqlite",
    database: process.env.DB_DATABASE || "./data/pos-saas.db",
    synchronize: true, // Para desktop: crear tablas automáticamente
    logging: false,
    entities: [User_1.User, Category_1.Category, Product_1.Product, Sale_1.Sale, SaleItem_1.SaleItem, CashDrawer_1.CashDrawer, Customer_1.Customer, Notification_1.Notification, Invoice_1.Invoice, Supplier_1.Supplier, Purchase_1.Purchase, PurchaseItem_1.PurchaseItem, ExpenseCategory_1.ExpenseCategory, Expense_1.Expense, Payment_1.Payment, TicketConfiguration_1.TicketConfiguration, InventoryMovement_1.InventoryMovement],
    subscribers: [],
});
