"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TicketConfiguration = void 0;
const typeorm_1 = require("typeorm");
let TicketConfiguration = class TicketConfiguration {
    id;
    logo; // Base64 encoded image
    companyName;
    companyPhone;
    companyEmail;
    companyAddress;
    companyRfc;
    showTicketNumber;
    showDate;
    showCustomer;
    showCustomerPhone;
    showCustomerEmail;
    showProductCode;
    showProductDescription;
    showQuantity;
    showUnitPrice;
    showSubtotal;
    showTaxBreakdown;
    showTotal;
    showPaymentMethod;
    footerNote;
    fieldOrder; // Array of field names in order: ["productName", "quantity", "price", "subtotal", ...]
    primaryColor;
    backgroundColor;
    createdAt;
    updatedAt;
};
exports.TicketConfiguration = TicketConfiguration;
__decorate([
    (0, typeorm_1.PrimaryColumn)("uuid"),
    __metadata("design:type", String)
], TicketConfiguration.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)("text", { nullable: true }),
    __metadata("design:type", String)
], TicketConfiguration.prototype, "logo", void 0);
__decorate([
    (0, typeorm_1.Column)("varchar", { length: 255, nullable: true }),
    __metadata("design:type", String)
], TicketConfiguration.prototype, "companyName", void 0);
__decorate([
    (0, typeorm_1.Column)("varchar", { length: 20, nullable: true }),
    __metadata("design:type", String)
], TicketConfiguration.prototype, "companyPhone", void 0);
__decorate([
    (0, typeorm_1.Column)("varchar", { length: 255, nullable: true }),
    __metadata("design:type", String)
], TicketConfiguration.prototype, "companyEmail", void 0);
__decorate([
    (0, typeorm_1.Column)("text", { nullable: true }),
    __metadata("design:type", String)
], TicketConfiguration.prototype, "companyAddress", void 0);
__decorate([
    (0, typeorm_1.Column)("varchar", { length: 13, nullable: true }),
    __metadata("design:type", String)
], TicketConfiguration.prototype, "companyRfc", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showTicketNumber", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showDate", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showCustomer", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showCustomerPhone", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showCustomerEmail", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showProductCode", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showProductDescription", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showQuantity", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showUnitPrice", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showSubtotal", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showTaxBreakdown", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showTotal", void 0);
__decorate([
    (0, typeorm_1.Column)("boolean", { default: true }),
    __metadata("design:type", Boolean)
], TicketConfiguration.prototype, "showPaymentMethod", void 0);
__decorate([
    (0, typeorm_1.Column)("text", { nullable: true }),
    __metadata("design:type", String)
], TicketConfiguration.prototype, "footerNote", void 0);
__decorate([
    (0, typeorm_1.Column)("simple-json", { nullable: true }),
    __metadata("design:type", Array)
], TicketConfiguration.prototype, "fieldOrder", void 0);
__decorate([
    (0, typeorm_1.Column)("varchar", { length: 50, default: "#000000" }),
    __metadata("design:type", String)
], TicketConfiguration.prototype, "primaryColor", void 0);
__decorate([
    (0, typeorm_1.Column)("varchar", { length: 50, default: "#FFFFFF" }),
    __metadata("design:type", String)
], TicketConfiguration.prototype, "backgroundColor", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], TicketConfiguration.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], TicketConfiguration.prototype, "updatedAt", void 0);
exports.TicketConfiguration = TicketConfiguration = __decorate([
    (0, typeorm_1.Entity)("ticket_configurations")
], TicketConfiguration);
