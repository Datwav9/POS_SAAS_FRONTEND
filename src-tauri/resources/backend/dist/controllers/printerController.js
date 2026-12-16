"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deletePrinter = exports.setDefaultPrinter = exports.updatePrinter = exports.savePrinter = exports.detectPrinters = exports.getPrinterById = exports.getDefaultPrinter = exports.getPrinters = void 0;
const printerService_1 = require("../services/printerService");
const getPrinters = async (req, res) => {
    try {
        const printers = await printerService_1.PrinterService.getAllPrinters();
        res.json(printers);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getPrinters = getPrinters;
const getDefaultPrinter = async (req, res) => {
    try {
        const printer = await printerService_1.PrinterService.getDefaultPrinter();
        res.json(printer || { message: "No hay impresora predeterminada" });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getDefaultPrinter = getDefaultPrinter;
const getPrinterById = async (req, res) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const printer = await printerService_1.PrinterService.getPrinterById(id);
        if (!printer) {
            return res.status(404).json({ error: "Impresora no encontrada" });
        }
        res.json(printer);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getPrinterById = getPrinterById;
const detectPrinters = async (req, res) => {
    try {
        const detectedPrinters = await printerService_1.PrinterService.detectSystemPrinters();
        res.json(detectedPrinters);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.detectPrinters = detectPrinters;
const savePrinter = async (req, res) => {
    try {
        const { name, deviceName, paperSize, description } = req.body;
        if (!name || !deviceName) {
            return res.status(400).json({ error: "name y deviceName son requeridos" });
        }
        const printer = await printerService_1.PrinterService.savePrinter({
            name,
            deviceName,
            paperSize,
            description
        });
        res.status(201).json(printer);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.savePrinter = savePrinter;
const updatePrinter = async (req, res) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const { name, paperSize, description } = req.body;
        await printerService_1.PrinterService.updatePrinter(id, {
            name,
            paperSize,
            description
        });
        const updated = await printerService_1.PrinterService.getPrinterById(id);
        res.json(updated);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.updatePrinter = updatePrinter;
const setDefaultPrinter = async (req, res) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        await printerService_1.PrinterService.setDefaultPrinter(id);
        const updated = await printerService_1.PrinterService.getPrinterById(id);
        res.json({ message: "Impresora predeterminada actualizada", printer: updated });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.setDefaultPrinter = setDefaultPrinter;
const deletePrinter = async (req, res) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        await printerService_1.PrinterService.deletePrinter(id);
        res.json({ message: "Impresora eliminada correctamente" });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.deletePrinter = deletePrinter;
