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
  /**
   * Convierte texto a ESC/POS (último recurso si print /d: falla)
   */
  static textToEscPos(text: string, paperSize: "58mm" | "80mm" = "80mm"): Buffer {
    const encoder = new EscPosEncoder();
    encoder.initialize();
    encoder.newline();
    
    const lines = text.split('\n');
    for (const line of lines) {
      if (line.trim() === '') {
        encoder.newline();
      } else if (line.includes('====')) {
        encoder.line(line);
      } else if (line.trim().startsWith('$')) {
        encoder.align('right').line(line).align('left');
      } else {
        encoder.line(line);
      }
    }
    
    encoder.newline();
    encoder.newline();
    encoder.newline();
    encoder.cut();
    
    const result = encoder.encode();
    console.log('✅ Convertido a ESC/POS (', result.length, 'bytes)');
    return result;
  }

  /**
   * Intenta imprimir usando comando print /d: (Windows)
   */
  static async tryPrintCommand(printerName: string, tempFile: string): Promise<boolean> {
    try {
      console.log('\n🔄 Método 1: Intentando comando print /d:...');
      const printCmd = `print /d:"${printerName}" "${tempFile}"`;
      console.log('📋 Comando:', printCmd);
      
      const { stdout, stderr } = await execAsync(printCmd);
      
      console.log('✅ Comando print ejecutado');
      if (stdout) console.log('   STDOUT:', stdout);
      if (stderr) console.log('   STDERR:', stderr);
      
      return true;
    } catch (error: any) {
      console.log('❌ Método 1 falló:', error.message);
      return false;
    }
  }

  /**
   * Intenta imprimir usando PowerShell Out-Printer
   */
  static async tryPowerShellMethod(printerName: string, tempFile: string): Promise<boolean> {
    try {
      console.log('\n🔄 Método 2: Intentando PowerShell Out-Printer...');
      const psCmd = `powershell -NoProfile -Command "Get-Content -Path '${tempFile}' -Raw | Out-Printer -Name '${printerName}'"`;
      console.log('📋 Comando PowerShell');
      
      const { stdout, stderr } = await execAsync(psCmd);
      
      console.log('✅ PowerShell Out-Printer ejecutado');
      if (stdout) console.log('   STDOUT:', stdout);
      if (stderr) console.log('   STDERR:', stderr);
      
      return true;
    } catch (error: any) {
      console.log('❌ Método 2 falló:', error.message);
      return false;
    }
  }

  /**
   * Intenta imprimir usando Notepad (fallback último)
   */
  static async tryNotePadMethod(printerName: string, tempFile: string): Promise<boolean> {
    try {
      console.log('\n🔄 Método 3: Intentando Notepad Print Dialog...');
      const notepadCmd = `notepad /p "${tempFile}"`;
      
      await execAsync(notepadCmd);
      console.log('✅ Notepad abierto con comando print');
      
      return true;
    } catch (error: any) {
      console.log('❌ Método 3 falló:', error.message);
      return false;
    }
  }

  /**
   * Valida que la impresora existe en el sistema
   */
  static async validatePrinter(printerName: string): Promise<{ exists: boolean; actualName?: string }> {
    try {
      console.log('\n🔍 Validando impresora:', printerName);
      
      const { stdout } = await execAsync(
        `powershell -NoProfile -Command "Get-Printer -Name '${printerName}' | Select-Object -ExpandProperty Name"`
      );
      
      const foundName = stdout.trim();
      console.log('✅ Impresora encontrada:', foundName);
      return { exists: true, actualName: foundName };
    } catch (error: any) {
      console.log('⚠️  Impresora NO ENCONTRADA. Listando disponibles...');
      
      try {
        const { stdout } = await execAsync(
          `powershell -NoProfile -Command "Get-Printer | Select-Object -ExpandProperty Name | ConvertTo-Json"`
        );
        
        const printers = JSON.parse(stdout);
        const printersList = Array.isArray(printers) ? printers : [printers];
        
        console.log('📋 Impresoras del sistema:');
        printersList.forEach((p: string) => console.log('   - ' + p));
      } catch (e) {
        console.log('❌ No se pudo listar impresoras');
      }
      
      return { exists: false };
    }
  }

  static async print(options: PrintOptions): Promise<string> {
    let tempFile: string | null = null;
    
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

      console.log('\n' + '='.repeat(80));
      console.log('🖨️  INICIANDO IMPRESIÓN');
      console.log('='.repeat(80));
      console.log('📄 Contenido (primeros 100 chars):', textContent.substring(0, 100));
      console.log('📏 Tamaño total:', textContent.length, 'bytes');
      console.log('🖨️  Impresora:', options.printerName);
      console.log('📋 Papel:', options.paperSize);

      // Paso 2: Crear archivo temporal
      const tempDir = os.tmpdir();
      tempFile = path.join(tempDir, `ticket_${Date.now()}.txt`);
      fs.writeFileSync(tempFile, textContent, "utf-8");
      console.log('💾 Archivo temporal:', tempFile);
      console.log('📄 Tamaño archivo:', fs.statSync(tempFile).size, 'bytes');

      // Paso 3: Validar que la impresora existe
      const validation = await this.validatePrinter(options.printerName);
      if (!validation.exists) {
        throw new Error(`Impresora '${options.printerName}' no encontrada en el sistema`);
      }

      // Paso 4: Intentar múltiples métodos
      let printResult = false;

      // Método 1: print /d: (recomendado)
      printResult = await this.tryPrintCommand(options.printerName, tempFile);

      // Método 2: PowerShell Out-Printer (si falla método 1)
      if (!printResult) {
        printResult = await this.tryPowerShellMethod(options.printerName, tempFile);
      }

      // Método 3: Notepad (último recurso)
      if (!printResult) {
        printResult = await this.tryNotePadMethod(options.printerName, tempFile);
      }

      // Método 4: ESC/POS si todo falla
      if (!printResult) {
        console.log('\n🔄 Método 4: Intentando ESC/POS...');
        const escPosBuffer = this.textToEscPos(textContent, options.paperSize as "58mm" | "80mm");
        const escPosFile = path.join(tempDir, `ticket_${Date.now()}.prn`);
        fs.writeFileSync(escPosFile, escPosBuffer);
        
        printResult = await this.tryPrintCommand(options.printerName, escPosFile);
        
        if (!printResult) {
          printResult = await this.tryPowerShellMethod(options.printerName, escPosFile);
        }
        
        // Limpiar archivo ESC/POS
        setTimeout(() => {
          try { fs.unlinkSync(escPosFile); } catch (e) {}
        }, 3000);
      }

      if (!printResult) {
        throw new Error('Todos los métodos de impresión fallaron');
      }

      console.log('\n✅ IMPRESIÓN COMPLETADA EXITOSAMENTE');
      console.log('='.repeat(80) + '\n');

      // Limpiar archivo temporal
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
      
      // Limpiar archivos si hay error
      if (tempFile) {
        try { fs.unlinkSync(tempFile); } catch (e) {}
      }
      
      throw error;
    }
  }
}

export default PrintingService;
