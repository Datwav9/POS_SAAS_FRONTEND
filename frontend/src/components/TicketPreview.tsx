import React, { useState, useEffect } from 'react';
import { Download, Printer, AlertCircle } from 'lucide-react';
import api from '../services/api';
import ticketDownloadService from '../services/ticketDownloadService';
import toast from 'react-hot-toast';
import PrintService, { printToPrinterAPI } from '../services/printService';

interface TicketConfig {
  logo: string;
  companyName: string;
  companyPhone: string;
  companyEmail: string;
  companyAddress: string;
  companyRfc: string;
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
  taxRate?: number | string;
}

interface PrinterDevice {
  id: string;
  name: string;
  deviceName: string;
  isDefault: boolean;
  paperSize: string;
}

interface TicketPreviewProps {
  ticketData: any;
  onPrint: () => void;
  onClose: () => void;
}

const DEFAULT_TAX_RATE = 0.16;

const TicketPreview: React.FC<TicketPreviewProps> = ({ ticketData, onPrint, onClose }) => {
  const [config, setConfig] = useState<TicketConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [printers, setPrinters] = useState<PrinterDevice[]>([]);
  const [selectedPrinter, setSelectedPrinter] = useState<PrinterDevice | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  // Cargar configuración del ticket y impresoras
  useEffect(() => {
    const loadConfig = async () => {
      try {
        const [ticketResponse, printersResponse] = await Promise.all([
          api.get('/ticket-config'),
          api.get('/printers')
        ]);
        setConfig(ticketResponse.data);
        setPrinters(printersResponse.data || []);
        
        // Seleccionar impresora por defecto
        const defaultPrinter = printersResponse.data?.find((p: PrinterDevice) => p.isDefault);
        if (defaultPrinter) {
          setSelectedPrinter(defaultPrinter);
        } else if (printersResponse.data?.length > 0) {
          setSelectedPrinter(printersResponse.data[0]);
        }
      } catch (error) {
        console.error('Error loading configuration:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadConfig();
  }, []);

  // Función segura para formatear precios
  const formatPrice = (price: number | string | undefined): string => {
    if (price === undefined || price === null) return '$0.00';
    const num = typeof price === 'string' ? parseFloat(price) : price;
    return isNaN(num) ? '$0.00' : `$${num.toFixed(2)}`;
  };

  const getTaxRate = (): number => {
    const taxRate = typeof ticketData.taxRate === 'number'
      ? ticketData.taxRate
      : parseFloat(ticketData.taxRate || config?.taxRate || DEFAULT_TAX_RATE);
    return isNaN(taxRate) ? DEFAULT_TAX_RATE : taxRate;
  };

  const getItemBreakdown = (item: any) => {
    const quantity = typeof item.quantity === 'number' ? item.quantity : parseFloat(item.quantity || 0);
    const unitPriceWithTax = typeof item.price === 'number' ? item.price : parseFloat(item.price || 0);
    const taxRate = getTaxRate();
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
  };

  const getTicketTotals = () => {
    const breakdowns = (ticketData.items || []).map((item: any) => getItemBreakdown(item));
    const subtotal = breakdowns.reduce((sum: number, item: any) => sum + item.lineSubtotal, 0);
    const tax = breakdowns.reduce((sum: number, item: any) => sum + item.lineTax, 0);
    const total = breakdowns.reduce((sum: number, item: any) => sum + item.lineTotal, 0);

    return { subtotal, tax, total };
  };

  // Función para obtener nombre del cliente
  const getCustomerName = () => {
    if (!ticketData.customerName || ticketData.customerName === 'Mostrador') {
      return 'Mostrador';
    }
    return ticketData.customerName;
  };

  // HTML para impresión por navegador
  const buildTicketHtml = () => {
    const taxRate = getTaxRate();
    const { subtotal, tax, total } = getTicketTotals();
    const cashReceived = ticketData.cashReceived ? (typeof ticketData.cashReceived === 'number' ? ticketData.cashReceived : parseFloat(ticketData.cashReceived)) : undefined;
    const change = ticketData.change ? (typeof ticketData.change === 'number' ? ticketData.change : parseFloat(ticketData.change)) : undefined;

    const itemsHtml = (ticketData.items || []).map((item: any) => {
      const { quantity, unitPriceWithoutTax, lineSubtotal, lineTax, lineTotal } = getItemBreakdown(item);
      return `<div style="margin-bottom:4px">
  <div>${item.name || 'Producto'}</div>
  <div>${quantity} x $${unitPriceWithoutTax.toFixed(2)} = $${lineSubtotal.toFixed(2)}</div>
  <div>IVA (${(taxRate * 100).toFixed(0)}%): $${lineTax.toFixed(2)}</div>
  <div>Total: $${lineTotal.toFixed(2)}</div>
</div>`;
    }).join('');

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Ticket ${ticketData.ticketNumber || ''}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { font-family: 'Courier New', monospace; font-size: 10px; line-height: 1.4; width: 76mm; padding: 2mm; font-weight: bold; }
    hr { border: none; border-top: 1px dashed #000; margin: 3px 0; }
    .center { text-align: center; }
    .row { display: flex; gap: 4px; }
    .logo { max-height: 50px; max-width: 72mm; display: block; margin: 0 auto 4px; }
    @media print { @page { margin: 0; size: 80mm auto; } html, body { width: 76mm; padding: 2mm; } }
  </style>
</head>
<body>
  ${config?.logo ? `<div class="center"><img src="${config.logo}" class="logo"/></div>` : ''}
  ${config?.companyName ? `<div class="center" style="font-size:11px">${config.companyName}</div>` : ''}
  ${config?.companyPhone ? `<div class="center">${config.companyPhone}</div>` : ''}
  ${config?.companyEmail ? `<div class="center">${config.companyEmail}</div>` : ''}
  ${config?.companyRfc ? `<div class="center">RFC: ${config.companyRfc}</div>` : ''}
  ${config?.companyAddress ? `<div class="center">${config.companyAddress}</div>` : ''}
  <hr/>
  ${config?.showTicketNumber ? `<div>Ticket: ${ticketData.ticketNumber || 'N/A'}</div>` : ''}
  ${config?.showDate ? `<div>Fecha: ${ticketData.date || new Date().toLocaleString()}</div>` : ''}
  <div>Cajero: ${ticketData.seller || 'N/A'}</div>
  ${config?.showCustomer && ticketData.customerName && ticketData.customerName !== 'Mostrador' ? `<div>Cliente: ${ticketData.customerName}</div>` : ''}
  <hr/>
  <div style="margin-bottom:3px">PRODUCTO</div>
  ${itemsHtml}
  <hr/>
  ${config?.showSubtotal ? `<div class="row"><span>Subtotal:</span><span>$${subtotal.toFixed(2)}</span></div>` : ''}
  ${config?.showTaxBreakdown ? `<div class="row"><span>IVA Total:</span><span>$${tax.toFixed(2)}</span></div>` : ''}
  ${config?.showTotal ? `<div class="row" style="font-size:12px"><span>TOTAL:</span><span>$${total.toFixed(2)}</span></div>` : ''}
  ${config?.showPaymentMethod ? `<hr/><div>Pago: ${ticketData.paymentMethod || 'EFECTIVO'}</div>` : ''}
  ${cashReceived !== undefined && !isNaN(cashReceived) ? `<div class="row"><span>Efectivo:</span><span>$${cashReceived.toFixed(2)}</span></div><div class="row"><span>Cambio:</span><span>$${(change || 0).toFixed(2)}</span></div>` : ''}
  ${config?.footerNote ? `<hr/><div class="center">${config.footerNote}</div>` : ''}
  <hr/>
  <div class="center">¡GRACIAS POR SU COMPRA!</div>
</body>
</html>`;
  };

  // Texto plano para impresora térmica de 80mm (sin HTML ni estilos)
  const buildPlainTicketText = () => {
    const taxRate = getTaxRate();
    const { subtotal, tax, total } = getTicketTotals();
    const cashReceived = ticketData.cashReceived ? (typeof ticketData.cashReceived === 'number' ? ticketData.cashReceived : parseFloat(ticketData.cashReceived)) : undefined;
    const change = ticketData.change ? (typeof ticketData.change === 'number' ? ticketData.change : parseFloat(ticketData.change)) : undefined;

    const LINE_WIDTH = 80;
    const padCenter = (text: string) => {
      const padding = Math.max(0, LINE_WIDTH - text.length);
      return ' '.repeat(Math.floor(padding / 2)) + text;
    };
    const padRight = (left: string, right: string) => {
      const spaces = Math.max(1, LINE_WIDTH - left.length - right.length);
      return left + ' '.repeat(spaces) + right;
    };
    const repeat = (char: string, times: number) => char.repeat(times);

    let text = '';
    
    // Encabezado
    text += repeat('=', LINE_WIDTH) + '\n';
    if (config?.companyName) text += padCenter(config.companyName) + '\n';
    if (config?.companyPhone) text += padCenter(config.companyPhone) + '\n';
    if (config?.companyEmail) text += padCenter(config.companyEmail) + '\n';
    if (config?.companyRfc) text += padCenter(`RFC: ${config.companyRfc}`) + '\n';
    if (config?.companyAddress) text += padCenter(config.companyAddress) + '\n';
    text += repeat('=', LINE_WIDTH) + '\n';
    text += '\n';
    
    if (config?.showTicketNumber) text += `Ticket: ${ticketData.ticketNumber || 'N/A'}\n`;
    if (config?.showDate) text += `Fecha: ${ticketData.date || new Date().toLocaleString()}\n`;
    text += `Cajero: ${ticketData.seller || 'N/A'}\n`;
    if (config?.showCustomer && ticketData.customerName && ticketData.customerName !== 'Mostrador') {
      text += `Cliente: ${ticketData.customerName}\n`;
    }
    
    text += repeat('-', LINE_WIDTH) + '\n';
    text += 'PRODUCTO\n';
    text += repeat('-', LINE_WIDTH) + '\n';
    
    // Productos
    (ticketData.items || []).forEach((item: any) => {
      const { quantity, unitPriceWithoutTax, lineSubtotal, lineTax, lineTotal } = getItemBreakdown(item);
      
      // Nombre del producto (dividir si es muy largo)
      const itemName = item.name || 'Producto';
      if (itemName.length > LINE_WIDTH) {
        text += itemName.substring(0, LINE_WIDTH) + '\n';
        text += itemName.substring(LINE_WIDTH) + '\n';
      } else {
        text += itemName + '\n';
      }
      
      // Cantidad x Precio = Subtotal
      const qtyLine = `  ${quantity}x $${unitPriceWithoutTax.toFixed(2)}`;
      text += padRight(qtyLine, `$${lineSubtotal.toFixed(2)}`) + '\n';
      
      // IVA
      const ivaLine = `  IVA ${(taxRate * 100).toFixed(0)}%`;
      text += padRight(ivaLine, `$${lineTax.toFixed(2)}`) + '\n';
      
      // Total del producto
      const totalLine = `  TOTAL ITEM`;
      text += padRight(totalLine, `$${lineTotal.toFixed(2)}`) + '\n';
      text += '\n';
    });
    
    text += repeat('=', LINE_WIDTH) + '\n';
    if (config?.showSubtotal) text += padRight('Subtotal:', `$${subtotal.toFixed(2)}`) + '\n';
    if (config?.showTaxBreakdown) text += padRight('IVA Total:', `$${tax.toFixed(2)}`) + '\n';
    if (config?.showTotal) text += padRight('TOTAL:', `$${total.toFixed(2)}`) + '\n';
    text += repeat('=', LINE_WIDTH) + '\n';
    text += '\n';
    
    if (config?.showPaymentMethod) {
      text += padRight('Pago:', ticketData.paymentMethod || 'EFECTIVO') + '\n';
    }
    
    if (cashReceived !== undefined && !isNaN(cashReceived)) {
      text += padRight('Efectivo:', `$${cashReceived.toFixed(2)}`) + '\n';
      text += padRight('Cambio:', `$${(change || 0).toFixed(2)}`) + '\n';
    }
    
    text += '\n';
    if (config?.footerNote) text += padCenter(config.footerNote) + '\n';
    
    text += repeat('=', LINE_WIDTH) + '\n';
    text += padCenter('¡GRACIAS POR SU COMPRA!') + '\n';
    text += repeat('=', LINE_WIDTH) + '\n';
    
    return text;
  };

  // Nueva función de impresión mejorada
  const handlePrint = async () => {
    setIsPrinting(true);
    try {
      // Usar texto plano para impresoras térmicas
      const plainText = buildPlainTicketText();
      const html = buildTicketHtml();
      
      // Si hay impresora seleccionada, usar API del backend
      if (selectedPrinter && selectedPrinter.deviceName) {
        toast.loading('Enviando a impresora...', { id: 'print' });
        const result = await printToPrinterAPI(
          selectedPrinter.deviceName,
          plainText,
          ticketData.ticketNumber || 'venta'
        );
        
        if (result.success) {
          toast.success('Ticket impreso correctamente', { id: 'print' });
          onClose();
        } else {
          toast.error(`Error al imprimir: ${result.message}`, { id: 'print' });
        }
      } else {
        // Fallback: usar navegador si no hay impresora seleccionada
        toast.loading('Abriendo diálogo de impresión...', { id: 'print' });
        const printHtml = html.replace('</body>', `<script>window.onload=function(){window.print();setTimeout(function(){window.close();},500);};<\/script></body>`);
        const win = window.open('', '_blank', 'width=300,height=600');
        if (!win) {
          toast.error('El navegador bloqueó la ventana emergente. Permite popups para este sitio.', { id: 'print' });
          return;
        }
        win.document.write(printHtml);
        win.document.close();
        toast.success('Ventana de impresión abierta', { id: 'print' });
        setTimeout(() => onClose(), 1000);
      }
    } catch (error: any) {
      console.error('Error al imprimir:', error);
      toast.error(`Error: ${error.message}`, { id: 'print' });
    } finally {
      setIsPrinting(false);
    }
  };

  // Descarga PDF capturando el div de vista previa
  const handleDownloadPDF = async () => {
    const ticketEl = document.getElementById('ticket-preview-content');
    if (!ticketEl) return;
    try {
      toast.loading('Generando PDF...', { id: 'download' });
      await ticketDownloadService.downloadTicketFromData(
        { ...ticketData, taxRate: getTaxRate() },
        `ticket-${ticketData.ticketNumber || 'venta'}.pdf`
      );
      toast.success('Ticket descargado correctamente', { id: 'download' });
    } catch (error) {
      console.error('Error al descargar:', error);
      toast.error('Error al descargar el ticket', { id: 'download' });
    }
  };

  // Estilo exacto para simular ticket de 80mm
  const ticketStyle: React.CSSProperties = {
    width: '400px',
    maxWidth: '400px',
    backgroundColor: config?.backgroundColor || 'white',
    color: config?.primaryColor || 'black',
    fontFamily: "'Courier New', 'Fira Code', monospace",
    fontSize: '11px',
    lineHeight: '1.4',
    padding: '12px',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
  };

  const separator = '='.repeat(50);
  const dashSeparator = '-'.repeat(50);

  // Calcular totales de forma segura
  const taxRate = getTaxRate();
  const { subtotal, tax, total } = getTicketTotals();
  const cashReceived = ticketData.cashReceived ? (typeof ticketData.cashReceived === 'number' ? ticketData.cashReceived : parseFloat(ticketData.cashReceived)) : undefined;
  const change = ticketData.change ? (typeof ticketData.change === 'number' ? ticketData.change : parseFloat(ticketData.change)) : undefined;

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando configuración...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-slate-800">Vista previa del ticket</h3>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-slate-100 transition"
            >
              ✕
            </button>
          </div>

          {/* Previsualización tamaño real 58mm */}
          <div id="ticket-preview-content" style={ticketStyle} className="mx-auto">
            <div className="text-center">
              {/* Logo */}
              {config?.logo && (
                <div className="mb-3 pb-3 border-b border-gray-300">
                  <img src={config.logo} alt="Logo" className="h-16 object-contain mx-auto" />
                </div>
              )}

              {/* Datos de la Empresa */}
              {config?.companyName && (
                <div className="font-bold text-sm mb-1">{config.companyName}</div>
              )}
              {config?.companyPhone && <div className="text-xs">{config.companyPhone}</div>}
              {config?.companyEmail && <div className="text-xs">{config.companyEmail}</div>}
              {config?.companyRfc && <p className="text-xs text-slate-600">RFC: {config.companyRfc}</p>}
              {config?.companyAddress && <div className="text-xs mb-1">{config.companyAddress}</div>}

              {(config?.companyName || config?.companyPhone || config?.companyEmail || config?.companyRfc || config?.companyAddress) && (
                <div className="text-xs my-1">{separator}</div>
              )}

              {/* Número de Ticket */}
              {config?.showTicketNumber && (
                <div className="text-xs">Ticket: {ticketData.ticketNumber || 'N/A'}</div>
              )}

              {/* Fecha */}
              {config?.showDate && (
                <div className="text-xs">Fecha: {ticketData.date || new Date().toLocaleString()}</div>
              )}

              {/* Cajero */}
              <div className="text-xs">Cajero: {ticketData.seller || 'N/A'}</div>

              {/* Cliente */}
              {config?.showCustomer && getCustomerName() !== 'Mostrador' && (
                <>
                  <div className="text-xs my-1">{dashSeparator}</div>
                  <div className="text-xs">Cliente: {getCustomerName()}</div>
                  {config?.showCustomerPhone && ticketData.customerPhone && (
                    <div className="text-xs">Tel: {ticketData.customerPhone}</div>
                  )}
                  {config?.showCustomerEmail && ticketData.customerEmail && (
                    <div className="text-xs">Email: {ticketData.customerEmail}</div>
                  )}
                </>
              )}
            </div>

            <div className="border-t border-dashed my-2"></div>

            {/* Items */}
            <div className="text-xs">
              <div className="font-bold mb-1">PRODUCTO</div>
              <div className="my-1">{dashSeparator}</div>
              {ticketData.items && ticketData.items.map((item: any, idx: number) => {
                const { quantity, unitPriceWithoutTax, lineSubtotal, lineTax, lineTotal } = getItemBreakdown(item);
 
                return (
                  <div key={idx} className="mb-2">
                    <div>{item.name || 'Producto'}</div>
                    <div className="text-gray-600">
                      {quantity} x {formatPrice(unitPriceWithoutTax)} = {formatPrice(lineSubtotal)}
                    </div>
                    <div className="text-gray-600">
                      IVA ({(taxRate * 100).toFixed(0)}%): {formatPrice(lineTax)}
                    </div>
                    <div className="font-semibold">
                      Total: {formatPrice(lineTotal)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-dashed my-2"></div>

            {/* Totales */}
            <div className="text-right text-xs">
              {config?.showSubtotal && <div>Subtotal: {formatPrice(subtotal)}</div>}
              {config?.showTaxBreakdown && <div>IVA Total: {formatPrice(tax)}</div>}
              {config?.showTotal && (
                <div className="font-bold text-sm">TOTAL: {formatPrice(total)}</div>
              )}

              {/* Método de Pago */}
              {config?.showPaymentMethod && (
                <>
                  <div className="border-t border-dashed my-1"></div>
                  <div>Pago: {ticketData.paymentMethod || 'EFECTIVO'}</div>
                  {cashReceived !== undefined && !isNaN(cashReceived) && (
                    <>
                      <div>Efectivo: {formatPrice(cashReceived)}</div>
                      <div>Cambio: {formatPrice(change)}</div>
                    </>
                  )}
                </>
              )}
            </div>

            {/* Nota al Pie */}
            {config?.footerNote && (
              <>
                <div className="border-t border-dashed my-2"></div>
                <div className="text-center text-xs">
                  <p>{config.footerNote}</p>
                </div>
              </>
            )}

            <div className="border-t border-dashed my-2"></div>

            {/* Cierre */}
            <div className="text-center text-xs">
              <div className="font-bold">¡GRACIAS POR SU COMPRA!</div>
              <div className="my-1">{separator}</div>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button
              onClick={onClose}
              className="flex-1 py-2 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              onClick={handleDownloadPDF}
              className="flex-1 py-2 border border-blue-200 rounded-xl text-blue-700 font-medium hover:bg-blue-50 transition flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Descargar PDF
            </button>
            
            {/* Selector de impresora */}
            {printers.length > 0 && (
              <div className="flex-1">
                <select
                  value={selectedPrinter?.id || ''}
                  onChange={(e) => {
                    const printer = printers.find(p => p.id === e.target.value);
                    if (printer) setSelectedPrinter(printer);
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  title="Selecciona una impresora"
                >
                  {printers.map((printer) => (
                    <option key={printer.id} value={printer.id}>
                      {printer.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            
            <button
              onClick={handlePrint}
              disabled={isPrinting}
              className="flex-1 py-2 bg-gradient-to-r from-red-500 to-yellow-500 text-white rounded-xl font-medium hover:shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Printer className="w-4 h-4" />
              {isPrinting ? 'Imprimiendo...' : 'Imprimir'}
            </button>
          </div>
          
          {/* Aviso si no hay impresoras */}
          {printers.length === 0 && (
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex gap-2">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-amber-800">
                <p className="font-medium">No hay impresoras configuradas</p>
                <p className="text-xs mt-1">Ve a la configuración para agregar impresoras</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TicketPreview;
