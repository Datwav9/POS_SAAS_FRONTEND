import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import os from "os";
import fs from "fs";
import EscPosEncoder = require("esc-pos-encoder");

const execAsync = promisify(exec);

interface PrintOptions {
  printerName: string;
  htmlContent: string;
  documentNumber: string;
  paperSize: "58mm" | "80mm" | "A4";
}

export class PrintingService {
  static textToEscPos(text: string, paperSize: "58mm" | "80mm" = "80mm"): Buffer {
    const encoder = new EscPosEncoder();
    
    encoder.initialize();
    encoder.newline();
    
    const width = paperSize === "80mm" ? 80 : 58;
    const lines = text.split('\n');
    
    for (const line of lines) {
      if (line.trim() === '') {
        encoder.newline();
      } else if (line.includes('====') || line.includes('----')) {
        const separator = line.includes('====') ? '=' : '-';
        encoder.line(separator.repeat(Math.min(width, line.length)));
      } else {
        const trimmed = line.trim();
        if (trimmed.length <= width) {
          encoder.line(trimmed);
        } else {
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

  static async print(options: PrintOptions): Promise<string> {
    let tempFile: string | null = null;
    let escPosFile: string | null = null;
    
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

      const tempDir = os.tmpdir();
      tempFile = path.join(tempDir, `ticket_${Date.now()}.txt`);
      fs.writeFileSync(tempFile, textContent, "utf-8");
      console.log('💾 Archivo temporal:', tempFile);

      console.log('\n🔍 Validando impresora:', options.printerName);
      
      try {
        const { stdout } = await execAsync(
          `powershell -NoProfile -Command "Get-Printer -Name '${options.printerName}' | Select-Object -ExpandProperty Name"`
        );
        const foundName = stdout.trim();
        console.log('✅ Impresora encontrada:', foundName);
      } catch (e) {
        console.log('❌ Impresora NO encontrada');
        throw new Error(`Impresora '${options.printerName}' no encontrada`);
      }

      // Para impresoras térmicas, usar ESC/POS
      const isThermal = options.paperSize === "58mm" || options.paperSize === "80mm";
      
      if (isThermal) {
        console.log('\n📋 Detectada impresora térmica. Generando ESC/POS...');
        const escPosBuffer = this.textToEscPos(textContent, options.paperSize as "58mm" | "80mm");
        
        escPosFile = path.join(tempDir, `ticket_${Date.now()}.prn`);
        fs.writeFileSync(escPosFile, escPosBuffer);
        console.log('💾 Archivo ESC/POS guardado:', escPosFile);
        console.log('📏 Tamaño ESC/POS:', escPosBuffer.length, 'bytes');
        
        console.log('\n🔄 Enviando archivo PRN binario a Out-Printer...');
        
        // Leer archivo binario y pasarlo a Out-Printer usando Get-Content
        // This should work because Out-Printer reads the raw bytes from Get-Content
        const psCmd = `powershell -NoProfile -Command "
      try {
        \\$printerName = '${options.printerName.replace(/'/g, "\\'")}' 
        \\$filePath = '${escPosFile.replace(/\\/g, '\\\\')}'
            
        Write-Host 'DEBUG: Leyendo archivo PRN'
        # Read as bytes, then convert to string for Out-Printer
        # This preserves the binary content
        [byte[]]\\$bytes = [System.IO.File]::ReadAllBytes(\\$filePath)
        Write-Host 'DEBUG: Leidos' \\$bytes.Count 'bytes'
            
        # Convert bytes to string (preserves binary data as text)
        \\$text = [System.Text.Encoding]::Latin1.GetString(\\$bytes)
            
        Write-Host 'DEBUG: Enviando' \\$text.Length 'caracteres a Out-Printer'
        \\$text | Out-Printer -Name \\$printerName -ErrorAction Stop
            
        Write-Host 'SUCCESS: Archivo enviado'
      } catch {
        Write-Error \\$_.Exception.Message
        exit 1
      }
        "`;

        console.log('🔄 Ejecutando PowerShell...');
        
        try {
      const { stdout: psOutput, stderr: psError } = await execAsync(psCmd, { maxBuffer: 10 * 1024 * 1024, timeout: 15000 });
          
      console.log('📤 STDOUT:');
      console.log(psOutput);
          
      if (psError) {
        console.log('📤 STDERR:');
        console.log(psError);
      }
          
      console.log('\n✅ IMPRESIÓN COMPLETADA EXITOSAMENTE');
      console.log('='.repeat(80) + '\n');
          
      setTimeout(() => {
        try { if (tempFile) fs.unlinkSync(tempFile); } catch (e) {}
        try { if (escPosFile) fs.unlinkSync(escPosFile); } catch (e) {}
      }, 1000);
          
      return "OK";
        } catch (psError: any) {
      console.log('⚠️  PowerShell falló:', psError.message);
      console.log('   Intentando con Out-Printer de archivo PRN directamente...');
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
      
      if (stdout) console.log('   STDOUT:', stdout.trim());
      if (stderr) console.log('   STDERR:', stderr.trim());
      
      console.log('\n✅ IMPRESIÓN COMPLETADA EXITOSAMENTE');
      console.log('='.repeat(80) + '\n');

      setTimeout(() => {
        try { if (tempFile) fs.unlinkSync(tempFile); } catch (e) {}
        try { if (escPosFile) fs.unlinkSync(escPosFile); } catch (e) {}
      }, 1000);

      return "OK";
    } catch (error: any) {
      console.error('\n' + '❌'.repeat(40));
      console.error('ERROR EN IMPRESIÓN:', error.message);
      console.error('❌'.repeat(40) + '\n');
      
      if (tempFile) try { fs.unlinkSync(tempFile); } catch (e) {}
      if (escPosFile) try { fs.unlinkSync(escPosFile); } catch (e) {}
      
      throw error;
    }
  }
}

export default PrintingService;
