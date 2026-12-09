"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPrinterStatus = exports.printDocument = void 0;
const printingService_1 = require("../services/printingService");
const printDocument = async (req, res) => {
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
        const result = await printingService_1.PrintingService.printDocument({
            printerName,
            htmlContent,
            documentNumber,
            paperSize: paperSize || "80mm",
        });
        if (result.success) {
            res.json(result);
        }
        else {
            res.status(500).json(result);
        }
    }
    catch (error) {
        console.error("Error en printDocument:", error);
        res.status(500).json({
            error: error.message || "Error al procesar impresión",
        });
    }
};
exports.printDocument = printDocument;
const getPrinterStatus = async (req, res) => {
    try {
        // Obtener lista de impresoras del sistema
        const printerName = Array.isArray(req.params.name) ? req.params.name[0] : req.params.name;
        res.json({
            message: "Función de estado de impresora no implementada aún",
            printer: printerName,
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getPrinterStatus = getPrinterStatus;
