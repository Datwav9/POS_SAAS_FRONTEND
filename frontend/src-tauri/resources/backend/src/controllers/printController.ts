import { Request, Response } from "express";
import { PrintingService } from "../services/printingService";

export const printDocument = async (req: Request, res: Response) => {
  try {
    const { printerName, htmlContent, documentNumber, paperSize } = req.body;

    if (!printerName || !htmlContent || !documentNumber) {
      return res.status(400).json({
        error: "Faltan parámetros requeridos: printerName, htmlContent, documentNumber",
      });
    }

    // DEBUG: Log lo que el backend recibe
    console.log('\n=== BACKEND PRINT DEBUG ===');
    console.log('📄 Contenido recibido (primeros 200 chars):', htmlContent.substring(0, 200));
    console.log('📏 Largo total del contenido:', htmlContent.length);
    console.log('✅ ¿Tiene HTML tags?:', htmlContent.includes('<'));
    console.log('🖨️  Impresora:', printerName);
    console.log('📋 Papel:', paperSize);
    console.log('===========================\n');

    const result = await PrintingService.printDocument({
      printerName,
      htmlContent,
      documentNumber,
      paperSize: paperSize || "80mm",
    });

    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json(result);
    }
  } catch (error: any) {
    console.error("Error en printDocument:", error);
    res.status(500).json({
      error: error.message || "Error al procesar impresión",
    });
  }
};

export const getPrinterStatus = async (req: Request, res: Response) => {
  try {
    // Obtener lista de impresoras del sistema
    const printerName = Array.isArray(req.params.name) ? req.params.name[0] : req.params.name;

    res.json({
      message: "Función de estado de impresora no implementada aún",
      printer: printerName,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
