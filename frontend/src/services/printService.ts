import EscPosEncoder from 'esc-pos-encoder';

declare global {
  interface USBDevice {
    productName: string;
    manufacturerName: string;
    open(): Promise<void>;
    close(): Promise<void>;
    selectConfiguration(configurationNumber: number): Promise<void>;
    claimInterface(interfaceNumber: number): Promise<void>;
    releaseInterface(interfaceNumber: number): Promise<void>;
    reset(): Promise<void>;
    transferOut(endpointNumber: number, data: BufferSource): Promise<USBOutTransferResult>;
    configuration: USBConfiguration | null;
  }

  interface USBConfiguration {
    interfaces: USBInterface[];
  }

  interface USBInterface {
    alternate: USBAlternateInterface;
  }

  interface USBAlternateInterface {
    endpoints: USBEndpoint[];
  }

  interface USBEndpoint {
    endpointNumber: number;
    direction: 'in' | 'out';
  }

  interface USBOutTransferResult {
    bytesWritten: number;
    status: string;
  }

  interface Navigator {
    usb: {
      requestDevice(options: { filters: USBDeviceFilter[] }): Promise<USBDevice>;
      getDevices(): Promise<USBDevice[]>;
    };
  }

  interface USBDeviceFilter {
    classCode?: number;
    vendorId?: number;
    productId?: number;
  }
}

interface TicketData {
  ticketNumber: string;
  date: string;
  customerName: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    total: number;
  }>;
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: string;
  cashReceived?: number;
  change?: number;
  seller: string;
  taxRate?: number;
}

const DEFAULT_TAX_RATE = 0.16;

export class PrintService {
  private static instance: PrintService;
  private device: USBDevice | null = null;
  private isConnected: boolean = false;

  private constructor() {}

  public static getInstance(): PrintService {
    if (!PrintService.instance) {
      PrintService.instance = new PrintService();
    }
    return PrintService.instance;
  }

private formatPrice(price: number | string | undefined): string {
  if (price === undefined || price === null) return '$0.00';
  const num = typeof price === 'string' ? parseFloat(price) : price;
  if (isNaN(num)) return '$0.00';
  return `$${num.toFixed(2)}`;
}

  private getPaymentMethodText(method: string): string {
    const methods: { [key: string]: string } = {
      cash: 'EFECTIVO',
      card: 'TARJETA',
      transfer: 'TRANSFERENCIA',
      credit: 'CRÉDITO'
    };
    return methods[method] || method;
  }

  private getTaxRate(ticketData: TicketData): number {
    const taxRate = typeof ticketData.taxRate === 'number' ? ticketData.taxRate : DEFAULT_TAX_RATE;
    return isNaN(taxRate) ? DEFAULT_TAX_RATE : taxRate;
  }

  private getItemBreakdown(item: TicketData['items'][number], taxRate: number) {
    const quantity = typeof item.quantity === 'number' ? item.quantity : parseFloat(item.quantity as any);
    const unitPriceWithTax = typeof item.price === 'number' ? item.price : parseFloat(item.price as any);
    const unitPriceWithoutTax = unitPriceWithTax / (1 + taxRate);
    const lineSubtotal = unitPriceWithoutTax * quantity;
    const lineTax = lineSubtotal * taxRate;
    const lineTotal = lineSubtotal + lineTax;

    return {
      quantity: isNaN(quantity) ? 0 : quantity,
      unitPriceWithoutTax: isNaN(unitPriceWithoutTax) ? 0 : unitPriceWithoutTax,
      lineSubtotal: isNaN(lineSubtotal) ? 0 : lineSubtotal,
      lineTax: isNaN(lineTax) ? 0 : lineTax,
      lineTotal: isNaN(lineTotal) ? 0 : lineTotal,
    };
  }

  public isWebUSBSupported(): boolean {
    return 'usb' in navigator;
  }

  public async getAuthorizedDevices(): Promise<USBDevice[]> {
    try {
      if (!this.isWebUSBSupported()) return [];
      return await navigator.usb.getDevices();
    } catch (error) {
      console.error('Error al obtener dispositivos:', error);
      return [];
    }
  }

  public async connectPrinter(): Promise<boolean> {
    try {
      if (!this.isWebUSBSupported()) {
        const message = 'WebUSB no es soportado. Usa Chrome, Edge o Brave en localhost/HTTPS.';
        console.error(message);
        alert('⚠️ ' + message);
        return false;
      }

      const existingDevices = await this.getAuthorizedDevices();
      if (existingDevices.length > 0) {
        console.log('Dispositivos ya autorizados:', existingDevices.length);
        this.device = existingDevices[0];
      } else {
        console.log('Solicitando permisos para impresora...');
        this.device = await navigator.usb.requestDevice({
          filters: [
            { classCode: 7 },
          ]
        });
      }

      if (!this.device) {
        console.error('No se seleccionó ninguna impresora');
        return false;
      }

      console.log('Impresora seleccionada:', this.device.productName || 'Desconocida');

      await this.device.open();
      console.log('✅ Dispositivo abierto');
      
      if (this.device.configuration === null) {
        await this.device.selectConfiguration(1);
        console.log('✅ Configuración seleccionada');
      }
      
      await this.device.claimInterface(0);
      console.log('✅ Interfaz reclamada');
      
      this.isConnected = true;
      console.log('🎉 Impresora conectada exitosamente');
      return true;
      
    } catch (error) {
      console.error('Error al conectar:', error);
      this.isConnected = false;
      this.device = null;
      
      if (error instanceof Error) {
        let message = '';
        if (error.message.includes('Access denied')) {
          message = '❌ Acceso denegado. Asegúrate de:\n1. Usar localhost o HTTPS\n2. Permitir el acceso en el diálogo\n3. La impresora está conectada\n4. Cerrar otros programas que usen la impresora';
        } else if (error.message.includes('NotFoundError')) {
          message = '❌ No se encontró la impresora. Verifica que esté conectada.';
        } else {
          message = `Error: ${error.message}`;
        }
        alert(message);
      }
      return false;
    }
  }

  public async disconnectPrinter(): Promise<void> {
    try {
      if (this.device) {
        await this.device.close();
        this.device = null;
        this.isConnected = false;
        console.log('Impresora desconectada');
      }
    } catch (error) {
      console.error('Error al desconectar:', error);
    }
  }

  private async sendToPrinter(data: Uint8Array): Promise<void> {
    try {
      if (!this.isConnected || !this.device) {
        const connected = await this.connectPrinter();
        if (!connected) {
          throw new Error('No se pudo conectar a la impresora');
        }
      }

      if (!this.device) {
        throw new Error('Dispositivo no disponible');
      }

      try {
        await this.device.claimInterface(0);
      } catch (e) {
        console.log('Interfaz ya reclamada');
      }

      const interface_ = this.device.configuration?.interfaces[0];
      const endpoint = interface_?.alternate?.endpoints?.find(
        e => e.direction === 'out'
      );

      if (!endpoint) {
        throw new Error('No se encontró endpoint de salida');
      }

      // Convertir Uint8Array a ArrayBuffer de forma simple
      const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
      
      const result = await this.device.transferOut(endpoint.endpointNumber, buffer);
      console.log('✅ Datos enviados:', result.bytesWritten, 'bytes');
      
    } catch (error) {
      console.error('Error al enviar:', error);
      this.isConnected = false;
      this.device = null;
      throw error;
    }
  }

public async printTicket(ticketData: TicketData): Promise<void> {
  try {
    const encoder = new EscPosEncoder();
    const taxRate = this.getTaxRate(ticketData);
    const itemBreakdowns = ticketData.items.map(item => this.getItemBreakdown(item, taxRate));
    const subtotal = itemBreakdowns.reduce((sum, item) => sum + item.lineSubtotal, 0);
    const tax = itemBreakdowns.reduce((sum, item) => sum + item.lineTax, 0);
    const total = itemBreakdowns.reduce((sum, item) => sum + item.lineTotal, 0);
    
    encoder.initialize();
    
    encoder
      .align('center')
      .newline()
      .text('================================')
      .newline()
      .bold(true)
      .text('TIENDA POS SYSTEM')
      .bold(false)
      .newline()
      .text('================================')
      .newline()
      .text(`Ticket: ${ticketData.ticketNumber}`)
      .newline()
      .text(`Fecha: ${ticketData.date}`)
      .newline()
      .text(`Cajero: ${ticketData.seller.substring(0, 20)}`)
      .newline();
    
    if (ticketData.customerName && ticketData.customerName !== 'Mostrador') {
      encoder
        .text('--------------------------------')
        .newline()
        .text(`Cliente: ${ticketData.customerName.substring(0, 25)}`)
        .newline();
    }
    
    encoder
      .newline()
      .text('================================')
      .newline()
      .bold(true)
      .align('left')
      .text('PRODUCTO')
      .bold(false)
      .newline()
      .text('--------------------------------');
     
    for (let index = 0; index < ticketData.items.length; index += 1) {
      const item = ticketData.items[index];
      const { quantity, unitPriceWithoutTax, lineSubtotal, lineTax, lineTotal } = itemBreakdowns[index];
      const name = item.name.length > 20 ? item.name.substring(0, 17) + '...' : item.name;
      encoder
        .newline()
        .align('left')
        .text(name)
        .newline()
        .text(`  ${quantity} x ${this.formatPrice(unitPriceWithoutTax)} =`)
        .newline()
        .text(`  ${this.formatPrice(lineSubtotal)}`)
        .newline()
        .text(`  IVA ${(taxRate * 100).toFixed(0)}%: ${this.formatPrice(lineTax)}`)
        .newline()
        .text(`  Total: ${this.formatPrice(lineTotal)}`)
        .newline();
    }
    
    encoder
      .newline()
      .text('================================')
      .newline()
      .align('right')
      .text(`Subtotal: ${this.formatPrice(subtotal)}`)
      .newline()
      .text(`IVA Total: ${this.formatPrice(tax)}`)
      .newline()
      .bold(true)
      .text(`TOTAL:    ${this.formatPrice(total)}`)
      .bold(false)
      .newline()
      .text('================================');
    
    encoder
      .newline()
      .align('left')
      .text(`Pago: ${this.getPaymentMethodText(ticketData.paymentMethod)}`)
      .newline();
    
    if (ticketData.cashReceived !== undefined && ticketData.change !== undefined) {
      const cashReceived = typeof ticketData.cashReceived === 'number' ? ticketData.cashReceived : parseFloat(ticketData.cashReceived as any);
      const change = typeof ticketData.change === 'number' ? ticketData.change : parseFloat(ticketData.change as any);
      encoder
        .text(`Efectivo: ${this.formatPrice(cashReceived)}`)
        .newline()
        .text(`Cambio:   ${this.formatPrice(change)}`)
        .newline();
    }
    
    encoder
      .newline()
      .align('center')
      .text('¡GRACIAS POR SU COMPRA!')
      .newline()
      .text('================================')
      .newline()
      .text('www.tienda.com')
      .newline()
      .text('Tel: 55-XXXX-XXXX')
      .newline()
      .text('================================')
      .newline()
      .newline()
      .newline();
    
    encoder.cut('full');
    
    const data = encoder.encode();
    await this.sendToPrinter(data);
    
    console.log('✅ Ticket impreso correctamente');
    
  } catch (error) {
    console.error('Error al imprimir:', error);
    throw error;
  }
}

  public async printTest(): Promise<void> {
    const testTicket: TicketData = {
      ticketNumber: 'TEST-001',
      date: new Date().toLocaleString(),
      customerName: 'Cliente de Prueba',
      items: [
        { name: 'Producto prueba 1', quantity: 2, price: 100, total: 200 },
        { name: 'Producto prueba 2', quantity: 1, price: 150, total: 150 },
      ],
      subtotal: 350,
      tax: 56,
      total: 406,
      paymentMethod: 'cash',
      cashReceived: 500,
      change: 94,
      seller: 'Admin',
    };

    await this.printTicket(testTicket);
  }

  public isPrinterConnected(): boolean {
    return this.isConnected && this.device !== null;
  }
}

export default PrintService.getInstance();

/**
 * Interface para opciones de impresión a impresoras gestionadas
 */
export interface PrinterOptions {
  id: string;
  name: string;
  deviceName: string;
  isDefault: boolean;
  paperSize: "58mm" | "80mm" | "A4";
}

/**
 * Función para imprimir a impresoras gestionadas (Windows, Network)
 */
export const printToPrinterAPI = async (
  printerDeviceName: string,
  htmlContent: string,
  documentNumber: string,
  paperSize: "58mm" | "80mm" | "A4" = "80mm"
): Promise<{ success: boolean; message: string }> => {
  try {
    // DEBUG: Log lo que se está enviando
    console.log('=== PRINT DEBUG ===');
    console.log('📄 Contenido enviado (primeros 200 chars):', htmlContent.substring(0, 200));
    console.log('📏 Largo total del contenido:', htmlContent.length);
    console.log('✅ ¿Tiene HTML tags?:', htmlContent.includes('<'));
    console.log('🖨️  Impresora:', printerDeviceName);
    console.log('==================');
    
    // Asegurar que la URL sea correcta en diferentes contextos
    const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:3000';
    const url = `${baseUrl}/api/print/document`;
    
    console.log('📤 Enviando a:', url);
    
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        printerName: printerDeviceName,
        htmlContent,
        documentNumber,
        paperSize,
      }),
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', response.headers.get('content-type'));

    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      let error: any;
      
      if (contentType && contentType.includes('application/json')) {
        error = await response.json();
      } else {
        const text = await response.text();
        console.error('Response text:', text.substring(0, 200));
        error = { message: `HTTP ${response.status}: ${text.substring(0, 100)}` };
      }
      
      throw new Error(error.message || `Error HTTP ${response.status}`);
    }

    const result = await response.json();
    return { success: true, message: result.message };
  } catch (error: any) {
    console.error("Error en printToPrinterAPI:", error);
    return { success: false, message: error.message };
  }
};

/**
 * Imprime a una impresora específica (maneja USB o managed printers)
 */
export const printToSelectedPrinter = async (
  printer: PrinterOptions,
  htmlContent: string,
  documentNumber: string
): Promise<{ success: boolean; message: string }> => {
  // Para impresoras A4 normales, usar window.print()
  if (printer.paperSize === "A4") {
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      setTimeout(() => printWindow.print(), 500);
      return { success: true, message: "Impresión iniciada" };
    }
  }

  // Para impresoras térmicas (58mm o 80mm), usar API
  return await printToPrinterAPI(printer.deviceName, htmlContent, documentNumber, printer.paperSize);
};
