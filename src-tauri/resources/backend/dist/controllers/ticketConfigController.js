"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateTicketConfiguration = exports.getTicketConfiguration = void 0;
const database_1 = require("../config/database");
const TicketConfiguration_1 = require("../entities/TicketConfiguration");
const uuid_1 = require("uuid");
// Obtener configuración actual del ticket
const getTicketConfiguration = async (req, res) => {
    try {
        const ticketConfigRepo = database_1.AppDataSource.getRepository(TicketConfiguration_1.TicketConfiguration);
        // Obtener la configuración más reciente
        const configs = await ticketConfigRepo.find({
            order: { createdAt: "DESC" },
            take: 1
        });
        let config = configs[0] || null;
        if (!config) {
            // Si no existe, crear una por defecto
            config = ticketConfigRepo.create({
                id: (0, uuid_1.v4)(),
                companyName: "Mi Empresa",
                companyPhone: "",
                companyEmail: "",
                companyAddress: "",
                companyRfc: "",
                showTicketNumber: true,
                showDate: true,
                showCustomer: true,
                showCustomerPhone: false,
                showCustomerEmail: false,
                showProductCode: true,
                showProductDescription: true,
                showQuantity: true,
                showUnitPrice: true,
                showSubtotal: true,
                showTaxBreakdown: true,
                showTotal: true,
                showPaymentMethod: true,
                footerNote: "",
                fieldOrder: [
                    "productName",
                    "quantity",
                    "unitPrice",
                    "subtotal"
                ],
                primaryColor: "#000000",
                backgroundColor: "#FFFFFF"
            });
            await ticketConfigRepo.save(config);
        }
        res.json(config);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener configuración del ticket" });
    }
};
exports.getTicketConfiguration = getTicketConfiguration;
// Actualizar configuración del ticket
const updateTicketConfiguration = async (req, res) => {
    try {
        const ticketConfigRepo = database_1.AppDataSource.getRepository(TicketConfiguration_1.TicketConfiguration);
        const { logo, companyName, companyPhone, companyEmail, companyAddress, companyRfc, showTicketNumber, showDate, showCustomer, showCustomerPhone, showCustomerEmail, showProductCode, showProductDescription, showQuantity, showUnitPrice, showSubtotal, showTaxBreakdown, showTotal, showPaymentMethod, footerNote, fieldOrder, primaryColor, backgroundColor } = req.body;
        // Obtener la configuración más reciente
        const configs = await ticketConfigRepo.find({
            order: { createdAt: "DESC" },
            take: 1
        });
        let config = configs[0] || null;
        if (!config) {
            config = ticketConfigRepo.create({
                id: (0, uuid_1.v4)()
            });
        }
        // Actualizar los campos
        if (logo !== undefined)
            config.logo = logo;
        if (companyName !== undefined)
            config.companyName = companyName;
        if (companyPhone !== undefined)
            config.companyPhone = companyPhone;
        if (companyEmail !== undefined)
            config.companyEmail = companyEmail;
        if (companyAddress !== undefined)
            config.companyAddress = companyAddress;
        if (companyRfc !== undefined)
            config.companyRfc = companyRfc;
        if (showTicketNumber !== undefined)
            config.showTicketNumber = showTicketNumber;
        if (showDate !== undefined)
            config.showDate = showDate;
        if (showCustomer !== undefined)
            config.showCustomer = showCustomer;
        if (showCustomerPhone !== undefined)
            config.showCustomerPhone = showCustomerPhone;
        if (showCustomerEmail !== undefined)
            config.showCustomerEmail = showCustomerEmail;
        if (showProductCode !== undefined)
            config.showProductCode = showProductCode;
        if (showProductDescription !== undefined)
            config.showProductDescription = showProductDescription;
        if (showQuantity !== undefined)
            config.showQuantity = showQuantity;
        if (showUnitPrice !== undefined)
            config.showUnitPrice = showUnitPrice;
        if (showSubtotal !== undefined)
            config.showSubtotal = showSubtotal;
        if (showTaxBreakdown !== undefined)
            config.showTaxBreakdown = showTaxBreakdown;
        if (showTotal !== undefined)
            config.showTotal = showTotal;
        if (showPaymentMethod !== undefined)
            config.showPaymentMethod = showPaymentMethod;
        if (footerNote !== undefined)
            config.footerNote = footerNote;
        if (fieldOrder !== undefined)
            config.fieldOrder = fieldOrder;
        if (primaryColor !== undefined)
            config.primaryColor = primaryColor;
        if (backgroundColor !== undefined)
            config.backgroundColor = backgroundColor;
        await ticketConfigRepo.save(config);
        res.json({
            message: "Configuración del ticket actualizada correctamente",
            config
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al actualizar configuración del ticket" });
    }
};
exports.updateTicketConfiguration = updateTicketConfiguration;
