"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.downloadPDF = exports.downloadXML = exports.cancelInvoice = exports.createInvoice = exports.getInvoiceById = exports.getInvoices = void 0;
const typeorm_1 = require("typeorm");
const database_1 = require("../config/database");
const Invoice_1 = require("../entities/Invoice");
const Sale_1 = require("../entities/Sale");
const Customer_1 = require("../entities/Customer");
const finkok_1 = require("../config/finkok");
const invoiceRepo = database_1.AppDataSource.getRepository(Invoice_1.Invoice);
const saleRepo = database_1.AppDataSource.getRepository(Sale_1.Sale);
const customerRepo = database_1.AppDataSource.getRepository(Customer_1.Customer);
// Obtener facturas
const getInvoices = async (req, res) => {
    try {
        const invoices = await invoiceRepo.find({
            relations: ["sale", "customer"],
            order: { createdAt: "DESC" }
        });
        res.json(invoices);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener facturas" });
    }
};
exports.getInvoices = getInvoices;
// Obtener factura por ID
const getInvoiceById = async (req, res) => {
    try {
        const { id } = req.params;
        const where = Array.isArray(id) ? { id: (0, typeorm_1.In)(id) } : { id };
        const invoice = await invoiceRepo.findOne({
            where,
            relations: ["sale", "sale.items", "customer"]
        });
        if (!invoice) {
            return res.status(404).json({ message: "Factura no encontrada" });
        }
        res.json(invoice);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener factura" });
    }
};
exports.getInvoiceById = getInvoiceById;
// Crear factura desde una venta
const createInvoice = async (req, res) => {
    try {
        const { saleId, usageCode, paymentMethodCode, email } = req.body;
        const userId = req.user?.id;
        // Verificar venta
        const sale = await saleRepo.findOne({
            where: { id: saleId },
            relations: ["items", "customer", "user"]
        });
        if (!sale) {
            return res.status(404).json({ message: "Venta no encontrada" });
        }
        if (sale.status !== "completed") {
            return res.status(400).json({ message: "Solo se pueden facturar ventas completadas" });
        }
        // Verificar que no tenga factura
        const existingInvoice = await invoiceRepo.findOne({ where: { saleId } });
        if (existingInvoice) {
            return res.status(400).json({ message: "Esta venta ya tiene una factura asociada" });
        }
        // Verificar cliente
        const customer = sale.customer;
        if (!customer || !customer.rfc || customer.rfc === "XAXX010101000") {
            return res.status(400).json({ message: "El cliente debe tener RFC para facturar" });
        }
        // Preparar datos para el CFDI
        const cfdiData = {
            emisor: {
                rfc: "TU_RFC_AQUI", // Configurar en .env
                nombre: "TU_NOMBRE_EMPRESA",
                regimenFiscal: "601",
                regimenFiscalCode: "601" // General de Ley
            },
            receptor: {
                rfc: customer.rfc,
                nombre: `${customer.name} ${customer.lastName || ''}`,
                usoCfdi: usageCode || "G01", // Adquisición de mercancías
                email: email || customer.email || ""
            },
            factura: {
                serie: "A",
                folio: await getNextFolio(),
                fecha: new Date().toISOString(),
                formaPago: paymentMethodCode || getPaymentMethodCode(sale.paymentMethod),
                metodoPago: "PUE", // Pago en una sola exhibición
                moneda: "MXN",
                tipoComprobante: "I", // Ingreso
                exportacion: "01" // No aplica
            },
            conceptos: sale.items.map(item => ({
                claveProdServ: "52161500", // Código genérico de producto
                noIdentificacion: item.productId,
                cantidad: item.quantity,
                claveUnidad: "H87", // Pieza
                unidad: "Pieza",
                descripcion: item.productName,
                valorUnitario: item.unitPrice,
                importe: item.subtotal,
                objetoImp: "02", // Sí objeto de impuesto
                impuestos: [{
                        base: item.subtotal,
                        impuesto: "002", // IVA
                        tipoFactor: "Tasa",
                        tasaOCuota: 0.16,
                        importe: item.tax
                    }]
            })),
            impuestos: {
                totalImpuestosTrasladados: sale.tax
            }
        };
        // Generar XML
        const xml = await finkok_1.finkokService.generateXML(cfdiData);
        // Timbrar
        const stamped = await finkok_1.finkokService.stamp(xml);
        // Crear factura
        const invoice = invoiceRepo.create({
            uuid: stamped.uuid,
            folio: cfdiData.factura.folio.toString(),
            serie: cfdiData.factura.serie,
            invoiceNumber: `${cfdiData.factura.serie}${cfdiData.factura.folio}`,
            saleId: sale.id,
            customerId: customer.id,
            subtotal: sale.subtotal,
            tax: sale.tax,
            total: sale.total,
            paymentMethod: sale.paymentMethod,
            paymentMethodCode: paymentMethodCode || getPaymentMethodCode(sale.paymentMethod),
            usageCode: usageCode || "G01",
            xmlContent: stamped.xml,
            pdfContent: stamped.pdf,
            status: "issued",
            issuedAt: new Date()
        });
        await invoiceRepo.save(invoice);
        res.status(201).json(invoice);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al crear factura" });
    }
};
exports.createInvoice = createInvoice;
// Cancelar factura
const cancelInvoice = async (req, res) => {
    try {
        const { id } = req.params;
        const where = Array.isArray(id) ? { id: (0, typeorm_1.In)(id) } : { id };
        const invoice = await invoiceRepo.findOne({
            where,
            relations: ["customer", "sale"]
        });
        if (!invoice) {
            return res.status(404).json({ message: "Factura no encontrada" });
        }
        if (invoice.status !== "issued") {
            return res.status(400).json({ message: "Solo se pueden cancelar facturas emitidas" });
        }
        // Cancelar en el PAC
        const cancelled = await finkok_1.finkokService.cancel(invoice.uuid, invoice.customer.rfc, process.env.FINKOK_CERTIFICATE || "", process.env.FINKOK_PRIVATE_KEY || "");
        if (!cancelled) {
            return res.status(500).json({ message: "Error al cancelar la factura en el PAC" });
        }
        invoice.status = "cancelled";
        invoice.cancelledAt = new Date();
        await invoiceRepo.save(invoice);
        res.json({ message: "Factura cancelada exitosamente", invoice });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al cancelar factura" });
    }
};
exports.cancelInvoice = cancelInvoice;
// Descargar XML
const downloadXML = async (req, res) => {
    try {
        const { id } = req.params;
        const where = Array.isArray(id) ? { id: (0, typeorm_1.In)(id) } : { id };
        const invoice = await invoiceRepo.findOne({ where });
        if (!invoice || !invoice.xmlContent) {
            return res.status(404).json({ message: "XML no encontrado" });
        }
        res.setHeader('Content-Type', 'application/xml');
        res.setHeader('Content-Disposition', `attachment; filename=factura_${invoice.invoiceNumber}.xml`);
        res.send(invoice.xmlContent);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al descargar XML" });
    }
};
exports.downloadXML = downloadXML;
// Descargar PDF
const downloadPDF = async (req, res) => {
    try {
        const { id } = req.params;
        const where = Array.isArray(id) ? { id: (0, typeorm_1.In)(id) } : { id };
        const invoice = await invoiceRepo.findOne({ where });
        if (!invoice || !invoice.pdfContent) {
            return res.status(404).json({ message: "PDF no encontrado" });
        }
        const pdfBuffer = Buffer.from(invoice.pdfContent, 'base64');
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=factura_${invoice.invoiceNumber}.pdf`);
        res.send(pdfBuffer);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al descargar PDF" });
    }
};
exports.downloadPDF = downloadPDF;
// Función auxiliar para obtener el siguiente folio
async function getNextFolio() {
    const lastInvoice = await invoiceRepo.findOne({
        order: { folio: "DESC" }
    });
    return lastInvoice ? parseInt(lastInvoice.folio) + 1 : 1;
}
// Función auxiliar para obtener código de forma de pago
function getPaymentMethodCode(method) {
    const codes = {
        cash: "01", // Efectivo
        card: "04", // Tarjeta de crédito
        transfer: "03", // Transferencia electrónica
        credit: "15" // Crédito
    };
    return codes[method] || "99"; // Otros
}
