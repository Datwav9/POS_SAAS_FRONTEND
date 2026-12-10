"use strict";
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
    static htmlToThermalText(htmlContent, paperSize = "80mm") {
        const width = paperSize === "80mm" ? 80 : 58;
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
    static async printToWindowsPrinter(options) {
        try {
            const isPlainText = !options.htmlContent.includes('<');
            const content = isPlainText ? options.htmlContent : this.htmlToThermalText(options.htmlContent, options.paperSize);
            console.log('\n🖨️  === WINDOWS PRINTER DEBUG ===');
            console.log('📝 ¿Es texto plano?:', isPlainText);
            console.log('📏 Largo:', content.length);
            console.log('=====================================\n');
            const tempDir = os_1.default.tmpdir();
            const tempFile = path_1.default.join(tempDir, `ticket_${Date.now()}.txt`);
            fs_1.default.writeFileSync(tempFile, content, "utf-8");
            const stats = fs_1.default.statSync(tempFile);
            console.log('💾 Guardado:', tempFile);
            console.log('📄 Tamaño:', stats.size, 'bytes');
            console.log('🔍 Validando impresora:', options.printerName);
            const validateCommand = `powershell -NoProfile -Command "Get-Printer -Name '${options.printerName}' -ErrorAction Stop"`;
            try {
                await execAsync(validateCommand);
                console.log('✅ Impresora encontrada');
            }
            catch (e) {
                throw new Error(`Impresora no encontrada: ${options.printerName}`);
            }
            const printCommand = `print /d:"${options.printerName}" "${tempFile}"`;
            console.log('🔄 Enviando ticket a impresora...');
            try {
                const { stdout } = await execAsync(printCommand);
                console.log('✅ Ticket enviado');
                if (stdout)
                    console.log('STDOUT:', stdout);
                setTimeout(() => {
                    try {
                        fs_1.default.unlinkSync(tempFile);
                    }
                    catch (e) { }
                }, 3000);
                return `Ticket enviado a: ${options.printerName}`;
            }
            catch (directError) {
                console.log('⚠️  Intentando PowerShell...');
                const psCommand = `powershell -NoProfile -Command "Get-Content '${tempFile}' -Encoding UTF8 | Out-Printer -Name '${options.printerName}'"`;
                try {
                    const { stdout } = await execAsync(psCommand);
                    console.log('✅ Impreso con PowerShell');
                    if (stdout)
                        console.log('STDOUT:', stdout);
                    setTimeout(() => {
                        try {
                            fs_1.default.unlinkSync(tempFile);
                        }
                        catch (e) { }
                    }, 3000);
                    return `Ticket impreso: ${options.printerName}`;
                }
                catch (psError) {
                    console.log('❌ Error:', psError.message);
                    throw new Error(`No se pudo imprimir: ${psError.message}`);
                }
            }
        }
        catch (error) {
            throw new Error(`Error Windows: ${error.message}`);
        }
    }
    static async printToUnixPrinter(options) {
        try {
            const isPlainText = !options.htmlContent.includes('<');
            const content = isPlainText ? options.htmlContent : this.htmlToThermalText(options.htmlContent, options.paperSize);
            const tempDir = os_1.default.tmpdir();
            const tempFile = path_1.default.join(tempDir, `ticket_${Date.now()}.txt`);
            fs_1.default.writeFileSync(tempFile, content, "utf-8");
            try {
                await execAsync(`lpr -P "${options.printerName}" "${tempFile}"`);
            }
            catch (e) {
                await execAsync(`lp -d "${options.printerName}" "${tempFile}"`);
            }
            setTimeout(() => {
                try {
                    fs_1.default.unlinkSync(tempFile);
                }
                catch (e) { }
            }, 2000);
            return `Impreso: ${options.printerName}`;
        }
        catch (error) {
            throw new Error(`Error Unix: ${error.message}`);
        }
    }
    static async print(options) {
        if (process.platform === "win32") {
            return this.printToWindowsPrinter(options);
        }
        else {
            return this.printToUnixPrinter(options);
        }
    }
}
exports.PrintingService = PrintingService;
exports.default = PrintingService;
