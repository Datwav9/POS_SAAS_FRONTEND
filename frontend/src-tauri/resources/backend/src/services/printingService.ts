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
      const tempDir = os.tmpdir();
      const tempFile = path.join(tempDir, `ticket_${Date.now()}.txt`);
      fs.writeFileSync(tempFile, textContent, "utf-8");

      console.log('💾 Archivo:', tempFile);
      console.log('📏 Tamaño:', fs.statSync(tempFile).size, 'bytes');

      // Paso 3: Enviar a impresora
      console.log('🖨️  Enviando a:', options.printerName);
      const printCmd = `print /d:"${options.printerName}" "${tempFile}"`;

      try {
        const { stdout, stderr } = await execAsync(printCmd);
        console.log('✅ ENVIADO');
        
        setTimeout(() => {
          try { fs.unlinkSync(tempFile); } catch (e) {}
        }, 2000);

        return "OK";
      } catch (err: any) {
        console.log('❌ Error print, limpiando...');
        try { fs.unlinkSync(tempFile); } catch (e) {}
        throw err;
      }
    } catch (error: any) {
      console.error('ERROR IMPRESION:', error.message);
      throw error;
    }
  }
}

export default PrintingService;
