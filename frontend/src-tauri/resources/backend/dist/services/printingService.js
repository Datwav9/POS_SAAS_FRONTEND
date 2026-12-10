"use strict";
/**
 * Servicio de impresión para impresoras térmicas y normales
 * Usa texto plano para máxima compatibilidad
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrintingService = void 0;
const child_process_1 = require("child_process");
const util_1 = require("util");
const path_1 = __importDefault(require("path"));
const os_1 = __importDefault(require("os"));
const fs_1 = __importDefault(require("fs"));
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class PrintingService {
    /**
     * Convierte HTML a formato de impresora térmica (80mm o 58mm)
     */
    static htmlToThermalText(htmlContent, paperSize = "80mm") {
        const effectiveSize = paperSize === "A4" ? "80mm" : paperSize;
        const width = effectiveSize === "80mm" ? 80 : 58;
        let text = htmlContent
            .replace(/<[^>]*>/g, "")
            .replace(/&nbsp;/g, " ")
            .replace(/&#39;/g, "'")
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, "&");
        const lines = text.split("\n").map((line) => {
            const trimmed = line.trim();
            if (trimmed.length === 0)
                return "";
            if (trimmed.length <= width)
                return trimmed;
            const result = [];
            for (let i = 0; i < trimmed.length; i += width) {
                result.push(trimmed.substring(i, i + width));
            }
            return result.join("\n");
        });
        return lines.join("\n");
    }
    /**
     * Imprime a una impresora en Windows
     */
    static async printToWindowsPrinter(options) {
        try {
            const isPlainText = !options.htmlContent.includes('<');
            const contentToPrint = isPlainText ? options.htmlContent : this.htmlToThermalText(options.htmlContent, options.paperSize);
            console.log('\n🖨️  === WINDOWS PRINTER DEBUG ===');
            console.log('📝 ¿Es texto plano?:', isPlainText);
            console.log('📏 Largo del contenido a imprimir:', contentToPrint.length);
            console.log('🖨️  Primeras 200 chars:', contentToPrint.substring(0, 200));
            console.log('=====================================\n');
            const tempDir = os_1.default.tmpdir();
            const tempFile = path_1.default.join(tempDir, `ticket_${Date.now()}.txt`);
            fs_1.default.writeFileSync(tempFile, contentToPrint, "utf-8");
            const stats = fs_1.default.statSync(tempFile);
            console.log('💾 Archivo temporal guardado en:', tempFile);
            console.log('📄 Tamaño del archivo:', stats.size, 'bytes');
            console.log('🔍 Validando impresora:', options.printerName);
            const validateCommand = `powershell -NoProfile -Command "Get-Printer -Name '${options.printerName}' -ErrorAction Stop | Select-Object -ExpandProperty Name"`;
            try {
                const { stdout } = await execAsync(validateCommand);
                console.log('✅ Impresora encontrada:', stdout.trim());
            }
            catch (validateError) {
                console.log('⚠️  Impresora no encontrada');
                throw new Error(`Impresora '${options.printerName}' no encontrada`);
            }
            const printCommand = `print /d:"${options.printerName}" "${tempFile}"`;
            console.log('🔄 Enviando ticket a impresora...');
            try {
                const { stdout, stderr } = await execAsync(printCommand);
                console.log('✅ Ticket enviado a la impresora');
                if (stdout)
                    console.log('STDOUT:', stdout);
                setTimeout(() => {
                    try {
                        fs_1.default.unlinkSync(tempFile);
                        console.log('🗑️  Archivo temporal eliminado');
                    }
                    catch (e) { }
                }, 3000);
                return `Ticket enviado a impresora: ${options.printerName}`;
            }
            catch (directError) {
                console.log('⚠️  Comando print falló, intentando PowerShell...');
                const psCommand = `powershell -NoProfile -Command "Get-Content '${tempFile}' -Encoding UTF8 | Out-Printer -Name '${options.printerName}'"`;
                try {
                    const { stdout } = await execAsync(psCommand);
                    console.log('✅ Ticket impreso con PowerShell');
                    if (stdout)
                        console.log('STDOUT:', stdout);
                    setTimeout(() => {
                        try {
                            fs_1.default.unlinkSync(tempFile);
                        }
                        catch (e) { }
                    }, 3000);
                    return `Ticket impreso en ${options.printerName}`;
                }
                catch (psError) {
                    console.log('❌ Ambos métodos fallaron');
                    throw new Error(`No se pudo imprimir: ${psError.message}`);
                }
            }
        }
        catch (error) {
            throw new Error(`Error en impresión Windows: ${error.message}`);
        }
    }
    /**
     * Imprime a una impresora en sistemas Unix/Linux/Mac
     */
    static async printToUnixPrinter(options) {
        try {
            const isPlainText = !options.htmlContent.includes('<');
            const contentToPrint = isPlainText ? options.htmlContent : this.htmlToThermalText(options.htmlContent, options.paperSize);
            const tempDir = os_1.default.tmpdir();
            const tempFile = path_1.default.join(tempDir, `ticket_${Date.now()}.txt`);
            fs_1.default.writeFileSync(tempFile, contentToPrint, "utf-8");
            const isLprAvailable = await execAsync("which lpr").then(() => true).catch(() => false);
            if (isLprAvailable) {
                await execAsync(`lpr -P "${options.printerName}" "${tempFile}"`);
            }
            else {
                await execAsync(`lp -d "${options.printerName}" "${tempFile}"`);
            }
            setTimeout(() => {
                try {
                    fs_1.default.unlinkSync(tempFile);
                }
                catch (e) { }
            }, 2000);
            return `Documento impreso en ${options.printerName}`;
        }
        catch (error) {
            throw new Error(`Error en impresión Unix: ${error.message}`);
        }
    }
    /**
     * Función principal que elige el sistema operativo y llama al método apropiado
     */
    static async print(options) {
        const platform = process.platform;
        if (platform === "win32") {
            return this.printToWindowsPrinter(options);
        }
        else if (platform === "linux" || platform === "darwin") {
            return this.printToUnixPrinter(options);
        }
        else {
            throw new Error(`Plataforma no soportada: ${platform}`);
        }
    }
}
exports.PrintingService = PrintingService;
exports.default = PrintingService;
