"use strict";
/**
 * Servicio de impresión para impresoras térmicas y normales
 * Convierte texto a formato ESC/POS para impresoras térmicas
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
const EscPosEncoder = require("esc-pos-encoder");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class PrintingService {
    /**
     * Convierte texto plano a comandos ESC/POS para impresoras térmicas
     */
    static textToEscPos(text, paperSize = "80mm") {
        const encoder = new EscPosEncoder();
        console.log('🔄 Convirtiendo texto a ESC/POS...');
        // Inicializar impresora con múltiples comandos de reset
        encoder.initialize();
        encoder.newline();
        // Procesar líneas de texto
        const lines = text.split('\n');
        for (const line of lines) {
            if (line.trim() === '') {
                // Línea vacía
                encoder.newline();
            }
            else if (line.includes('====')) {
                // Línea separadora
                encoder.line(line);
            }
            else if (line.trim().startsWith('$')) {
                // Línea con precio (alinear a la derecha)
                encoder.align('right').line(line).align('left');
            }
            else {
                // Texto normal
                encoder.line(line);
            }
        }
        // Alimentar papel, espacios de seguridad y cortar
        encoder.newline();
        encoder.newline();
        encoder.newline();
        encoder.cut();
        const result = encoder.encode();
        console.log('✅ Texto convertido a ESC/POS (', result.length, 'bytes)');
        return result;
    }
    /**
     * Convierte HTML a formato de impresora térmica (80mm o 58mm)
     */
    static htmlToThermalText(htmlContent, paperSize = "80mm") {
        // Convertir A4 a 80mm para cálculos
        const effectiveSize = paperSize === "A4" ? "80mm" : paperSize;
        const width = effectiveSize === "80mm" ? 80 : 58; // Caracteres por línea: 80mm = 80 chars, 58mm = 58 chars
        // Remover etiquetas HTML
        let text = htmlContent
            .replace(/<[^>]*>/g, "")
            .replace(/&nbsp;/g, " ")
            .replace(/&#39;/g, "'")
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, "&");
        // Dividir en líneas y ajustar ancho
        const lines = text.split("\n").map((line) => {
            const trimmed = line.trim();
            if (trimmed.length === 0)
                return "";
            if (trimmed.length <= width) {
                return trimmed;
            }
            // Dividir líneas largas
            const result = [];
            for (let i = 0; i < trimmed.length; i += width) {
                result.push(trimmed.substring(i, i + width));
            }
            return result.join("\n");
        });
        return lines.join("\n");
    }
    /**
     * Imprime a una impresora específica usando comandos del sistema
     * Para Windows: usa el texto convertido para impresora térmica
     * Para Linux/Mac: usa lp o lpr
     */
    static async printToWindowsPrinter(options) {
        try {
            // Detectar si es texto plano (sin etiquetas HTML) o HTML
            const isPlainText = !options.htmlContent.includes('<');
            // Si es texto plano, usarlo directamente. Si es HTML, convertirlo
            const contentToPrint = isPlainText ? options.htmlContent : this.htmlToThermalText(options.htmlContent, options.paperSize);
            console.log('\n🖨️  === WINDOWS PRINTER DEBUG ===');
            console.log('📝 ¿Es texto plano?:', isPlainText);
            console.log('📏 Largo del contenido a imprimir:', contentToPrint.length);
            console.log('🖨️  Primeras 200 chars:', contentToPrint.substring(0, 200));
            console.log('=====================================\n');
            // Crear archivo temporal con el contenido de texto
            const tempDir = os_1.default.tmpdir();
            const tempFile = path_1.default.join(tempDir, `ticket_${Date.now()}.txt`);
            fs_1.default.writeFileSync(tempFile, contentToPrint, "utf-8");
            // Verificar que el archivo fue guardado correctamente
            const stats = fs_1.default.statSync(tempFile);
            console.log('💾 Archivo temporal guardado en:', tempFile);
            console.log('📄 Tamaño del archivo:', stats.size, 'bytes');
            try {
                // Primero, validar que la impresora existe usando PowerShell
                console.log('🔍 Validando impresora:', options.printerName);
                const validateCommand = `powershell -NoProfile -Command "Get-Printer -Name '${options.printerName}' -ErrorAction Stop | Select-Object -ExpandProperty Name"`;
                try {
                    const { stdout } = await execAsync(validateCommand);
                    const printerFound = stdout.trim();
                    console.log('✅ Impresora encontrada:', printerFound);
                }
                catch (validateError) {
                    console.log('⚠️  Impresora no encontrada. Listando impresoras disponibles...');
                    try {
                        const listCommand = `powershell -NoProfile -Command "Get-Printer | Select-Object -ExpandProperty Name"`;
                        const { stdout: printerList } = await execAsync(listCommand);
                        console.log('📋 Impresoras disponibles:');
                        console.log(printerList);
                    }
                    catch (e) {
                        console.log('❌ No se pudo listar impresoras');
                    }
                    throw new Error(`Impresora '${options.printerName}' no encontrada`);
                }
                // Convertir texto a ESC/POS
                const isPlainText = !options.htmlContent.includes('<');
                const contentText = isPlainText ? options.htmlContent : this.htmlToThermalText(options.htmlContent, options.paperSize);
                const escPosBuffer = this.textToEscPos(contentText, options.paperSize);
                // Crear archivo temporal con datos binarios ESC/POS
                const tempDir = os_1.default.tmpdir();
                const tempFile = path_1.default.join(tempDir, `ticket_${Date.now()}.prn`);
                fs_1.default.writeFileSync(tempFile, escPosBuffer);
                const stats = fs_1.default.statSync(tempFile);
                console.log('💾 Archivo ESC/POS guardado:', tempFile);
                console.log('📄 Tamaño:', stats.size, 'bytes');
                // Usar comando print de Windows con archivo binario
                const printCommand = `print /d:"${options.printerName}" "${tempFile}"`;
                console.log('🔄 Enviando a impresora ESC/POS...');
                try {
                    const { stdout, stderr } = await execAsync(printCommand);
                    console.log('✅ Archivo ESC/POS enviado a la impresora');
                    if (stdout)
                        console.log('STDOUT:', stdout);
                    if (stderr)
                        console.log('STDERR:', stderr);
                    setTimeout(() => {
                        try {
                            fs_1.default.unlinkSync(tempFile);
                            console.log('🗑️  Archivo temporal eliminado');
                        }
                        catch (e) { }
                    }, 3000);
                    return `Documento ESC/POS enviado a impresora: ${options.printerName}`;
                }
                catch (directError) {
                    console.log('⚠️  Comando print falló, intentando PowerShell...');
                    const psCommand = `powershell -NoProfile -Command "Get-Content '${tempFile}' -Encoding Byte | Out-Printer -Name '${options.printerName}'"`;
                    try {
                        const { stdout, stderr } = await execAsync(psCommand);
                        console.log('✅ Archivo ESC/POS enviado con PowerShell');
                        if (stdout)
                            console.log('STDOUT:', stdout);
                        if (stderr)
                            console.log('STDERR:', stderr);
                        setTimeout(() => {
                            try {
                                fs_1.default.unlinkSync(tempFile);
                                console.log('🗑️  Archivo temporal eliminado');
                            }
                            catch (e) { }
                        }, 3000);
                        return `Documento ESC/POS impreso en ${options.printerName}`;
                    }
                    catch (psError) {
                        console.log('❌ Ambos métodos fallaron:', psError.message);
                        throw new Error(`No se pudo imprimir: ${psError.message}`);
                    }
                }
            }
            catch (error) {
                throw new Error(`Error en impresión ESC/POS: ${error.message}`);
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
            // Detectar si es texto plano (sin etiquetas HTML) o HTML
            const isPlainText = !options.htmlContent.includes('<');
            // Si es texto plano, usarlo directamente. Si es HTML, convertirlo
            const contentToPrint = isPlainText ? options.htmlContent : this.htmlToThermalText(options.htmlContent, (options.paperSize === "A4" ? "80mm" : options.paperSize));
            // Crear archivo temporal
            const tempDir = os_1.default.tmpdir();
            const tempFile = path_1.default.join(tempDir, `ticket_${Date.now()}.txt`);
            fs_1.default.writeFileSync(tempFile, contentToPrint, "utf-8");
            // Usar lp o lpr
            const isLprAvailable = await execAsync("which lpr").then(() => true).catch(() => false);
            const isLpAvailable = await execAsync("which lp").then(() => true).catch(() => false);
            if (isLprAvailable) {
                await execAsync(`lpr -P "${options.printerName}" "${tempFile}"`);
            }
            else if (isLpAvailable) {
                await execAsync(`lp -d "${options.printerName}" "${tempFile}"`);
            }
            else {
                throw new Error("No se encontraron comandos de impresión (lp o lpr)");
            }
            // Limpiar
            setTimeout(() => {
                try {
                    fs_1.default.unlinkSync(tempFile);
                }
                catch (e) {
                    // Ignorar
                }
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
    static async printDocument(options) {
        try {
            let result;
            if (os_1.default.platform() === "win32") {
                result = await this.printToWindowsPrinter(options);
            }
            else {
                result = await this.printToUnixPrinter(options);
            }
            return { success: true, message: result };
        }
        catch (error) {
            console.error("Error al imprimir:", error);
            return {
                success: false,
                message: error.message || "Error desconocido al imprimir",
            };
        }
    }
}
exports.PrintingService = PrintingService;
exports.default = PrintingService;
