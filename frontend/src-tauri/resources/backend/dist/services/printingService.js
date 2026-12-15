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
const EscPosEncoder = require("esc-pos-encoder");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
class PrintingService {
    static textToEscPos(text, paperSize = "80mm") {
        const encoder = new EscPosEncoder();
        encoder.initialize();
        encoder.newline();
        const width = paperSize === "80mm" ? 80 : 58;
        const lines = text.split('\n');
        for (const line of lines) {
            if (line.trim() === '') {
                encoder.newline();
            }
            else if (line.includes('====') || line.includes('----')) {
                const separator = line.includes('====') ? '=' : '-';
                encoder.line(separator.repeat(Math.min(width, line.length)));
            }
            else {
                const trimmed = line.trim();
                if (trimmed.length <= width) {
                    encoder.line(trimmed);
                }
                else {
                    for (let i = 0; i < trimmed.length; i += width) {
                        encoder.line(trimmed.substring(i, i + width));
                    }
                }
            }
        }
        encoder.newline();
        encoder.newline();
        encoder.newline();
        encoder.cut();
        const result = encoder.encode();
        console.log('✅ Texto convertido a ESC/POS (', result.length, 'bytes)');
        return result;
    }
    static async print(options) {
        let tempFile = null;
        let escPosFile = null;
        try {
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
            console.log('\n' + '='.repeat(80));
            console.log('🖨️  INICIANDO IMPRESIÓN');
            console.log('='.repeat(80));
            console.log('📄 Contenido (primeros 100 chars):', textContent.substring(0, 100));
            console.log('📏 Tamaño total:', textContent.length, 'bytes');
            console.log('🖨️  Impresora:', options.printerName);
            console.log('📋 Papel:', options.paperSize);
            const tempDir = os_1.default.tmpdir();
            tempFile = path_1.default.join(tempDir, `ticket_${Date.now()}.txt`);
            fs_1.default.writeFileSync(tempFile, textContent, "utf-8");
            console.log('💾 Archivo temporal:', tempFile);
            console.log('\n🔍 Validando impresora:', options.printerName);
            try {
                const { stdout } = await execAsync(`powershell -NoProfile -Command "Get-Printer -Name '${options.printerName}' | Select-Object -ExpandProperty Name"`);
                const foundName = stdout.trim();
                console.log('✅ Impresora encontrada:', foundName);
            }
            catch (e) {
                console.log('❌ Impresora NO encontrada');
                throw new Error(`Impresora '${options.printerName}' no encontrada`);
            }
            // Para impresoras térmicas, usar ESC/POS
            const isThermal = options.paperSize === "58mm" || options.paperSize === "80mm";
            if (isThermal) {
                console.log('\n📋 Detectada impresora térmica. Generando ESC/POS...');
                const escPosBuffer = this.textToEscPos(textContent, options.paperSize);
                escPosFile = path_1.default.join(tempDir, `ticket_${Date.now()}.prn`);
                fs_1.default.writeFileSync(escPosFile, escPosBuffer);
                console.log('💾 Archivo ESC/POS guardado:', escPosFile);
                console.log('📏 Tamaño ESC/POS:', escPosBuffer.length, 'bytes');
                console.log('\n🔄 Enviando archivo PRN a impresora via Notepad...');
                // Usar Notepad para imprimir - funciona con archivos binarios
                const notepadCmd = `notepad /p "${escPosFile}"`;
                console.log('📋 Comando:', notepadCmd);
                try {
                    await execAsync(notepadCmd);
                    console.log('✅ Archivo enviado a Notepad para imprimir');
                    console.log('\n✅ IMPRESIÓN COMPLETADA EXITOSAMENTE');
                    console.log('='.repeat(80) + '\n');
                    setTimeout(() => {
                        try {
                            if (tempFile)
                                fs_1.default.unlinkSync(tempFile);
                        }
                        catch (e) { }
                        try {
                            if (escPosFile)
                                fs_1.default.unlinkSync(escPosFile);
                        }
                        catch (e) { }
                    }, 1000);
                    return "OK";
                }
                catch (notepadError) {
                    console.log('⚠️  Notepad falló:', notepadError.message);
                    console.log('   Intentando con Out-Printer como fallback...');
                }
            }
            // Fallback a Out-Printer (si ESC/POS falló o no es térmica)
            console.log('🔄 Enviando a impresora via PowerShell Out-Printer...');
            const psCmd = `powershell -NoProfile -Command "
        try {
          \\$printerName = '${options.printerName.replace(/'/g, "\\'")}' 
          \\$filePath = '${tempFile.replace(/\\/g, '\\\\')}'
          
          \\$content = Get-Content -Path \\$filePath -Raw -Encoding UTF8
          \\$content | Out-Printer -Name \\$printerName -ErrorAction Stop
          
          Write-Host 'Enviado'
        } catch {
          Write-Error \\$_.Exception.Message
          exit 1
        }
      "`;
            const { stdout, stderr } = await execAsync(psCmd, { maxBuffer: 10 * 1024 * 1024 });
            if (stdout)
                console.log('   STDOUT:', stdout.trim());
            if (stderr)
                console.log('   STDERR:', stderr.trim());
            console.log('\n✅ IMPRESIÓN COMPLETADA EXITOSAMENTE');
            console.log('='.repeat(80) + '\n');
            setTimeout(() => {
                try {
                    if (tempFile)
                        fs_1.default.unlinkSync(tempFile);
                }
                catch (e) { }
                try {
                    if (escPosFile)
                        fs_1.default.unlinkSync(escPosFile);
                }
                catch (e) { }
            }, 1000);
            return "OK";
        }
        catch (error) {
            console.error('\n' + '❌'.repeat(40));
            console.error('ERROR EN IMPRESIÓN:', error.message);
            console.error('❌'.repeat(40) + '\n');
            if (tempFile)
                try {
                    fs_1.default.unlinkSync(tempFile);
                }
                catch (e) { }
            if (escPosFile)
                try {
                    fs_1.default.unlinkSync(escPosFile);
                }
                catch (e) { }
            throw error;
        }
    }
}
exports.PrintingService = PrintingService;
exports.default = PrintingService;
