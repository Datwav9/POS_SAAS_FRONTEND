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
     * Usa PowerShell directamente para evitar problemas con node-printer
     */
    static async detectSystemPrinters() {
        try {
            // Usar PowerShell para listar impresoras de Windows
            const { exec } = require("child_process");
            const util = require("util");
            const execPromise = util.promisify(exec);
            // Comando PowerShell para obtener impresoras
            const { stdout } = await execPromise('powershell -NoProfile -Command "Get-Printer | Select-Object Name, Description | ConvertTo-Json"', { encoding: "utf-8" });
            if (!stdout || stdout.trim() === "") {
                console.log("No se encontraron impresoras del sistema");
                return [];
            }
            try {
                const printersData = JSON.parse(stdout);
                const printersList = Array.isArray(printersData)
                    ? printersData
                    : [printersData];
                return printersList.map((p) => ({
                    name: p.Name,
                    deviceName: p.Name,
                    description: p.Description || "Impresora detectada del sistema"
                }));
            }
            catch (parseError) {
                console.error("Error parseando respuesta de PowerShell:", parseError);
                return [];
            }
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
            const { exec } = require("child_process");
            const util = require("util");
            const execPromise = util.promisify(exec);
            const { stdout } = await execPromise(`powershell -NoProfile -Command "Get-Printer -Name '${printerName}' | ConvertTo-Json"`, { encoding: "utf-8" });
            if (!stdout || stdout.trim() === "") {
                return null;
            }
            return JSON.parse(stdout);
        }
        catch (error) {
            console.error("Error obteniendo info de impresora:", error.message);
            return null;
        }
    }
}
exports.PrinterService = PrinterService;
