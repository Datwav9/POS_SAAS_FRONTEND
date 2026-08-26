import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface TicketConfig {
  logo: string;
  companyName: string;
  companyPhone: string;
  companyEmail: string;
  companyAddress: string;
  showTicketNumber: boolean;
  showDate: boolean;
  showCustomer: boolean;
  showCustomerPhone: boolean;
  showCustomerEmail: boolean;
  showProductCode: boolean;
  showProductDescription: boolean;
  showQuantity: boolean;
  showUnitPrice: boolean;
  showSubtotal: boolean;
  showTaxBreakdown: boolean;
  showTotal: boolean;
  showPaymentMethod: boolean;
  footerNote: string;
  primaryColor: string;
  backgroundColor: string;
}

export class TicketDownloadService {
  private static instance: TicketDownloadService;

  private constructor() {}

  public static getInstance(): TicketDownloadService {
    if (!TicketDownloadService.instance) {
      TicketDownloadService.instance = new TicketDownloadService();
    }
    return TicketDownloadService.instance;
  }

  private formatPrice(price: number | string | undefined): string {
    if (price === undefined || price === null) return '$0.00';
    const num = typeof price === 'string' ? parseFloat(price) : price;
    return isNaN(num) ? '$0.00' : `$${num.toFixed(2)}`;
  }

  private getCustomerName(customerName?: string): string {
    if (!customerName || customerName === 'Mostrador') {
      return 'Mostrador';
    }
    return customerName;
  }

  public async downloadTicketPDF(
    ticketData: any,
    config: TicketConfig,
    fileName: string = `ticket-${ticketData.ticketNumber || 'venta'}.pdf`
  ): Promise<void> {
    try {
      // Crear elemento temporal para renderizar el ticket
      const tempContainer = document.createElement('div');
      tempContainer.style.position = 'absolute';
      tempContainer.style.left = '-9999px';
      tempContainer.style.width = '280px';
      tempContainer.style.backgroundColor = config?.backgroundColor || 'white';
      tempContainer.style.fontFamily = "'Courier New', 'Fira Code', monospace";

      // Calcular totales
      const subtotal = typeof ticketData.subtotal === 'number' ? ticketData.subtotal : parseFloat(ticketData.subtotal || 0);
      const tax = typeof ticketData.tax === 'number' ? ticketData.tax : parseFloat(ticketData.tax || 0);
      const total = typeof ticketData.total === 'number' ? ticketData.total : parseFloat(ticketData.total || 0);
      const cashReceived = ticketData.cashReceived ? (typeof ticketData.cashReceived === 'number' ? ticketData.cashReceived : parseFloat(ticketData.cashReceived)) : undefined;
      const change = ticketData.change ? (typeof ticketData.change === 'number' ? ticketData.change : parseFloat(ticketData.change)) : undefined;

      const separator = '='.repeat(32);
      const dashSeparator = '-'.repeat(32);

      // Construir HTML del ticket
      let ticketHTML = `
        <div style="
          width: 280px;
          background-color: ${config?.backgroundColor || 'white'};
          color: ${config?.primaryColor || 'black'};
          font-family: 'Courier New', 'Fira Code', monospace;
          font-size: 11px;
          line-height: 1.4;
          padding: 12px;
          box-sizing: border-box;
        ">
          <div style="text-align: center;">
      `;

      // Logo
      if (config?.logo) {
        ticketHTML += `
          <div style="margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid #e2e8f0;">
            <img src="${config.logo}" alt="Logo" style="height: 40px; object-fit: contain; max-width: 100%;" />
          </div>
        `;
      }

      // Datos de la Empresa
      if (config?.companyName) {
        ticketHTML += `<div style="font-weight: bold; font-size: 12px; margin-bottom: 4px;">${config.companyName}</div>`;
      }
      if (config?.companyPhone) {
        ticketHTML += `<div style="font-size: 10px;">${config.companyPhone}</div>`;
      }
      if (config?.companyEmail) {
        ticketHTML += `<div style="font-size: 10px;">${config.companyEmail}</div>`;
      }
      if (config?.companyAddress) {
        ticketHTML += `<div style="font-size: 10px; margin-bottom: 4px;">${config.companyAddress}</div>`;
      }

      if (config?.companyName || config?.companyPhone || config?.companyEmail || config?.companyAddress) {
        ticketHTML += `<div style="font-size: 10px; margin: 4px 0;">${separator}</div>`;
      }

      // Número de Ticket
      if (config?.showTicketNumber) {
        ticketHTML += `<div style="font-size: 10px;">Ticket: ${ticketData.ticketNumber || 'N/A'}</div>`;
      }

      // Fecha
      if (config?.showDate) {
        ticketHTML += `<div style="font-size: 10px;">Fecha: ${ticketData.date || new Date().toLocaleString()}</div>`;
      }

      // Cajero
      ticketHTML += `<div style="font-size: 10px;">Cajero: ${ticketData.seller || 'N/A'}</div>`;

      // Cliente
      if (config?.showCustomer && this.getCustomerName(ticketData.customerName) !== 'Mostrador') {
        ticketHTML += `<div style="font-size: 10px; margin: 4px 0;">${dashSeparator}</div>`;
        ticketHTML += `<div style="font-size: 10px;">Cliente: ${this.getCustomerName(ticketData.customerName)}</div>`;
        if (config?.showCustomerPhone && ticketData.customerPhone) {
          ticketHTML += `<div style="font-size: 10px;">Tel: ${ticketData.customerPhone}</div>`;
        }
        if (config?.showCustomerEmail && ticketData.customerEmail) {
          ticketHTML += `<div style="font-size: 10px;">Email: ${ticketData.customerEmail}</div>`;
        }
      }

      ticketHTML += `</div>`;

      // Items
      ticketHTML += `
        <div style="border-top: 1px dashed #ccc; margin: 8px 0; padding-top: 8px;">
          <div style="font-size: 10px;">
            <div style="display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 4px;">
              <span>PRODUCTO</span>
              <span>TOTAL</span>
            </div>
            <div style="margin: 4px 0; font-size: 10px;">${dashSeparator}</div>
      `;

      if (ticketData.items && Array.isArray(ticketData.items)) {
        for (const item of ticketData.items) {
          const itemPrice = typeof item.price === 'number' ? item.price : parseFloat(item.price || 0);
          const itemTotal = typeof item.total === 'number' ? item.total : parseFloat(item.total || 0);
          const itemQuantity = typeof item.quantity === 'number' ? item.quantity : parseInt(item.quantity || 0);

          // Descripción del Producto
          if (config?.showProductDescription) {
            ticketHTML += `
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span>${item.name || 'Producto'}</span>
                ${config?.showSubtotal ? `<span>${this.formatPrice(itemTotal)}</span>` : ''}
              </div>
            `;
          }

          // Cantidad y Precio Unitario
          if (config?.showQuantity || config?.showUnitPrice) {
            ticketHTML += `
              <div style="color: #666; font-size: 9px;">
                ${config?.showQuantity ? `${itemQuantity} x ` : ''}
                ${config?.showUnitPrice ? this.formatPrice(itemPrice) : ''}
              </div>
            `;
          }
        }
      }

      ticketHTML += `</div></div>`;

      // Totales
      ticketHTML += `
        <div style="border-top: 1px dashed #ccc; margin: 8px 0; padding-top: 8px; text-align: right; font-size: 10px;">
      `;

      if (config?.showSubtotal) {
        ticketHTML += `<div>Subtotal: ${this.formatPrice(subtotal)}</div>`;
      }
      if (config?.showTaxBreakdown) {
        ticketHTML += `<div>IVA 16%: ${this.formatPrice(tax)}</div>`;
      }
      if (config?.showTotal) {
        ticketHTML += `<div style="font-weight: bold; font-size: 11px;">TOTAL: ${this.formatPrice(total)}</div>`;
      }

      // Método de Pago
      if (config?.showPaymentMethod) {
        ticketHTML += `
          <div style="border-top: 1px dashed #ccc; margin: 4px 0; padding-top: 4px;">
            <div>Pago: ${ticketData.paymentMethod || 'EFECTIVO'}</div>
        `;
        if (cashReceived !== undefined && !isNaN(cashReceived)) {
          ticketHTML += `
            <div>Efectivo: ${this.formatPrice(cashReceived)}</div>
            <div>Cambio: ${this.formatPrice(change)}</div>
          `;
        }
        ticketHTML += `</div>`;
      }

      ticketHTML += `</div>`;

      // Nota al Pie
      if (config?.footerNote) {
        ticketHTML += `
          <div style="border-top: 1px dashed #ccc; margin: 8px 0; padding-top: 8px; text-align: center; font-size: 10px;">
            <p>${config.footerNote}</p>
          </div>
        `;
      }

      // Cierre
      ticketHTML += `
        <div style="border-top: 1px dashed #ccc; margin: 8px 0; padding-top: 8px; text-align: center; font-size: 10px;">
          <div style="font-weight: bold;">¡GRACIAS POR SU COMPRA!</div>
          <div style="margin: 4px 0;">${separator}</div>
        </div>
      `;

      ticketHTML += `</div>`;

      tempContainer.innerHTML = ticketHTML;
      document.body.appendChild(tempContainer);

      // Convertir a canvas
      const canvas = await html2canvas(tempContainer, {
        scale: 2,
        backgroundColor: config?.backgroundColor || 'white',
        logging: false,
      });

      document.body.removeChild(tempContainer);

      // Crear PDF (58mm = 206px a 96 DPI)
      const widthInMm = 58;
      const heightInMm = (canvas.height / canvas.width) * widthInMm;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [widthInMm, heightInMm + 10],
      });

      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 0, 0, widthInMm, heightInMm);

      pdf.save(fileName);
    } catch (error) {
      console.error('Error descargando PDF:', error);
      throw error;
    }
  }
}

export default TicketDownloadService.getInstance();
