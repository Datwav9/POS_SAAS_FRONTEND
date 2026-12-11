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
        
        // Obtener puerto de la impresora
        try {
          const { stdout: portOutput } = await execAsync(
            `powershell -NoProfile -Command "Get-Printer -Name '${options.printerName}' | Select-Object -ExpandProperty PortName"`
          );
          
          const port = portOutput.trim();
          console.log('\n📌 Puerto detectado:', port);
          
      // Intentar enviar ESC/POS binario directamente via PowerShell
      console.log('\n🔄 Enviando ESC/POS binario via PowerShell...');
      
      // Convertir buffer a string hexadecimal para pasar por PowerShell
      const hexString = escPosBuffer.toString('hex').toUpperCase();
      console.log('📋 ESC/POS en hex (primeros 100 chars):', hexString.substring(0, 100));
      
      const psCmd = `powershell -NoProfile -Command "
        try {
          \\$port = '${port}'
          \\$hexData = '${hexString}'
          
          # Convertir hex a bytes
          \\$bytes = @()
          for (\\$i = 0; \\$i -lt \\$hexData.Length; \\$i += 2) {
            \\$bytes += [byte]::Parse(\\$hexData.Substring(\\$i, 2), 'HexNumber')
          }
          
          Write-Host 'DEBUG: Convertidos' \\$bytes.Count 'bytes desde hex'
          
          # Intentar escribir al puerto
          \\$stream = [System.IO.File]::OpenWrite('\\\\\\\\.\\\\\${port}')
          \\$stream.Write(\\$bytes, 0, \\$bytes.Count)
          \\$stream.Flush()
          \\$stream.Close()
          
          Write-Host 'SUCCESS: Bytes enviados al puerto'
        } catch {
          Write-Error \\$_.Exception.Message
          exit 1
        }
      "`;

      console.log('🔄 Ejecutando comando PowerShell...');
      
      try {
        const { stdout: psOutput, stderr: psError } = await execAsync(psCmd, { maxBuffer: 10 * 1024 * 1024, timeout: 10000 });
        
        console.log('📤 STDOUT:', psOutput.trim());
        if (psError) console.log('📤 STDERR:', psError.trim());
        
        if (psOutput.includes('SUCCESS') || psOutput.includes('enviados')) {
          console.log('\n✅ IMPRESIÓN COMPLETADA EXITOSAMENTE');
          console.log('='.repeat(80) + '\n');
          
          setTimeout(() => {
            try { if (tempFile) fs.unlinkSync(tempFile); } catch (e) {}
            try { if (escPosFile) fs.unlinkSync(escPosFile); } catch (e) {}
          }, 1000);
          
          return "OK";
        } else {
          console.log('⚠️  PowerShell no reportó éxito, intentando método alternativo...');
        }
      } catch (psError: any) {
        console.log('⚠️  PowerShell falló:', psError.message);
      }
        } catch (portError) {
          console.log('⚠️  No se pudo obtener puerto, usando Out-Printer...');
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
