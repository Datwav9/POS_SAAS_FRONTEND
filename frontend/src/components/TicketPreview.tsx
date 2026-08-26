import React, { useState, useEffect } from 'react';
import { Download, Printer } from 'lucide-react';
import api from '../services/api';
import ticketDownloadService from '../services/ticketDownloadService';
import toast from 'react-hot-toast';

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

interface TicketPreviewProps {
  ticketData: any;
  onPrint: () => void;
  onClose: () => void;
}

const TicketPreview: React.FC<TicketPreviewProps> = ({ ticketData, onPrint, onClose }) => {
  const [config, setConfig] = useState<TicketConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Cargar configuración del ticket
  useEffect(() => {
    const loadConfig = async () => {
      try {
        const response = await api.get('/ticket-config');
        setConfig(response.data);
      } catch (error) {
        console.error('Error loading ticket config:', error);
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

  // Función para obtener nombre del cliente
  const getCustomerName = () => {
    if (!ticketData.customerName || ticketData.customerName === 'Mostrador') {
      return 'Mostrador';
    }
    return ticketData.customerName;
  };

  // Función para descargar ticket como PDF
  const handleDownloadPDF = async () => {
    if (!config) return;
    try {
      toast.loading('Generando PDF...', { id: 'download' });
      await ticketDownloadService.downloadTicketPDF(
        ticketData,
        config,
        `ticket-${ticketData.ticketNumber || 'venta'}.pdf`
      );
      toast.success('Ticket descargado correctamente', { id: 'download' });
    } catch (error) {
      console.error('Error al descargar:', error);
      toast.error('Error al descargar el ticket', { id: 'download' });
    }
  };

  // Estilo exacto para simular ticket de 58mm
  const ticketStyle: React.CSSProperties = {
    width: '280px',
    maxWidth: '280px',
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

  const separator = '='.repeat(32);
  const dashSeparator = '-'.repeat(32);

  // Calcular totales de forma segura
  const subtotal = typeof ticketData.subtotal === 'number' ? ticketData.subtotal : parseFloat(ticketData.subtotal || 0);
  const tax = typeof ticketData.tax === 'number' ? ticketData.tax : parseFloat(ticketData.tax || 0);
  const total = typeof ticketData.total === 'number' ? ticketData.total : parseFloat(ticketData.total || 0);
  const cashReceived = ticketData.cashReceived ? (typeof ticketData.cashReceived === 'number' ? ticketData.cashReceived : parseFloat(ticketData.cashReceived)) : undefined;
  const change = ticketData.change ? (typeof ticketData.change === 'number' ? ticketData.change : parseFloat(ticketData.change)) : undefined;

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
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
          <div style={ticketStyle} className="mx-auto">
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
              {config?.companyAddress && <div className="text-xs mb-1">{config.companyAddress}</div>}

              {(config?.companyName || config?.companyPhone || config?.companyEmail || config?.companyAddress) && (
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
              <div className="flex justify-between font-bold mb-1">
                <span>PRODUCTO</span>
                <span>TOTAL</span>
              </div>
              <div className="my-1">{dashSeparator}</div>
              {ticketData.items && ticketData.items.map((item: any, idx: number) => {
                const itemPrice = typeof item.price === 'number' ? item.price : parseFloat(item.price || 0);
                const itemTotal = typeof item.total === 'number' ? item.total : parseFloat(item.total || 0);
                const itemQuantity = typeof item.quantity === 'number' ? item.quantity : parseInt(item.quantity || 0);

                return (
                  <div key={idx} className="mb-2">
                    {/* Descripción del Producto */}
                    {config?.showProductDescription && (
                      <div className="flex justify-between">
                        <span>{item.name || 'Producto'}</span>
                        {config?.showSubtotal && <span>{formatPrice(itemTotal)}</span>}
                      </div>
                    )}
                    {/* Cantidad y Precio Unitario */}
                    {(config?.showQuantity || config?.showUnitPrice) && (
                      <div className="text-gray-500 text-xs">
                        {config?.showQuantity && `${itemQuantity} x `}
                        {config?.showUnitPrice && formatPrice(itemPrice)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="border-t border-dashed my-2"></div>

            {/* Totales */}
            <div className="text-right text-xs">
              {config?.showSubtotal && <div>Subtotal: {formatPrice(subtotal)}</div>}
              {config?.showTaxBreakdown && <div>IVA 16%: {formatPrice(tax)}</div>}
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
            <button
              onClick={onPrint}
              className="flex-1 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              Imprimir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketPreview;