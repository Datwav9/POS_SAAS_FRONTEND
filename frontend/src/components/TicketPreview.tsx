import React from 'react';

interface TicketPreviewProps {
  ticketData: any;
  onPrint: () => void;
  onClose: () => void;
}

const TicketPreview: React.FC<TicketPreviewProps> = ({ ticketData, onPrint, onClose }) => {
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

  // Estilo exacto para simular ticket de 58mm
  const ticketStyle = {
    width: '280px',
    maxWidth: '280px',
    backgroundColor: 'white',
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
              <div className="font-bold text-sm">TIENDA POS SYSTEM</div>
              <div className="text-xs my-1">{separator}</div>
              <div className="text-xs">Ticket: {ticketData.ticketNumber || 'N/A'}</div>
              <div className="text-xs">Fecha: {ticketData.date || new Date().toLocaleString()}</div>
              <div className="text-xs">Cajero: {ticketData.seller || 'N/A'}</div>
              
              {getCustomerName() !== 'Mostrador' && (
                <>
                  <div className="text-xs my-1">{dashSeparator}</div>
                  <div className="text-xs">Cliente: {getCustomerName()}</div>
                </>
              )}
            </div>

            <div className="border-t border-dashed my-2"></div>

            <div className="text-xs">
              <div className="flex justify-between font-bold">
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
                    <div className="flex justify-between">
                      <span>{item.name || 'Producto'}</span>
                      <span>{formatPrice(itemTotal)}</span>
                    </div>
                    <div className="text-gray-500">
                      {itemQuantity} x {formatPrice(itemPrice)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-dashed my-2"></div>

            <div className="text-right text-xs">
              <div>Subtotal: {formatPrice(subtotal)}</div>
              <div>IVA 16%:  {formatPrice(tax)}</div>
              <div className="font-bold text-sm">TOTAL:    {formatPrice(total)}</div>
              <div className="border-t border-dashed my-1"></div>
              <div>Pago: {ticketData.paymentMethod || 'EFECTIVO'}</div>
              {cashReceived !== undefined && !isNaN(cashReceived) && (
                <>
                  <div>Efectivo: {formatPrice(cashReceived)}</div>
                  <div>Cambio:   {formatPrice(change)}</div>
                </>
              )}
            </div>

            <div className="border-t border-dashed my-2"></div>

            <div className="text-center text-xs">
              <div className="font-bold">¡GRACIAS POR SU COMPRA!</div>
              <div className="my-1">{separator}</div>
              <div>www.tienda.com</div>
              <div>Tel: 55-XXXX-XXXX</div>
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
              onClick={onPrint}
              className="flex-1 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition"
            >
              Imprimir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketPreview;