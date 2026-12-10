import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface TicketItem {
  name: string;
  quantity: number;
  price: number;
}

interface TicketData {
  ticketNumber: string;
  date: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  items: TicketItem[];
  subtotal?: number;
  tax?: number;
  total?: number;
  paymentMethod?: string;
  cashReceived?: number;
  change?: number;
  seller?: string;
  taxRate?: number;
}

const DEFAULT_TAX_RATE = 0.16;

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

  private getTaxRate(ticketData: TicketData): number {
    const taxRate = typeof ticketData.taxRate === 'number'
      ? ticketData.taxRate
      : parseFloat(String(ticketData.taxRate ?? DEFAULT_TAX_RATE));
    return isNaN(taxRate) ? DEFAULT_TAX_RATE : taxRate;
  }

  private getItemBreakdown(item: TicketItem, taxRate: number) {
    const quantity = typeof item.quantity === 'number' ? item.quantity : parseFloat(String(item.quantity || 0));
    const unitPriceWithTax = typeof item.price === 'number' ? item.price : parseFloat(String(item.price || 0));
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

  private getTicketHtml(ticketData: TicketData): string {
    const taxRate = this.getTaxRate(ticketData);
    const breakdowns = (ticketData.items || []).map((item) => this.getItemBreakdown(item, taxRate));
    const subtotal = breakdowns.reduce((sum, item) => sum + item.lineSubtotal, 0);
    const tax = breakdowns.reduce((sum, item) => sum + item.lineTax, 0);
    const total = breakdowns.reduce((sum, item) => sum + item.lineTotal, 0);
    const customerBlock = ticketData.customerName && ticketData.customerName !== 'Mostrador'
      ? `
        <div class="separator">--------------------------------</div>
        <div>Cliente: ${ticketData.customerName}</div>
        ${ticketData.customerPhone ? `<div>Tel: ${ticketData.customerPhone}</div>` : ''}
        ${ticketData.customerEmail ? `<div>Email: ${ticketData.customerEmail}</div>` : ''}
      `
      : '';
    const paymentBlock = ticketData.paymentMethod
      ? `
        <div class="separator">--------------------------------</div>
        <div>Pago: ${ticketData.paymentMethod}</div>
        ${ticketData.cashReceived !== undefined ? `<div>Efectivo: ${this.formatPrice(ticketData.cashReceived)}</div>` : ''}
        ${ticketData.change !== undefined ? `<div>Cambio: ${this.formatPrice(ticketData.change)}</div>` : ''}
      `
      : '';

    const itemsHtml = breakdowns.map((item, index) => `
      <div class="item">
        <div>${ticketData.items[index]?.name || 'Producto'}</div>
        <div>${item.quantity} x ${this.formatPrice(item.unitPriceWithoutTax)} = ${this.formatPrice(item.lineSubtotal)}</div>
        <div>IVA (${(taxRate * 100).toFixed(0)}%): ${this.formatPrice(item.lineTax)}</div>
        <div class="item-total">Total: ${this.formatPrice(item.lineTotal)}</div>
      </div>
    `).join('');

    return `
      <div id="ticket-pdf-content" style="width:280px;max-width:280px;background:#fff;color:#000;font-family:'Courier New','Fira Code',monospace;font-size:11px;line-height:1.4;padding:12px;">
        <div style="text-align:center;">
          <div class="separator">================================</div>
          <div>Ticket: ${ticketData.ticketNumber || 'N/A'}</div>
          <div>Fecha: ${ticketData.date || new Date().toLocaleString()}</div>
          ${ticketData.seller ? `<div>Cajero: ${ticketData.seller}</div>` : ''}
          ${customerBlock}
        </div>
        <div class="separator">--------------------------------</div>
        <div style="font-weight:bold;">PRODUCTO</div>
        <div class="separator">--------------------------------</div>
        ${itemsHtml}
        <div class="separator">--------------------------------</div>
        <div style="text-align:right;">
          <div>Subtotal: ${this.formatPrice(subtotal)}</div>
          <div>IVA Total: ${this.formatPrice(tax)}</div>
          <div style="font-weight:bold;">TOTAL: ${this.formatPrice(total)}</div>
        </div>
        ${paymentBlock}
        <div class="separator" style="text-align:center;">================================</div>
        <div style="text-align:center;font-weight:bold;">¡GRACIAS POR SU COMPRA!</div>
      </div>
    `;
  }

  public async downloadTicketFromElement(element: HTMLElement, fileName: string): Promise<void> {
    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: 'white',
        logging: false,
        useCORS: true,
      });

      const widthInMm = 58;
      const heightInMm = (canvas.height / canvas.width) * widthInMm;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [widthInMm, heightInMm + 5],
      });

      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 0, 0, widthInMm, heightInMm);
      pdf.save(fileName);
    } catch (error) {
      console.error('Error descargando PDF:', error);
      throw error;
    }
  }

  public async downloadTicketFromData(ticketData: TicketData, fileName: string): Promise<void> {
    const wrapper = document.createElement('div');
    wrapper.style.position = 'fixed';
    wrapper.style.left = '-9999px';
    wrapper.style.top = '0';
    wrapper.innerHTML = this.getTicketHtml(ticketData);
    document.body.appendChild(wrapper);

    try {
      const ticketElement = wrapper.querySelector('#ticket-pdf-content') as HTMLElement | null;
      if (!ticketElement) {
        throw new Error('No se pudo generar el contenido del ticket para PDF');
      }
      await this.downloadTicketFromElement(ticketElement, fileName);
    } finally {
      document.body.removeChild(wrapper);
    }
  }
}

export default TicketDownloadService.getInstance();
