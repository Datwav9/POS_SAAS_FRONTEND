import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import os from "os";
import fs from "fs";

const execAsync = promisify(exec);

interface PrintOptions {
  printerName: string;
  htmlContent: string;
  documentNumber: string;
  paperSize: "58mm" | "80mm" | "A4";
}

export class PrintingService {
  static async print(options: PrintOptions): Promise<string> {
    let tempFile: string | null = null;
    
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
      console.log('📄 Tamaño archivo:', fs.statSync(tempFile).size, 'bytes');

      console.log('\n🔍 Validando impresora:', options.printerName);
      
      try {
        const { stdout } = await execAsync(
          `powershell -NoProfile -Command "Get-Printer -Name '${options.printerName}' | Select-Object -ExpandProperty Name"`
        );
        const foundName = stdout.trim();
        console.log('✅ Impresora encontrada:', foundName);
      } catch (e) {
        console.log('❌ Impresora NO encontrada:', options.printerName);
        throw new Error(`Impresora '${options.printerName}' no encontrada`);
      }

      console.log('\n🔄 Enviando a impresora via PowerShell Out-Printer...');
      
      const psCmd = `powershell -NoProfile -Command "
        try {
          \\$printerName = '${options.printerName.replace(/'/g, "\\'")}' 
          \\$filePath = '${tempFile.replace(/\\/g, '\\\\')}'
          
          Write-Host 'DEBUG: Leyendo archivo de'
          Write-Host \\$filePath
          
          if (-not (Test-Path \\$filePath)) {
            throw 'Archivo no existe: ' + \\$filePath
          }
          
          Write-Host 'DEBUG: Contenido del archivo:'
          \\$content = Get-Content -Path \\$filePath -Raw -Encoding UTF8
          Write-Host \\$content.Length 'bytes leidos'
          
          Write-Host 'DEBUG: Validando impresora'
          \\$printer = Get-Printer -Name \\$printerName -ErrorAction Stop
          Write-Host 'DEBUG: Impresora encontrada:' \\$printer.Name
          
          Write-Host 'DEBUG: Enviando a Out-Printer...'
          \\$content | Out-Printer -Name \\$printerName -ErrorAction Stop
          
          Write-Host 'SUCCESS: Impresion enviada'
        } catch {
          Write-Error \\$_.Exception.Message
          exit 1
        }
      "`;

      console.log('📋 Comando:', psCmd.substring(0, 200) + '...');
      
      const { stdout, stderr } = await execAsync(psCmd, { maxBuffer: 10 * 1024 * 1024 });
      
      console.log('📤 STDOUT completo:');
      console.log(stdout);
      
      if (stderr) {
        console.log('📤 STDERR:');
        console.log(stderr);
      }
      
      console.log('\n✅ IMPRESIÓN COMPLETADA EXITOSAMENTE');
      console.log('='.repeat(80) + '\n');

      setTimeout(() => {
        try { 
          if (tempFile) fs.unlinkSync(tempFile);
        } catch (e) {}
      }, 2000);

      return "OK";
    } catch (error: any) {
      console.error('\n' + '❌'.repeat(40));
      console.error('ERROR EN IMPRESIÓN:', error.message);
      console.error('❌'.repeat(40) + '\n');
      
      if (tempFile) {
        try { fs.unlinkSync(tempFile); } catch (e) {}
      }
      
      throw error;
    }
  }
}

export default PrintingService;
