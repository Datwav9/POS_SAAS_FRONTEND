import { useState, useEffect } from 'react';
import { X, Package, Plus, Minus, Printer, Check, TrendingUp } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface Product {
  id: string;
  name: string;
  barcode: string;
  currentStock: number;
  quantitySoldToday: number;
  cost: number;
  category: string;
}

interface Supplier {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  contactName?: string;
  address?: string;
  rfc?: string;
}

interface SupplierGroup {
  supplier: Supplier;
  products: Product[];
}

interface SupplierOrderModalProps {
  onClose: () => void;
  onOrdersCreated?: (purchases: any[]) => void;
}

const SupplierOrderModal: React.FC<SupplierOrderModalProps> = ({ onClose, onOrdersCreated }) => {
  const [loading, setLoading] = useState(true);
  const [suppliers, setSuppliers] = useState<SupplierGroup[]>([]);
  const [quantities, setQuantities] = useState<{ [key: string]: number }>({});
  const [unitCosts, setUnitCosts] = useState<{ [key: string]: number }>({});
  const [isCreating, setIsCreating] = useState(false);
  const [createdPurchases, setCreatedPurchases] = useState<any[]>([]);

  useEffect(() => {
    loadTodaysSalesForReordering();
  }, []);

  const loadTodaysSalesForReordering = async () => {
    try {
      const response = await api.get('/purchases/todays-sales/for-reordering');
      setSuppliers(response.data);
      
      // Inicializar cantidades y costos
      const initQties: { [key: string]: number } = {};
      const initCosts: { [key: string]: number } = {};
      
      response.data.forEach((group: SupplierGroup) => {
        group.products.forEach(product => {
          // Usar cantidad vendida como cantidad sugerida
          initQties[product.id] = product.quantitySoldToday || 0;
          // Usar costo del producto como costo unitario sugerido
          initCosts[product.id] = product.cost || 0;
        });
      });
      
      setQuantities(initQties);
      setUnitCosts(initCosts);
    } catch (error) {
      console.error('Error loading todays sales:', error);
      toast.error('Error al cargar productos vendidos hoy');
    } finally {
      setLoading(false);
    }
  };

  const handleQuantityChange = (productId: string, change: number) => {
    setQuantities(prev => ({
      ...prev,
      [productId]: Math.max(0, (prev[productId] || 0) + change)
    }));
  };

  const handleUnitCostChange = (productId: string, cost: string) => {
    const numCost = parseFloat(cost) || 0;
    setUnitCosts(prev => ({
      ...prev,
      [productId]: numCost
    }));
  };

  const handleCreateOrders = async () => {
    // Validar que haya al menos un producto con cantidad > 0 y costo > 0
    let hasValidItems = false;
    for (const group of suppliers) {
      for (const product of group.products) {
        if ((quantities[product.id] || 0) > 0 && (unitCosts[product.id] || 0) > 0) {
          hasValidItems = true;
          break;
        }
      }
      if (hasValidItems) break;
    }

    if (!hasValidItems) {
      toast.error('Debe especificar cantidad y costo unitario para al menos un producto');
      return;
    }

    setIsCreating(true);
    try {
      // Agrupar órdenes por proveedor
      const orders = suppliers
        .map(group => {
          const items = group.products
            .filter(p => (quantities[p.id] || 0) > 0 && (unitCosts[p.id] || 0) > 0)
            .map(p => ({
              productId: p.id,
              quantity: quantities[p.id] || 0,
              unitCost: unitCosts[p.id] || 0
            }));
          
          return items.length > 0 ? { supplierId: group.supplier.id, items } : null;
        })
        .filter(order => order !== null) as any[];

      if (orders.length === 0) {
        toast.error('No hay órdenes para crear');
        return;
      }

      const response = await api.post('/purchases/bulk-orders/create', { orders });
      
      setCreatedPurchases(response.data.purchases || []);
      toast.success(`${response.data.purchases?.length || 0} orden(es) creada(s) exitosamente`);
      
      if (onOrdersCreated) {
        onOrdersCreated(response.data.purchases || []);
      }
    } catch (error: any) {
      console.error('Error creating orders:', error);
      toast.error(error.response?.data?.message || 'Error al crear órdenes');
    } finally {
      setIsCreating(false);
    }
  };

  const handlePrintOrders = () => {
    if (createdPurchases.length === 0) {
      toast.error('No hay órdenes para imprimir');
      return;
    }

    // Crear documento HTML para imprimir
    let printHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Órdenes de Compra</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .order { page-break-after: always; border: 1px solid #ccc; padding: 20px; margin-bottom: 20px; }
          .order-header { background: #f0f0f0; padding: 10px; margin-bottom: 15px; font-weight: bold; }
          .supplier-info { margin-bottom: 15px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background: #f0f0f0; }
          .totals { margin-top: 15px; text-align: right; }
          .footer { margin-top: 30px; text-align: center; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
    `;

    createdPurchases.forEach((purchase) => {
      const supplier = purchase.supplier;
      const items = purchase.items || [];
      
      printHtml += `
        <div class="order">
          <div class="order-header">ORDEN DE COMPRA #${purchase.purchaseNumber}</div>
          <div class="supplier-info">
            <strong>Proveedor:</strong> ${supplier?.name || 'Sin especificar'}<br/>
            <strong>Contacto:</strong> ${supplier?.contactName || 'N/A'}<br/>
            <strong>Teléfono:</strong> ${supplier?.phone || 'N/A'}<br/>
            <strong>Email:</strong> ${supplier?.email || 'N/A'}<br/>
            <strong>Fecha:</strong> ${new Date().toLocaleDateString()}<br/>
            <strong>Vencimiento:</strong> ${new Date(purchase.dueDate).toLocaleDateString()}
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Cantidad</th>
                <th>Costo Unit.</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${items.map((item: any) => `
                <tr>
                  <td>${item.productName}</td>
                  <td>${item.quantity}</td>
                  <td>$${parseFloat(item.unitCost).toFixed(2)}</td>
                  <td>$${parseFloat(item.subtotal).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <div class="totals">
            <div>Subtotal: $${parseFloat(purchase.subtotal).toFixed(2)}</div>
            <div>IVA (16%): $${parseFloat(purchase.tax).toFixed(2)}</div>
            <div style="font-weight: bold; font-size: 16px;">Total: $${parseFloat(purchase.total).toFixed(2)}</div>
          </div>
        </div>
      `;
    });

    printHtml += `
        <div class="footer">
          Impreso el ${new Date().toLocaleString()}
        </div>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (printWindow) {
      printWindow.document.write(printHtml);
      printWindow.document.close();
      setTimeout(() => printWindow.print(), 250);
    } else {
      toast.error('No se pudo abrir la ventana de impresión');
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-8">
          <div className="flex justify-center">
            <div className="w-8 h-8 border-4 border-slate-200 border-t-red-500 rounded-full animate-spin" />
          </div>
          <p className="text-center mt-4 text-slate-600">Cargando productos vendidos hoy...</p>
        </div>
      </div>
    );
  }

  if (createdPurchases.length > 0) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full animate-in fade-in zoom-in duration-300">
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="bg-emerald-100 p-3 rounded-lg">
                  <Check className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">¡Órdenes Creadas!</h3>
                  <p className="text-sm text-slate-500">{createdPurchases.length} orden(es) de compra</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-slate-100 transition-all duration-200"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto space-y-3 mb-6">
              {createdPurchases.map((purchase, idx) => (
                <div key={idx} className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-semibold text-slate-800">{purchase.supplier?.name}</p>
                      <p className="text-sm text-slate-500">Orden: {purchase.purchaseNumber}</p>
                    </div>
                    <p className="font-bold text-red-600">
                      ${parseFloat(purchase.total).toFixed(2)}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600">
                    {purchase.items?.length || 0} producto(s)
                  </p>
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                onClick={handlePrintOrders}
                className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white py-2.5 rounded-xl font-medium hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                Imprimir Órdenes
              </button>
              <button
                onClick={onClose}
                className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-600 text-white py-2.5 rounded-xl font-medium hover:shadow-lg transition-all duration-200"
              >
                Finalizar
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col animate-in fade-in zoom-in duration-300">
        {/* Header */}
        <div className="border-b border-slate-100 p-6 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-red-100 p-3 rounded-lg">
              <TrendingUp className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-800">Pedir Reabastecimiento</h3>
              <p className="text-sm text-slate-500">Productos vendidos hoy por proveedor</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 transition-all duration-200"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {suppliers.length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-16 h-16 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600 font-medium">No hay productos vendidos hoy</p>
              <p className="text-sm text-slate-500 mt-1">
                No hay registros de ventas para sugerir pedidos
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {suppliers.map((group, idx) => (
                <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden">
                  {/* Supplier Header */}
                  <div className="bg-gradient-to-r from-slate-50 to-slate-100 p-4 border-b border-slate-200">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-slate-800 text-lg">
                          {group.supplier.name}
                        </h4>
                        <p className="text-sm text-slate-600">
                          {group.supplier.phone && `Tel: ${group.supplier.phone}`}
                          {group.supplier.phone && group.supplier.email && ' | '}
                          {group.supplier.email && `Email: ${group.supplier.email}`}
                        </p>
                      </div>
                      <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                        {group.products.length} producto(s)
                      </span>
                    </div>
                  </div>

                  {/* Products Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                          <th className="text-left p-3 font-semibold text-slate-700">Producto</th>
                          <th className="text-center p-3 font-semibold text-slate-700">Stock Actual</th>
                          <th className="text-center p-3 font-semibold text-slate-700 bg-amber-50">Vendidos Hoy</th>
                          <th className="text-center p-3 font-semibold text-slate-700">Pedir</th>
                          <th className="text-right p-3 font-semibold text-slate-700">Costo Unit.</th>
                          <th className="text-right p-3 font-semibold text-slate-700">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.products.map(product => {
                          const qty = quantities[product.id] || 0;
                          const cost = unitCosts[product.id] || 0;
                          const subtotal = qty * cost;
                          
                          return (
                            <tr key={product.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                              <td className="p-3">
                                <div>
                                  <p className="font-medium text-slate-800">{product.name}</p>
                                  <p className="text-xs text-slate-500">{product.category}</p>
                                </div>
                              </td>
                              <td className="p-3 text-center text-slate-600">{product.currentStock}</td>
                              <td className="p-3 text-center text-amber-700 font-semibold bg-amber-50">
                                {product.quantitySoldToday}
                              </td>
                              <td className="p-3">
                                <div className="flex items-center justify-center gap-2">
                                  <button
                                    onClick={() => handleQuantityChange(product.id, -1)}
                                    className="p-1 rounded-lg hover:bg-slate-200 transition-colors"
                                  >
                                    <Minus className="w-4 h-4 text-slate-600" />
                                  </button>
                                  <input
                                    type="number"
                                    value={qty}
                                    onChange={(e) => setQuantities(prev => ({
                                      ...prev,
                                      [product.id]: Math.max(0, parseInt(e.target.value) || 0)
                                    }))}
                                    className="w-12 text-center border border-slate-200 rounded-lg p-1 font-medium focus:outline-none focus:ring-2 focus:ring-red-500"
                                  />
                                  <button
                                    onClick={() => handleQuantityChange(product.id, 1)}
                                    className="p-1 rounded-lg hover:bg-slate-200 transition-colors"
                                  >
                                    <Plus className="w-4 h-4 text-slate-600" />
                                  </button>
                                </div>
                              </td>
                              <td className="p-3">
                                <input
                                  type="number"
                                  step="0.01"
                                  value={cost}
                                  onChange={(e) => handleUnitCostChange(product.id, e.target.value)}
                                  placeholder="0.00"
                                  className="w-full text-right border border-slate-200 rounded-lg p-1 focus:outline-none focus:ring-2 focus:ring-red-500"
                                />
                              </td>
                              <td className="p-3 text-right font-medium text-slate-800">
                                ${subtotal.toFixed(2)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {suppliers.length > 0 && (
          <div className="border-t border-slate-100 p-6 flex gap-3 bg-slate-50">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-100 transition-all duration-200"
            >
              Cancelar
            </button>
            <button
              onClick={handleCreateOrders}
              disabled={isCreating}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-500 to-yellow-500 text-white font-medium hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isCreating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creando órdenes...
                </>
              ) : (
                <>
                  <Package className="w-4 h-4" />
                  Crear Órdenes de Compra
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SupplierOrderModal;
