import { Request, Response } from "express";
import { AppDataSource } from "../config/database";
import { Invoice } from "../entities/Invoice";
import { Sale } from "../entities/Sale";
import { Customer } from "../entities/Customer";
import { finkokService } from "../config/finkok";

const invoiceRepo = AppDataSource.getRepository(Invoice);
const saleRepo = AppDataSource.getRepository(Sale);
const customerRepo = AppDataSource.getRepository(Customer);

// Obtener facturas
export const getInvoices = async (req: Request, res: Response) => {
  try {
    const invoices = await invoiceRepo.find({
      relations: ["sale", "customer"],
      order: { createdAt: "DESC" }
    });
    res.json(invoices);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener facturas" });
  }
};

// Obtener factura por ID
export const getInvoiceById = async (req: Request, res: Response) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];
    const invoice = await invoiceRepo.findOne({
      where: { id },
      relations: ["sale", "sale.items", "customer"]
    });
    
    if (!invoice) {
      return res.status(404).json({ message: "Factura no encontrada" });
    }
    
    res.json(invoice);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener factura" });
  }
};

// Crear factura desde una venta
export const createInvoice = async (req: Request, res: Response) => {
  try {
    const { saleId, usageCode, paymentMethodCode, email } = req.body;
    const userId = (req as any).user?.id;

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
    const xml = await finkokService.generateXML(cfdiData);
    
    // Timbrar
    const stamped = await finkokService.stamp(xml);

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
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al crear factura" });
  }
};

// Cancelar factura
export const cancelInvoice = async (req: Request, res: Response) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];
    const invoice = await invoiceRepo.findOne({
      where: { id },
      relations: ["customer", "sale"]
    });

    if (!invoice) {
      return res.status(404).json({ message: "Factura no encontrada" });
    }

    if (invoice.status !== "issued") {
      return res.status(400).json({ message: "Solo se pueden cancelar facturas emitidas" });
    }

    // Cancelar en el PAC
    const cancelled = await finkokService.cancel(
      invoice.uuid,
      invoice.customer.rfc,
      process.env.FINKOK_CERTIFICATE || "",
      process.env.FINKOK_PRIVATE_KEY || ""
    );

    if (!cancelled) {
      return res.status(500).json({ message: "Error al cancelar la factura en el PAC" });
    }

    invoice.status = "cancelled";
    invoice.cancelledAt = new Date();
    await invoiceRepo.save(invoice);

    res.json({ message: "Factura cancelada exitosamente", invoice });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al cancelar factura" });
  }
};

// Descargar XML
export const downloadXML = async (req: Request, res: Response) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];
    const invoice = await invoiceRepo.findOne({ where: { id } });

    if (!invoice || !invoice.xmlContent) {
      return res.status(404).json({ message: "XML no encontrado" });
    }

    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Content-Disposition', `attachment; filename=factura_${invoice.invoiceNumber}.xml`);
    res.send(invoice.xmlContent);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al descargar XML" });
  }
};

// Descargar PDF
export const downloadPDF = async (req: Request, res: Response) => {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];
    const invoice = await invoiceRepo.findOne({ where: { id } });

    if (!invoice || !invoice.pdfContent) {
      return res.status(404).json({ message: "PDF no encontrado" });
    }

    const pdfBuffer = Buffer.from(invoice.pdfContent, 'base64');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=factura_${invoice.invoiceNumber}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al descargar PDF" });
  }
};

// Función auxiliar para obtener el siguiente folio
async function getNextFolio(): Promise<number> {
  const lastInvoice = await invoiceRepo.findOne({
    order: { folio: "DESC" }
  });
  return lastInvoice ? parseInt(lastInvoice.folio) + 1 : 1;
}

// Función auxiliar para obtener código de forma de pago
function getPaymentMethodCode(method: string): string {
  const codes: { [key: string]: string } = {
    cash: "01", // Efectivo
    card: "04", // Tarjeta de crédito
    transfer: "03", // Transferencia electrónica
    credit: "15" // Crédito
  };
  return codes[method] || "99"; // Otros
}