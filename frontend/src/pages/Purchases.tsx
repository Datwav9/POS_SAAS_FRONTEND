import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Plus, 
  Search,
  X,
  Truck,
  ArrowLeft,
  Package,
  Eye,
  Trash2,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  Printer
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { PrinterSelector } from '../components/PrinterSelector';
import { printToSelectedPrinter } from '../services/printService';

interface Supplier {
  id: string;
  name: string;
  contactName: string;
  phone?: string;
  email?: string;
}

interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
}

interface PurchaseItem {
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  subtotal: number;
  tax: number;
  total: number;
}

interface Purchase {
  id: string;
  purchaseNumber: string;
  supplierId: string;
  supplier: Supplier;
  subtotal: number;
  tax: number;
  total: number;
  status: 'pending' | 'shipped' | 'completed' | 'cancelled';
  purchaseDate: string;
  dueDate: string;
  paymentStatus: 'pending' | 'paid' | 'overdue';
  invoiceNumber: string;
  notes: string;
  items: PurchaseItem[];
  user: { fullName: string };
}

const Purchases = () => {
  const { user } = useAuth();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [filteredPurchases, setFilteredPurchases] = useState<Purchase[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [supplierProducts, setSupplierProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showPrinterModal, setShowPrinterModal] = useState(false);
  const [printingPurchase, setPrintingPurchase] = useState<Purchase | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    supplierId: '',
    invoiceNumber: '',
    notes: '',
    items: [] as PurchaseItem[]
  });
  const [currentItem, setCurrentItem] = useState({
    productId: '',
    quantity: 1,
    unitCost: 0
  });

  useEffect(() => {
    loadPurchases();
    loadSuppliers();
    loadProducts();
  }, []);

  useEffect(() => {
    filterPurchases();
  }, [search, purchases]);

  const loadPurchases = async () => {
    try {
      const response = await api.get('/purchases');
      setPurchases(response.data);
      setFilteredPurchases(response.data);
    } catch (error) {
      toast.error('Error al cargar compras');
    }
  };

  const loadSuppliers = async () => {
    try {
      const response = await api.get('/suppliers?isActive=true');
      setSuppliers(response.data);
    } catch (error) {
      toast.error('Error al cargar proveedores');
    }
  };

  const loadProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data);
    } catch (error) {
      toast.error('Error al cargar productos');
    }
  };

  const loadSupplierProducts = async (supplierId: string) => {
    try {
      const response = await api.get(`/purchases/supplier/${supplierId}/products`);
      setSupplierProducts(response.data);
    } catch (error) {
      console.error('Error al cargar productos del proveedor:', error);
      setSupplierProducts([]);
    }
  };

  const filterPurchases = () => {
    if (!search) {
      setFilteredPurchases(purchases);
    } else {
      const filtered = purchases.filter(p => 
        p.purchaseNumber.toLowerCase().includes(search.toLowerCase()) ||
        p.supplier?.name.toLowerCase().includes(search.toLowerCase()) ||
        p.invoiceNumber?.toLowerCase().includes(search.toLowerCase())
      );
      setFilteredPurchases(filtered);
    }
  };

  const addItemToPurchase = () => {
    if (!currentItem.productId) {
      toast.error('Seleccione un producto');
      return;
    }
    if (currentItem.quantity <= 0) {
      toast.error('La cantidad debe ser mayor a 0');
      return;
    }
    if (currentItem.unitCost <= 0) {
      toast.error('El costo unitario debe ser mayor a 0');
      return;
    }

    const product = supplierProducts.find(p => p.id === currentItem.productId);
    if (!product) return;

    const subtotal = currentItem.quantity * currentItem.unitCost;
    const tax = subtotal * 0.16;
    const total = subtotal + tax;

    const newItem: PurchaseItem = {
      productId: currentItem.productId,
      productName: product.name,
      quantity: currentItem.quantity,
      unitCost: currentItem.unitCost,
      subtotal,
      tax,
      total
    };

    setFormData({
      ...formData,
      items: [...formData.items, newItem]
    });

    setCurrentItem({
      productId: '',
      quantity: 1,
      unitCost: 0
    });
  };

  const removeItem = (index: number) => {
    const newItems = [...formData.items];
    newItems.splice(index, 1);
    setFormData({ ...formData, items: newItems });
  };

  const calculateTotals = () => {
    const subtotal = formData.items.reduce((sum, item) => sum + item.subtotal, 0);
    const tax = formData.items.reduce((sum, item) => sum + item.tax, 0);
    const total = subtotal + tax;
    return { subtotal, tax, total };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.supplierId) {
      toast.error('Seleccione un proveedor');
      return;
    }
    
    if (formData.items.length === 0) {
      toast.error('Agregue al menos un producto');
      return;
    }

    setIsLoading(true);

    const { subtotal, tax, total } = calculateTotals();

    const purchaseData = {
      supplierId: formData.supplierId,
      items: formData.items,
      notes: formData.notes,
      invoiceNumber: formData.invoiceNumber,
      subtotal,
      tax,
      total,
      status: 'pending'
    };

    try {
      await api.post('/purchases', purchaseData);
      toast.success('Compra registrada exitosamente');
      loadPurchases();
      setShowModal(false);
      setFormData({
        supplierId: '',
        invoiceNumber: '',
        notes: '',
        items: []
      });
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al registrar compra');
    } finally {
      setIsLoading(false);
    }
  };

  const updatePurchaseStatus = async (id: string, status: string) => {
    try {
      await api.put(`/purchases/${id}/status`, { status });
      toast.success('Estado de compra actualizado');
      loadPurchases();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al actualizar estado');
    }
  };

  const updatePaymentStatus = async (id: string, paymentStatus: string) => {
    try {
      await api.put(`/purchases/${id}/payment-status`, { paymentStatus });
      toast.success('Estatus de pago actualizado');
      loadPurchases();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al actualizar estatus de pago');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'shipped':
        return <Truck className="w-4 h-4 text-blue-500" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-emerald-500" />;
      case 'cancelled':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Pendiente';
      case 'shipped':
        return 'Enviado';
      case 'completed':
        return 'Completado';
      case 'cancelled':
        return 'Cancelado';
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      case 'shipped':
        return 'bg-blue-100 text-blue-700';
      case 'completed':
        return 'bg-emerald-100 text-emerald-700';
      case 'cancelled':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getPaymentStatusIcon = (paymentStatus: string) => {
    switch (paymentStatus) {
      case 'paid':
        return <CheckCircle className="w-4 h-4 text-emerald-500" />;
      case 'overdue':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getPaymentStatusText = (paymentStatus: string) => {
    switch (paymentStatus) {
      case 'paid':
        return 'Pagada';
      case 'overdue':
        return 'Vencida';
      case 'pending':
        return 'Por pagar';
      default:
        return paymentStatus;
    }
  };

  const getPaymentStatusColor = (paymentStatus: string) => {
    switch (paymentStatus) {
      case 'paid':
        return 'bg-emerald-100 text-emerald-700';
      case 'overdue':
        return 'bg-red-100 text-red-700';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('es-MX', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2
    }).format(value);
  };

  const handlePrintPurchase = (purchase: Purchase) => {
    if (!purchase) {
      toast.error('No hay orden de compra para imprimir');
      return;
    }
    setPrintingPurchase(purchase);
    setShowPrinterModal(true);
  };

  const handlePrinterSelected = async (printer: any) => {
    if (!printingPurchase) return;

    const printHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Orden de Compra ${printingPurchase.purchaseNumber}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: 'Arial', sans-serif; 
            padding: 20px;
            background-color: #f5f5f5;
          }
          .container {
            background: white;
            max-width: 800px;
            margin: 0 auto;
            padding: 40px;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 3px solid #10b981;
            padding-bottom: 20px;
          }
          .header h1 {
            font-size: 28px;
            color: #111827;
            margin-bottom: 5px;
          }
          .header p {
            color: #6b7280;
            font-size: 14px;
          }
          .order-number {
            background: #ecfdf5;
            color: #047857;
            padding: 8px 16px;
            border-radius: 4px;
            display: inline-block;
            font-weight: bold;
            margin: 10px 0;
            font-size: 14px;
          }
          .content {
            margin-bottom: 30px;
          }
          .section {
            margin-bottom: 25px;
          }
          .section-title {
            font-size: 14px;
            font-weight: bold;
            color: #374151;
            text-transform: uppercase;
            margin-bottom: 12px;
            border-bottom: 2px solid #e5e7eb;
            padding-bottom: 8px;
          }
          .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 15px;
          }
          .info-item {
            background: #f9fafb;
            padding: 12px;
            border-radius: 4px;
          }
          .info-label {
            font-size: 12px;
            color: #6b7280;
            font-weight: bold;
            margin-bottom: 4px;
            text-transform: uppercase;
          }
          .info-value {
            font-size: 14px;
            color: #111827;
            font-weight: 500;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 15px 0;
          }
          table thead {
            background: #f3f4f6;
          }
          table th {
            padding: 12px;
            text-align: left;
            font-size: 12px;
            font-weight: bold;
            color: #374151;
            text-transform: uppercase;
            border-bottom: 2px solid #d1d5db;
          }
          table td {
            padding: 12px;
            border-bottom: 1px solid #e5e7eb;
            font-size: 13px;
            color: #374151;
          }
          table tbody tr:nth-child(even) {
            background: #f9fafb;
          }
          table tbody tr:last-child td {
            border-bottom: 2px solid #d1d5db;
          }
          .amount-column {
            text-align: right;
            font-weight: 500;
            color: #047857;
          }
          .totals {
            margin-top: 20px;
            display: flex;
            justify-content: flex-end;
          }
          .totals-box {
            width: 300px;
            background: #f9fafb;
            padding: 15px;
            border-radius: 4px;
            border-left: 4px solid #10b981;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
            font-size: 13px;
          }
          .total-row.grand-total {
            font-size: 16px;
            font-weight: bold;
            color: #047857;
            border-top: 2px solid #d1d5db;
            padding-top: 10px;
            margin-top: 10px;
          }
          .footer {
            margin-top: 40px;
            text-align: center;
            color: #9ca3af;
            font-size: 12px;
            border-top: 1px solid #e5e7eb;
            padding-top: 20px;
          }
          .notes-section {
            background: #fef3c7;
            border-left: 4px solid #f59e0b;
            padding: 12px;
            border-radius: 4px;
            margin-top: 20px;
          }
          .notes-section .section-title {
            color: #b45309;
            border: none;
            margin: 0 0 8px 0;
            padding: 0;
            font-size: 12px;
          }
          .notes-content {
            color: #92400e;
            font-size: 13px;
            line-height: 1.4;
          }
          @media print {
            body { background: white; }
            .container { box-shadow: none; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>ORDEN DE COMPRA</h1>
            <p>Documento de compra a proveedores</p>
            <div class="order-number">${printingPurchase.purchaseNumber}</div>
          </div>

          <div class="content">
            <!-- Información de Proveedor -->
            <div class="section">
              <div class="section-title">Información de Proveedor</div>
              <div class="info-grid">
                <div class="info-item">
                  <div class="info-label">Proveedor</div>
                  <div class="info-value">${printingPurchase.supplier?.name || 'N/A'}</div>
                </div>
                <div class="info-item">
                  <div class="info-label">Contacto</div>
                  <div class="info-value">${printingPurchase.supplier?.contactName || 'N/A'}</div>
                </div>
                ${printingPurchase.supplier?.phone ? `
                <div class="info-item">
                  <div class="info-label">Teléfono</div>
                  <div class="info-value">${printingPurchase.supplier.phone}</div>
                </div>
                ` : ''}
                ${printingPurchase.supplier?.email ? `
                <div class="info-item">
                  <div class="info-label">Email</div>
                  <div class="info-value">${printingPurchase.supplier.email}</div>
                </div>
                ` : ''}
              </div>
            </div>

            <!-- Información de la Orden -->
            <div class="section">
              <div class="section-title">Información de la Orden</div>
              <div class="info-grid">
                <div class="info-item">
                  <div class="info-label">Fecha de Compra</div>
                  <div class="info-value">${formatDate(printingPurchase.purchaseDate)}</div>
                </div>
                <div class="info-item">
                  <div class="info-label">Fecha de Vencimiento</div>
                  <div class="info-value">${formatDate(printingPurchase.dueDate)}</div>
                </div>
                ${printingPurchase.invoiceNumber ? `
                <div class="info-item">
                  <div class="info-label">N° Factura</div>
                  <div class="info-value">${printingPurchase.invoiceNumber}</div>
                </div>
                ` : ''}
              </div>
            </div>

            <!-- Productos -->
            <div class="section">
              <div class="section-title">Productos</div>
              <table>
                <thead>
                  <tr>
                    <th style="width: 50%">Producto</th>
                    <th style="width: 15%; text-align: center">Cantidad</th>
                    <th style="width: 18%; text-align: right">Costo Unitario</th>
                    <th style="width: 17%; text-align: right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  ${printingPurchase.items?.map(item => `
                    <tr>
                      <td><strong>${item.productName}</strong></td>
                      <td style="text-align: center">${item.quantity}</td>
                      <td class="amount-column">${formatCurrency(item.unitCost)}</td>
                      <td class="amount-column">${formatCurrency(item.total)}</td>
                    </tr>
                  `).join('') || ''}
                </tbody>
              </table>
            </div>

            <!-- Totales -->
            <div class="totals">
              <div class="totals-box">
                <div class="total-row">
                  <span>Subtotal:</span>
                  <span>${formatCurrency(printingPurchase.subtotal)}</span>
                </div>
                <div class="total-row">
                  <span>IVA (16%):</span>
                  <span>${formatCurrency(printingPurchase.tax)}</span>
                </div>
                <div class="total-row grand-total">
                  <span>TOTAL:</span>
                  <span>${formatCurrency(printingPurchase.total)}</span>
                </div>
              </div>
            </div>

            ${printingPurchase.notes ? `
            <div class="notes-section">
              <div class="section-title">Notas</div>
              <div class="notes-content">${printingPurchase.notes}</div>
            </div>
            ` : ''}
          </div>

          <div class="footer">
            <p>Impreso el ${new Date().toLocaleString('es-MX')}</p>
            <p>Este documento fue generado automáticamente por el sistema POS</p>
          </div>
        </div>
      </body>
      </html>
    `;

    setShowPrinterModal(false);
    
    // Imprimir usando PrinterSelector
    const result = await printToSelectedPrinter(
      printer,
      printHtml,
      printingPurchase.purchaseNumber
    );

    if (result.success) {
      toast.success('Documento enviado a impresora');
    } else {
      toast.error(`Error: ${result.message}`);
    }
    
    setPrintingPurchase(null);
  };

  const getAvailablePaymentStatuses = (purchase: Purchase) => {
    const today = new Date();
    const dueDate = new Date(purchase.dueDate);
    const isOverdue = today > dueDate;

    if (purchase.paymentStatus === 'paid') {
      return []; // No se puede cambiar
    } else if (purchase.paymentStatus === 'overdue') {
      return []; // No se puede cambiar
    } else if (purchase.paymentStatus === 'pending') {
      // De pending solo puede ir a "paid" o "overdue" (si está vencida)
      const options = ['paid'];
      if (isOverdue) {
        options.push('overdue');
      }
      return options;
    }
    return [];
  };

  const isPaymentStatusEditable = (purchase: Purchase) => {
    return getAvailablePaymentStatuses(purchase).length > 0;
  };

  const { subtotal, tax, total } = calculateTotals();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-100 sticky top-0 z-10">
        <div className="flex justify-between items-center px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.location.href = '/dashboard'}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-medium">Volver</span>
            </button>
            <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-2 rounded-xl shadow-lg">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                Compras
              </h1>
              <p className="text-xs text-slate-500">Registro de compras a proveedores</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.location.href = '/suppliers'}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-100 text-red-700 hover:bg-red-200 transition"
            >
              <Truck className="w-4 h-4" />
              <span className="text-sm font-medium">Proveedores</span>
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-medium hover:shadow-lg transition"
            >
              <Plus className="w-5 h-5" />
              <span>Nueva Compra</span>
            </button>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100">
              <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-yellow-500 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-bold">
                  {user?.fullName?.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="text-sm font-medium text-slate-700">{user?.fullName}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="p-6">
        {/* Barra de búsqueda */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por número de compra, proveedor o factura..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Tabla de compras */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-gradient-to-r from-slate-50 to-slate-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">N° Compra</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Fecha</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Vencimiento</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Proveedor</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase">Total</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase">Estado</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase">Pago</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPurchases.map((purchase) => (
                  <tr key={purchase.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 whitespace-nowrap font-mono text-sm font-medium text-slate-800">
                      {purchase.purchaseNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                      {formatDate(purchase.purchaseDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                      {formatDate(purchase.dueDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-800">
                      {purchase.supplier?.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-emerald-600">
                      {formatCurrency(purchase.total)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center gap-2">
                        {getStatusIcon(purchase.status)}
                        <span className={`px-2 py-1 rounded-lg text-xs font-medium ${getStatusColor(purchase.status)}`}>
                          {getStatusText(purchase.status)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {isPaymentStatusEditable(purchase) ? (
                        <select
                          value={purchase.paymentStatus}
                          onChange={(e) => updatePaymentStatus(purchase.id, e.target.value)}
                          className={`px-2 py-1 rounded-lg text-xs font-medium border-0 cursor-pointer ${getPaymentStatusColor(purchase.paymentStatus)}`}
                        >
                          <option value={purchase.paymentStatus}>{getPaymentStatusText(purchase.paymentStatus)}</option>
                          {getAvailablePaymentStatuses(purchase).map(status => (
                            <option key={status} value={status}>{getPaymentStatusText(status)}</option>
                          ))}
                        </select>
                      ) : (
                        <span className={`px-2 py-1 rounded-lg text-xs font-medium inline-block ${getPaymentStatusColor(purchase.paymentStatus)}`}>
                          {getPaymentStatusText(purchase.paymentStatus)}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        {purchase.status === 'pending' && (
                          <button
                            onClick={() => updatePurchaseStatus(purchase.id, 'shipped')}
                            className="text-blue-600 hover:text-blue-700 transition"
                            title="Marcar como enviado"
                          >
                            <Truck className="w-5 h-5" />
                          </button>
                        )}
                        {purchase.status === 'shipped' && (
                          <button
                            onClick={() => updatePurchaseStatus(purchase.id, 'completed')}
                            className="text-emerald-600 hover:text-emerald-700 transition"
                            title="Marcar como completado"
                          >
                            <CheckCircle className="w-5 h-5" />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setSelectedPurchase(purchase);
                            setShowDetailModal(true);
                          }}
                          className="text-red-600 hover:text-red-700 transition"
                          title="Ver detalles"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredPurchases.length === 0 && (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No se encontraron compras</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de nueva compra */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-8">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                  Nueva Compra
                </h2>
                <p className="text-sm text-slate-500 mt-1">Registrar compra a proveedor</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Proveedor *</label>
                  <select
                    required
                    value={formData.supplierId}
                    onChange={(e) => {
                      const supplierId = e.target.value;
                      setFormData({...formData, supplierId});
                      setCurrentItem({...currentItem, productId: ''});
                      if (supplierId) {
                        loadSupplierProducts(supplierId);
                      }
                    }}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">Seleccione un proveedor</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Número de factura</label>
                  <input
                    type="text"
                    value={formData.invoiceNumber}
                    onChange={(e) => setFormData({...formData, invoiceNumber: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="Ej: FACT-001"
                  />
                </div>
              </div>

              {/* Agregar productos */}
              <div className="bg-slate-50 rounded-xl p-4 mb-6">
                <h3 className="font-semibold text-slate-800 mb-3">Agregar Productos</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-600 mb-1">Producto</label>
                    <select
                      value={currentItem.productId}
                      onChange={(e) => setCurrentItem({...currentItem, productId: e.target.value})}
                      disabled={!formData.supplierId}
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100 disabled:text-slate-500"
                    >
                      <option value="">
                        {!formData.supplierId ? 'Seleccione proveedor primero' : 'Seleccione un producto'}
                      </option>
                      {(formData.supplierId ? supplierProducts : []).map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Cantidad</label>
                    <input
                      type="number"
                      placeholder="Ej: 10"
                      value={currentItem.quantity}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCurrentItem({...currentItem, quantity: val === '' ? 0 : parseInt(val)});
                      }}
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      min="1"
                      step="1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Costo unitario</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500 font-medium">$</span>
                      <input
                        type="number"
                        placeholder="0.00"
                        value={currentItem.unitCost === 0 ? '' : currentItem.unitCost}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCurrentItem({...currentItem, unitCost: val === '' ? 0 : parseFloat(val)});
                        }}
                        className="w-full pl-8 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        min="0"
                        step="0.01"
                      />
                    </div>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={addItemToPurchase}
                      className="w-full bg-emerald-600 text-white py-2.5 rounded-xl hover:bg-emerald-700 transition font-medium"
                    >
                      Agregar
                    </button>
                  </div>
                </div>
              </div>

              {/* Lista de productos */}
              {formData.items.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-semibold text-slate-800 mb-3">Productos de la compra</h3>
                  <div className="space-y-2">
                    {formData.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                        <div className="flex-1">
                          <p className="font-medium text-slate-800">{item.productName}</p>
                          <div className="flex gap-4 text-sm text-slate-500 mt-1">
                            <span>Cantidad: {item.quantity}</span>
                            <span>Costo unitario: ${item.unitCost.toFixed(2)}</span>
                            <span>Subtotal: ${item.subtotal.toFixed(2)}</span>
                            <span>IVA: ${item.tax.toFixed(2)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <p className="font-semibold text-emerald-600">${item.total.toFixed(2)}</p>
                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="text-red-500 hover:text-red-600 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Totales */}
              {formData.items.length > 0 && (
                <div className="bg-slate-50 rounded-xl p-4 mb-6">
                  <div className="space-y-2 text-right">
                    <div className="flex justify-end gap-4">
                      <span className="text-slate-600">Subtotal:</span>
                      <span className="font-medium">{formatCurrency(subtotal)}</span>
                    </div>
                    <div className="flex justify-end gap-4">
                      <span className="text-slate-600">IVA (16%):</span>
                      <span className="font-medium">{formatCurrency(tax)}</span>
                    </div>
                    <div className="flex justify-end gap-4 pt-2 border-t border-slate-200">
                      <span className="text-lg font-bold text-slate-800">Total:</span>
                      <span className="text-lg font-bold text-emerald-600">{formatCurrency(total)}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">Notas</label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Observaciones de la compra..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isLoading || formData.items.length === 0}
                  className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-medium hover:shadow-lg transition disabled:opacity-50"
                >
                  {isLoading ? 'Registrando...' : 'Registrar Compra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de detalle de compra */}
      {showDetailModal && selectedPurchase && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full my-8">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Detalle de Compra</h2>
                <p className="text-sm text-slate-500">N° {selectedPurchase.purchaseNumber}</p>
              </div>
             <div className="flex items-center gap-2">
               <button
                 onClick={() => handlePrintPurchase(selectedPurchase)}
                 className="p-2 rounded-lg hover:bg-blue-100 transition text-blue-600"
                 title="Imprimir orden"
               >
                 <Printer className="w-5 h-5" />
               </button>
               <button
                 onClick={() => setShowDetailModal(false)}
                 className="p-2 rounded-lg hover:bg-slate-100 transition"
               >
                 <X className="w-5 h-5 text-slate-500" />
               </button>
             </div>
           </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-500">Proveedor</p>
                  <p className="font-medium text-slate-800">{selectedPurchase.supplier?.name}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-500">Fecha</p>
                  <p className="font-medium text-slate-800">{formatDate(selectedPurchase.purchaseDate)}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-500">Fecha de Vencimiento</p>
                  <p className="font-medium text-slate-800">{formatDate(selectedPurchase.dueDate)}</p>
                </div>
                {selectedPurchase.invoiceNumber && (
                  <div className="bg-slate-50 rounded-xl p-4">
                    <p className="text-sm text-slate-500">N° Factura</p>
                    <p className="font-medium text-slate-800">{selectedPurchase.invoiceNumber}</p>
                  </div>
                )}
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-500">Registrado por</p>
                  <p className="font-medium text-slate-800">{selectedPurchase.user?.fullName}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-500">Estado</p>
                  <div className="flex items-center gap-2 mt-1">
                    {getStatusIcon(selectedPurchase.status)}
                    <span className={`px-2 py-1 rounded-lg text-xs font-medium ${getStatusColor(selectedPurchase.status)}`}>
                      {getStatusText(selectedPurchase.status)}
                    </span>
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-500">Estatus de Pago</p>
                  <div className="flex items-center gap-2 mt-1">
                    {getPaymentStatusIcon(selectedPurchase.paymentStatus)}
                    <span className={`px-2 py-1 rounded-lg text-xs font-medium ${getPaymentStatusColor(selectedPurchase.paymentStatus)}`}>
                      {getPaymentStatusText(selectedPurchase.paymentStatus)}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-slate-800 mb-3">Productos</h3>
                <div className="space-y-2">
                  {selectedPurchase.items?.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                      <div>
                        <p className="font-medium text-slate-800">{item.productName}</p>
                        <p className="text-sm text-slate-500">
                          {item.quantity} x {formatCurrency(item.unitCost)}
                        </p>
                      </div>
                      <p className="font-semibold text-emerald-600">{formatCurrency(item.total)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-4">
                <div className="space-y-2 text-right">
                  <div className="flex justify-end gap-4">
                    <span className="text-slate-600">Subtotal:</span>
                    <span className="font-medium">{formatCurrency(selectedPurchase.subtotal)}</span>
                  </div>
                  <div className="flex justify-end gap-4">
                    <span className="text-slate-600">IVA (16%):</span>
                    <span className="font-medium">{formatCurrency(selectedPurchase.tax)}</span>
                  </div>
                  <div className="flex justify-end gap-4 pt-2 border-t border-slate-200">
                    <span className="text-lg font-bold text-slate-800">Total:</span>
                    <span className="text-lg font-bold text-emerald-600">{formatCurrency(selectedPurchase.total)}</span>
                  </div>
                </div>
              </div>

              {selectedPurchase.notes && (
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-500">Notas</p>
                  <p className="text-sm text-slate-700 mt-1">{selectedPurchase.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* PrinterSelector Modal */}
      {showPrinterModal && printingPurchase && (
        <PrinterSelector
          isOpen={showPrinterModal}
          onClose={() => {
            setShowPrinterModal(false);
            setPrintingPurchase(null);
          }}
          onSelect={handlePrinterSelected}
          documentType="purchase"
          documentNumber={printingPurchase.purchaseNumber}
        />
      )}
    </div>
  );
};

export default Purchases;
