"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrinterService = void 0;
const database_1 = require("../config/database");
const Printer_1 = require("../entities/Printer");
const uuid_1 = require("uuid");
const printerRepository = database_1.AppDataSource.getRepository(Printer_1.Printer);
class PrinterService {
    /**
     * Obtener todas las impresoras registradas
     */
    static async getAllPrinters() {
        return await printerRepository.find({
            order: { isDefault: "DESC", createdAt: "ASC" }
        });
    }
    /**
     * Obtener impresora por defecto
     */
    static async getDefaultPrinter() {
        return await printerRepository.findOne({
            where: { isDefault: true }
        });
    }
    /**
     * Obtener impresora por ID
     */
    static async getPrinterById(id) {
        return await printerRepository.findOne({
            where: { id }
        });
    }
    /**
     * Crear/guardar una nueva impresora
     */
    static async savePrinter(data) {
        const existingPrinter = await printerRepository.findOne({
            where: { deviceName: data.deviceName }
        });
        if (existingPrinter) {
            existingPrinter.name = data.name;
            existingPrinter.paperSize = data.paperSize || "80mm";
            existingPrinter.description = data.description;
            return await printerRepository.save(existingPrinter);
        }
        const printer = new Printer_1.Printer();
        printer.id = (0, uuid_1.v4)();
        printer.name = data.name;
        printer.deviceName = data.deviceName;
        printer.paperSize = data.paperSize || "80mm";
        printer.description = data.description;
        printer.isDefault = false;
        return await printerRepository.save(printer);
    }
    /**
     * Marcar impresora como predeterminada
     */
    static async setDefaultPrinter(printerId) {
        // Remover default de todas las demás
        await printerRepository.update({ isDefault: true }, { isDefault: false });
        // Marcar esta como default
        return await printerRepository.update({ id: printerId }, { isDefault: true });
    }
    /**
     * Actualizar impresora
     */
    static async updatePrinter(id, data) {
        return await printerRepository.update({ id }, data);
    }
    /**
     * Eliminar impresora
     */
    static async deletePrinter(id) {
        return await printerRepository.delete({ id });
    }
    /**
     * Detectar impresoras del sistema (Windows)
     * Nota: node-printer requiere configuración adicional en Windows
     */
    static async detectSystemPrinters() {
        try {
            const printer = require("node-printer");
            const printers = printer.getPrinters();
            return printers.map((p) => ({
                name: p.name,
                deviceName: p.name,
                description: p.description || "Impresora detectada del sistema"
            }));
        }
        catch (error) {
            console.error("Error detectando impresoras:", error.message);
            return [];
        }
    }
    /**
     * Obtener información de una impresora del sistema
     */
    static async getPrinterInfo(printerName) {
        try {
            const printer = require("node-printer");
            return printer.getPrinter(printerName);
        }
        catch (error) {
            console.error("Error obteniendo info de impresora:", error.message);
            return null;
        }
    }
}
exports.PrinterService = PrinterService;
