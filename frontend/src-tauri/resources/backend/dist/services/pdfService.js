"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PDFService = void 0;
const pdfkit_1 = __importDefault(require("pdfkit"));
class PDFService {
    static async generateSalesReport(data, res) {
        const doc = new pdfkit_1.default({ margin: 50, size: 'A4' });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=reporte_ventas_${new Date().toISOString().split('T')[0]}.pdf`);
        doc.pipe(res);
        // Encabezado
        doc.fontSize(20)
            .font('Helvetica-Bold')
            .text('Reporte de Ventas', { align: 'center' })
            .moveDown();
        doc.fontSize(10)
            .font('Helvetica')
            .text(`Generado: ${new Date().toLocaleString()}`, { align: 'center' })
            .moveDown();
        // Resumen
        doc.fontSize(14)
            .font('Helvetica-Bold')
            .text('Resumen General', { underline: true })
            .moveDown(0.5);
        doc.fontSize(11)
            .font('Helvetica')
            .text(`Total de Ventas: ${data.summary?.totalSales || 0}`)
            .text(`Ingresos Totales: $${(data.summary?.totalRevenue || 0).toFixed(2)}`)
            .text(`Ticket Promedio: $${(data.summary?.averageTicket || 0).toFixed(2)}`)
            .moveDown();
        // Ventas por método de pago
        doc.fontSize(14)
            .font('Helvetica-Bold')
            .text('Ventas por Método de Pago', { underline: true })
            .moveDown(0.5);
        const payments = data.summary?.paymentsByMethod || {};
        doc.fontSize(11)
            .font('Helvetica')
            .text(`Efectivo: $${(payments.cash || 0).toFixed(2)}`)
            .text(`Tarjeta: $${(payments.card || 0).toFixed(2)}`)
            .text(`Transferencia: $${(payments.transfer || 0).toFixed(2)}`)
            .text(`Crédito: $${(payments.credit || 0).toFixed(2)}`)
            .moveDown();
        // Ventas por día
        if (data.salesByDay && data.salesByDay.length > 0) {
            doc.fontSize(14)
                .font('Helvetica-Bold')
                .text('Ventas por Día', { underline: true })
                .moveDown(0.5);
            data.salesByDay.forEach((day) => {
                doc.fontSize(10)
                    .font('Helvetica')
                    .text(`${day.date}: ${day.sales} ventas - $${day.revenue.toFixed(2)}`);
            });
        }
        doc.end();
    }
    static async generateTopProductsReport(data, res) {
        const doc = new pdfkit_1.default({ margin: 50, size: 'A4' });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=reporte_productos_${new Date().toISOString().split('T')[0]}.pdf`);
        doc.pipe(res);
        doc.fontSize(20)
            .font('Helvetica-Bold')
            .text('Reporte de Productos Más Vendidos', { align: 'center' })
            .moveDown();
        doc.fontSize(10)
            .font('Helvetica')
            .text(`Generado: ${new Date().toLocaleString()}`, { align: 'center' })
            .moveDown();
        const products = Array.isArray(data) ? data : [];
        // Tabla de productos
        let y = doc.y;
        doc.fontSize(11)
            .font('Helvetica-Bold');
        // Encabezados de tabla
        doc.text('Producto', 50, y);
        doc.text('Cantidad', 300, y);
        doc.text('Ingresos', 400, y);
        doc.text('Precio Prom.', 500, y);
        doc.moveDown();
        y = doc.y;
        doc.fontSize(10)
            .font('Helvetica');
        products.forEach((product) => {
            if (y > 700) {
                doc.addPage();
                y = 50;
            }
            doc.text(product.productName.substring(0, 40), 50, y);
            doc.text(product.totalQuantity.toString(), 300, y);
            doc.text(`$${product.totalRevenue.toFixed(2)}`, 400, y);
            doc.text(`$${product.averagePrice.toFixed(2)}`, 500, y);
            y += 20;
        });
        doc.end();
    }
    static async generateTopCustomersReport(data, res) {
        const doc = new pdfkit_1.default({ margin: 50, size: 'A4' });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=reporte_clientes_${new Date().toISOString().split('T')[0]}.pdf`);
        doc.pipe(res);
        doc.fontSize(20)
            .font('Helvetica-Bold')
            .text('Reporte de Clientes', { align: 'center' })
            .moveDown();
        doc.fontSize(10)
            .font('Helvetica')
            .text(`Generado: ${new Date().toLocaleString()}`, { align: 'center' })
            .moveDown();
        const customers = Array.isArray(data) ? data : [];
        let y = doc.y;
        doc.fontSize(11)
            .font('Helvetica-Bold');
        doc.text('Cliente', 50, y);
        doc.text('Compras', 300, y);
        doc.text('Total Gastado', 400, y);
        doc.text('Ticket Prom.', 500, y);
        doc.moveDown();
        y = doc.y;
        doc.fontSize(10)
            .font('Helvetica');
        customers.forEach((customer) => {
            if (y > 700) {
                doc.addPage();
                y = 50;
            }
            doc.text(`${customer.customerName} ${customer.customerLastName || ''}`, 50, y);
            doc.text(customer.totalPurchases.toString(), 300, y);
            doc.text(`$${customer.totalSpent.toFixed(2)}`, 400, y);
            doc.text(`$${customer.averageTicket.toFixed(2)}`, 500, y);
            y += 20;
        });
        doc.end();
    }
    static async generateProfitReport(data, res) {
        const doc = new pdfkit_1.default({ margin: 50, size: 'A4' });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=reporte_utilidades_${new Date().toISOString().split('T')[0]}.pdf`);
        doc.pipe(res);
        doc.fontSize(20)
            .font('Helvetica-Bold')
            .text('Reporte de Utilidades', { align: 'center' })
            .moveDown();
        doc.fontSize(10)
            .font('Helvetica')
            .text(`Generado: ${new Date().toLocaleString()}`, { align: 'center' })
            .moveDown();
        const summary = data.summary || {};
        doc.fontSize(14)
            .font('Helvetica-Bold')
            .text('Resumen Financiero', { underline: true })
            .moveDown(0.5);
        doc.fontSize(12)
            .font('Helvetica')
            .text(`Ingresos Totales: $${(summary.totalRevenue || 0).toFixed(2)}`)
            .text(`Costo Total: $${(summary.totalCost || 0).toFixed(2)}`)
            .moveDown();
        doc.fontSize(16)
            .font('Helvetica-Bold')
            .fillColor('#10b981')
            .text(`Utilidad Neta: $${(summary.totalProfit || 0).toFixed(2)}`)
            .fillColor('#000000')
            .moveDown();
        doc.fontSize(14)
            .font('Helvetica-Bold')
            .fillColor('#8b5cf6')
            .text(`Margen de Utilidad: ${summary.profitMargin || 0}%`)
            .fillColor('#000000');
        doc.end();
    }
    static async generateInventoryReport(data, res) {
        const doc = new pdfkit_1.default({ margin: 50, size: 'A4' });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=reporte_inventario_${new Date().toISOString().split('T')[0]}.pdf`);
        doc.pipe(res);
        doc.fontSize(20)
            .font('Helvetica-Bold')
            .text('Reporte de Inventario', { align: 'center' })
            .moveDown();
        doc.fontSize(10)
            .font('Helvetica')
            .text(`Generado: ${new Date().toLocaleString()}`, { align: 'center' })
            .moveDown();
        const summary = data.summary || {};
        doc.fontSize(14)
            .font('Helvetica-Bold')
            .text('Resumen General', { underline: true })
            .moveDown(0.5);
        doc.fontSize(12)
            .font('Helvetica')
            .text(`Total de Productos: ${summary.totalProducts || 0}`)
            .text(`Valor del Inventario: $${(summary.totalValue || 0).toFixed(2)}`)
            .text(`Productos con Stock Bajo: ${summary.lowStockCount || 0}`)
            .text(`Productos sin Stock: ${summary.outOfStockCount || 0}`)
            .moveDown();
        if (data.lowStockProducts && data.lowStockProducts.length > 0) {
            doc.fontSize(14)
                .font('Helvetica-Bold')
                .fillColor('#f59e0b')
                .text('⚠️ Productos con Stock Bajo', { underline: true })
                .fillColor('#000000')
                .moveDown(0.5);
            data.lowStockProducts.forEach((product) => {
                doc.fontSize(10)
                    .font('Helvetica')
                    .text(`${product.name}: ${product.stock} unidades`);
            });
        }
        doc.end();
    }
}
exports.PDFService = PDFService;
