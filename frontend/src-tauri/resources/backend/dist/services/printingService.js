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
    static async print(options) {
        try {
            // Paso 1: Limpiar HTML si es necesario
            const isHtml = options.htmlContent.includes('<');
            let textContent = options.htmlContent;
            if (isHtml) {
                textContent = textContent
                    .replace(/<[^>]*>/g, "")
                    .replace(/&nbsp;/g, " ")
                    .replace(/&#39;/g, "'")
                    .replace(/&quot;/g, '"')
                    .replace(/&amp;/g, "&");
            }
            console.log('\n📄 IMPRIMIR - Contenido limpio:', textContent.substring(0, 100));
            // Paso 2: Crear archivo temporal
            const tempDir = os_1.default.tmpdir();
            const tempFile = path_1.default.join(tempDir, `ticket_${Date.now()}.txt`);
            fs_1.default.writeFileSync(tempFile, textContent, "utf-8");
            console.log('💾 Archivo:', tempFile);
            console.log('📏 Tamaño:', fs_1.default.statSync(tempFile).size, 'bytes');
            // Paso 3: Enviar a impresora
            console.log('🖨️  Enviando a:', options.printerName);
            const printCmd = `print /d:"${options.printerName}" "${tempFile}"`;
            try {
                const { stdout, stderr } = await execAsync(printCmd);
                console.log('✅ ENVIADO');
                setTimeout(() => {
                    try {
                        fs_1.default.unlinkSync(tempFile);
                    }
                    catch (e) { }
                }, 2000);
                return "OK";
            }
            catch (err) {
                console.log('❌ Error print, limpiando...');
                try {
                    fs_1.default.unlinkSync(tempFile);
                }
                catch (e) { }
                throw err;
            }
        }
        catch (error) {
            console.error('ERROR IMPRESION:', error.message);
            throw error;
        }
    }
}
exports.PrintingService = PrintingService;
exports.default = PrintingService;
