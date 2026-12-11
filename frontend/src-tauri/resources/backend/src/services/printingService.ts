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
   * Convierte texto a ESC/POS (optimizado para impresoras térmicas de 80mm)
   */
  static textToEscPos(text: string, paperSize: "58mm" | "80mm" = "80mm"): Buffer {
    const encoder = new EscPosEncoder();
    
    // Inicializar impresora
    encoder.initialize();
    encoder.newline();
    
    const width = paperSize === "80mm" ? 80 : 58; // Caracteres por línea
    
    // Procesar líneas de texto
    const lines = text.split('\n');
    
    for (const line of lines) {
      if (line.trim() === '') {
        // Línea vacía
        encoder.newline();
      } else if (line.includes('====') || line.includes('----')) {
        // Línea separadora - ajustar al ancho
        const separator = line.includes('====') ? '=' : '-';
        encoder.line(separator.repeat(width));
      } else if (line.trim().startsWith('$') || line.includes('Total') || line.includes('Subtotal')) {
        // Línea con precio o totales (alinear a la derecha)
        const trimmed = line.trim();
        if (trimmed.length <= width) {
          const padding = ' '.repeat(Math.max(0, width - trimmed.length));
          encoder.align('right').line(padding + trimmed).align('left');
        } else {
          encoder.line(trimmed.substring(0, width));
        }
      } else {
        // Texto normal
        const trimmed = line.trim();
        if (trimmed.length === 0) {
          encoder.newline();
        } else if (trimmed.length <= width) {
          encoder.line(trimmed);
        } else {
          // Dividir líneas largas
          for (let i = 0; i < trimmed.length; i += width) {
            encoder.line(trimmed.substring(i, i + width));
          }
        }
      }
    }
    
    // Alimentar papel y cortar
    encoder.newline();
    encoder.newline();
    encoder.newline();
    encoder.cut();
    
    const result = encoder.encode();
    console.log('✅ Texto convertido a ESC/POS (', result.length, 'bytes) para papel de', paperSize);
    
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
      
      // ⚠️ IMPORTANTE: print /d: devuelve 0 incluso si falla
      // Revisar STDOUT/STDERR para detectar errores
      const output = (stdout + stderr).toLowerCase();
      
      if (output.includes('no se puede inicializar') || 
          output.includes('cannot initialize') ||
          output.includes('error') ||
          output.includes('fallo')) {
        console.log('❌ Error detectado en STDOUT/STDERR:');
        if (stdout) console.log('   STDOUT:', stdout.trim());
        if (stderr) console.log('   STDERR:', stderr.trim());
        return false;
      }
      
      console.log('✅ Comando print ejecutado correctamente');
      if (stdout) console.log('   STDOUT:', stdout.trim());
      if (stderr) console.log('   STDERR:', stderr.trim());
      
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
      
      const psCmd = `powershell -NoProfile -Command "(Get-Content -Path '${tempFile}' -Raw) | Out-Printer -Name '${printerName}'"`;
      console.log('📋 Enviando a impresora via PowerShell...');
      
      const { stdout, stderr } = await execAsync(psCmd);
      
      const output = (stdout + stderr).toLowerCase();
      if (output.includes('error') || output.includes('no existe') || output.includes('cannot find')) {
        console.log('❌ Error detectado:');
        if (stdout) console.log('   STDOUT:', stdout.trim());
        if (stderr) console.log('   STDERR:', stderr.trim());
        return false;
      }
      
      console.log('✅ Impresión enviada via PowerShell');
      if (stdout) console.log('   STDOUT:', stdout.trim());
      
      return true;
    } catch (error: any) {
      console.log('❌ Método 2 falló:', error.message);
      return false;
    }
  }

  /**
   * Intenta imprimir ESC/POS directamente al puerto de la impresora
   * Usa comando 'copy' de Windows que es más confiable para datos binarios
   */
  static async tryEscPosDirect(printerName: string, escPosBuffer: Buffer): Promise<boolean> {
    try {
      console.log('\n🔄 Enviando ESC/POS directamente al puerto de impresora...');
      
      // Guardar buffer a archivo temporal binario
      const tempDir = os.tmpdir();
      const escPosFile = path.join(tempDir, `ticket_${Date.now()}.prn`);
      fs.writeFileSync(escPosFile, escPosBuffer);
      
      console.log('💾 Archivo ESC/POS binario:', escPosFile);
      console.log('📏 Tamaño binario:', escPosBuffer.length, 'bytes');
      
      // Primero, obtener información del puerto
      let portInfo = '';
      try {
        const { stdout } = await execAsync(
          `powershell -NoProfile -Command "Get-Printer -Name '${printerName}' | Select-Object -ExpandProperty PortName"`
        );
        portInfo = stdout.trim();
        console.log('📌 Puerto obtenido:', portInfo);
      } catch (e) {
        console.log('⚠️  No se pudo obtener puerto, intentando COM1 por defecto...');
        portInfo = 'COM1:';
      }
      
      // Usar comando copy /b para enviar datos binarios
      // Este es más confiable que PowerShell para datos binarios
      const copyCmd = `copy /b "${escPosFile}" "${portInfo}"`;
      console.log('📋 Enviando via comando copy /b...');
      
      const { stdout, stderr } = await execAsync(copyCmd);
      
      if (stdout) console.log('   STDOUT:', stdout.trim());
      if (stderr && !stderr.toLowerCase().includes('error')) console.log('   STDERR:', stderr.trim());
      
      console.log('✅ Archivo enviado al puerto');
      
      // Limpiar archivo
      setTimeout(() => {
        try { fs.unlinkSync(escPosFile); } catch (e) {}
      }, 2000);
      
      return true;
    } catch (error: any) {
      console.log('❌ Envío directo falló:', error.message);
      
      // Si falla, intenta fallback a PowerShell Out-Printer
      console.log('   Intentando fallback con PowerShell Out-Printer...');
      return false;
    }
  }

  /**
   * Intenta múltiples puertos COM si el método directo falla
   */
  static async tryMultipleComPorts(escPosBuffer: Buffer): Promise<boolean> {
    const comPorts = ['COM1:', 'COM3:', 'COM4:', 'LPT1:'];
    
    for (const port of comPorts) {
      try {
        console.log(`\n🔄 Intentando puerto ${port}...`);
        
        const tempDir = os.tmpdir();
        const escPosFile = path.join(tempDir, `ticket_${Date.now()}.prn`);
        fs.writeFileSync(escPosFile, escPosBuffer);
        
        const copyCmd = `copy /b "${escPosFile}" "${port}"`;
        const { stdout, stderr } = await execAsync(copyCmd);
        
        console.log(`✅ Éxito en puerto ${port}`);
        
        setTimeout(() => {
          try { fs.unlinkSync(escPosFile); } catch (e) {}
        }, 2000);
        
        return true;
      } catch (error: any) {
        console.log(`❌ Puerto ${port} falló:`, error.message);
      }
    }
    
    console.log('❌ Ningún puerto COM funcionó');
    return false;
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
      
      // Obtener estado detallado
      try {
        const { stdout: statusOutput } = await execAsync(
          `powershell -NoProfile -Command "Get-Printer -Name '${printerName}' | Select-Object PrinterStatus, State"`
        );
        console.log('📊 Estado de impresora:', statusOutput.trim());
      } catch (e) {
        // Ignorar si no se puede obtener estado
      }
      
      return { exists: true, actualName: foundName };
    } catch (error: any) {
      console.log('⚠️  Impresora NO ENCONTRADA. Listando disponibles...');
      
      try {
        const { stdout } = await execAsync(
          `powershell -NoProfile -Command "Get-Printer | Select-Object Name, PrinterStatus | ConvertTo-Json"`
        );
        
        try {
          const printers = JSON.parse(stdout);
          const printersList = Array.isArray(printers) ? printers : [printers];
          
          console.log('📋 Impresoras del sistema:');
          printersList.forEach((p: any) => {
            const status = p.PrinterStatus || 'Desconocido';
            console.log(`   - ${p.Name} (${status})`);
          });
        } catch (parseErr) {
          console.log('📋 Impresoras disponibles:');
          console.log(stdout);
        }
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

      // Para impresoras térmicas (58mm o 80mm), ESC/POS es el mejor método
      const isThermalPrinter = options.paperSize === "58mm" || options.paperSize === "80mm";
      
      if (isThermalPrinter) {
        console.log('\n📋 Detectada impresora térmica. Usando ESC/POS como método principal...');
        const escPosBuffer = this.textToEscPos(textContent, options.paperSize as "58mm" | "80mm");
        
        // Intentar enviar ESC/POS directamente al puerto
        printResult = await this.tryEscPosDirect(options.printerName, escPosBuffer);
        
        // Si falla, intentar múltiples puertos COM
        if (!printResult) {
          console.log('\n🔄 Intentando múltiples puertos COM...');
          printResult = await this.tryMultipleComPorts(escPosBuffer);
        }
      }

      // Si no es térmica o ESC/POS falla, intentar método tradicional
      if (!printResult) {
        // Método 1: print /d: (recomendado pero falla en algunas impresoras)
        printResult = await this.tryPrintCommand(options.printerName, tempFile);
      }

      // Método 2: PowerShell Out-Printer (alternativa a print /d:)
      if (!printResult) {
        printResult = await this.tryPowerShellMethod(options.printerName, tempFile);
      }

      // Método 4: Notepad (último recurso)
      if (!printResult) {
        console.log('\n⚠️  Métodos principales fallaron. Abriendo Notepad para impresión manual...');
        printResult = await this.tryNotePadMethod(options.printerName, tempFile);
      }

      if (!printResult) {
        throw new Error('Todos los métodos de impresión fallaron. La impresora podría estar: desconectada, sin driver, en pausa/error, o sin permisos.');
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
