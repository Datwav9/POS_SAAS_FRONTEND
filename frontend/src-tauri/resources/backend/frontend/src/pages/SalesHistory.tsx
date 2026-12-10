import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  ArrowLeft, 
  Search, 
  Calendar,
  Eye,
  Printer,
  Download,
  ChevronLeft,
  ChevronRight,
  X,
  User
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import PrintService from '../services/printService';
import TicketPreview from '../components/TicketPreview';

interface Sale {
  id: string;
  ticketNumber: string;
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
  };
  customer: {  // ← Agregar la información del cliente
    id: string;
    name: string;
    lastName: string;
    email: string;
    phone: string;
  } | null;
  items: SaleItem[];
}

interface SaleItem {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  tax: number;
  total: number;
}

const SalesHistory = () => {
  const { user } = useAuth();
  const [sales, setSales] = useState<Sale[]>([]);
  const [filteredSales, setFilteredSales] = useState<Sale[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showTicketPreview, setShowTicketPreview] = useState(false);
  
  // Filtros
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('all');
  const [status, setStatus] = useState('all');
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadSales();
  }, []);

  useEffect(() => {
    filterSales();
  }, [search, startDate, endDate, paymentMethod, status, sales]);

  const loadSales = async () => {
    try {
      const response = await api.get('/sales');
      setSales(response.data);
      setFilteredSales(response.data);
    } catch (error) {
      toast.error('Error al cargar ventas');
    } finally {
      setIsLoading(false);
    }
  };

  const filterSales = () => {
    let filtered = [...sales];

    // Búsqueda por ticket, cliente o cajero
    if (search) {
      filtered = filtered.filter(sale => 
        sale.ticketNumber.toLowerCase().includes(search.toLowerCase()) ||
        sale.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
        sale.customer?.lastName?.toLowerCase().includes(search.toLowerCase()) ||
        sale.user?.fullName?.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Filtro por fecha
    if (startDate) {
      filtered = filtered.filter(sale => 
        new Date(sale.createdAt) >= new Date(startDate)
      );
    }
    if (endDate) {
      filtered = filtered.filter(sale => 
        new Date(sale.createdAt) <= new Date(endDate)
      );
    }

    // Filtro por método de pago
    if (paymentMethod !== 'all') {
      filtered = filtered.filter(sale => sale.paymentMethod === paymentMethod);
    }

    // Filtro por estado
    if (status !== 'all') {
      filtered = filtered.filter(sale => sale.status === status);
    }

    // Ordenar por fecha (más reciente primero)
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    setFilteredSales(filtered);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setStartDate('');
    setEndDate('');
    setPaymentMethod('all');
    setStatus('all');
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2
    }).format(value);
  };

  const getPaymentMethodLabel = (method: string) => {
    const methods: { [key: string]: { label: string; color: string } } = {
      cash: { label: 'Efectivo', color: 'bg-emerald-100 text-emerald-700' },
      card: { label: 'Tarjeta', color: 'bg-blue-100 text-blue-700' },
      transfer: { label: 'Transferencia', color: 'bg-purple-100 text-purple-700' },
      credit: { label: 'Crédito', color: 'bg-amber-100 text-amber-700' }
    };
    return methods[method] || { label: method, color: 'bg-gray-100 text-gray-700' };
  };

  const getStatusLabel = (status: string) => {
    const statuses: { [key: string]: { label: string; color: string } } = {
      completed: { label: 'Completada', color: 'bg-emerald-100 text-emerald-700' },
      cancelled: { label: 'Cancelada', color: 'bg-red-100 text-red-700' },
      refunded: { label: 'Reembolsada', color: 'bg-yellow-100 text-yellow-700' },
      pending: { label: 'Pendiente', color: 'bg-orange-100 text-orange-700' }
    };
    return statuses[status] || { label: status, color: 'bg-gray-100 text-gray-700' };
  };

  const getCustomerName = (customer: Sale['customer']) => {
    if (!customer) return 'Mostrador';
    return `${customer.name} ${customer.lastName || ''}`.trim();
  };

  // Paginación
  const totalPages = Math.ceil(filteredSales.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedSales = filteredSales.slice(startIndex, startIndex + itemsPerPage);

  const handleViewDetails = (sale: Sale) => {
    setSelectedSale(sale);
    setShowDetailModal(true);
  };

  const handleDownloadPDF = (sale: Sale) => {
    setSelectedSale(sale);
    setTimeout(() => {
      setShowTicketPreview(true);
    }, 50);
  };

  const handlePrintTicket = async (sale: Sale) => {
    try {
      const ticketData = {
        ticketNumber: sale.ticketNumber,
        date: format(new Date(sale.createdAt), 'dd/MM/yyyy HH:mm:ss', { locale: es }),
        customerName: sale.customer ? `${sale.customer.name} ${sale.customer.lastName || ''}` : 'Mostrador',
        customerPhone: sale.customer?.phone || '',
        customerEmail: sale.customer?.email || '',
        items: sale.items.map(item => ({
          name: item.productName,
          quantity: item.quantity,
          price: item.unitPrice,
          total: item.total
        })),
        subtotal: sale.subtotal,
        tax: sale.tax,
        total: sale.total,
        paymentMethod: sale.paymentMethod,
        seller: sale.user?.fullName || 'N/A'
      };
      
      toast.loading('Enviando a impresora...', { id: 'print' });
      await PrintService.printTicket(ticketData);
      toast.success('Ticket impreso correctamente', { id: 'print' });
    } catch (error) {
      toast.error('Error al imprimir. Verifica la impresora.', { id: 'print' });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Cargando historial de ventas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-100 sticky top-0 z-10">
        <div className="flex justify-between items-center px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.location.href = '/dashboard'}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all duration-200"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-medium">Volver</span>
            </button>
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-2 rounded-xl shadow-lg">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Historial de Ventas
              </h1>
              <p className="text-xs text-slate-500">Todas las transacciones realizadas</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100">
              <div className="w-8 h-8 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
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
        {/* Filtros */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 mb-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-slate-700 mb-2">Buscar</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Ticket, cliente o cajero..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="w-48">
              <label className="block text-sm font-medium text-slate-700 mb-2">Desde</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="w-48">
              <label className="block text-sm font-medium text-slate-700 mb-2">Hasta</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="w-40">
              <label className="block text-sm font-medium text-slate-700 mb-2">Método</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">Todos</option>
                <option value="cash">Efectivo</option>
                <option value="card">Tarjeta</option>
                <option value="transfer">Transferencia</option>
                <option value="credit">Crédito</option>
              </select>
            </div>

            <div className="w-40">
              <label className="block text-sm font-medium text-slate-700 mb-2">Estado</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">Todos</option>
                <option value="completed">Completadas</option>
                <option value="cancelled">Canceladas</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                Limpiar
              </button>
            </div>
          </div>
        </div>

        {/* Tabla de ventas */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-gradient-to-r from-slate-50 to-slate-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Ticket</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Fecha</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Cliente</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Atendido por</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase">Total</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase">Método</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase">Estado</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedSales.map((sale) => {
                  const payment = getPaymentMethodLabel(sale.paymentMethod);
                  const statusLabel = getStatusLabel(sale.status);
                  return (
                    <tr key={sale.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-mono text-sm font-medium text-slate-800">
                          {sale.ticketNumber}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                        {format(new Date(sale.createdAt), 'dd/MM/yyyy HH:mm', { locale: es })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-slate-400" />
                          <span className="text-sm font-medium text-slate-800">
                            {getCustomerName(sale.customer)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                        {sale.user?.fullName || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right font-semibold text-indigo-600">
                        {formatCurrency(sale.total)}
                       </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className={`px-2 py-1 rounded-lg text-xs font-medium ${payment.color}`}>
                          {payment.label}
                        </span>
                       </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className={`px-2 py-1 rounded-lg text-xs font-medium ${statusLabel.color}`}>
                          {statusLabel.label}
                        </span>
                       </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <button
                          onClick={() => handleViewDetails(sale)}
                          className="text-indigo-600 hover:text-indigo-700 mr-3 transition-colors"
                          title="Ver detalles"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                       </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredSales.length === 0 && (
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No se encontraron ventas</p>
            </div>
          )}

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center px-6 py-4 border-t border-slate-100">
              <p className="text-sm text-slate-500">
                Mostrando {startIndex + 1} - {Math.min(startIndex + itemsPerPage, filteredSales.length)} de {filteredSales.length}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="px-4 py-2 bg-indigo-600 text-white rounded-lg">
                  {currentPage}
                </span>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Detalles - Actualizado con información del cliente */}
      {showDetailModal && selectedSale && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="sticky top-0 bg-white border-b border-slate-100 p-6 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold text-slate-800">Detalle de Venta</h3>
                <p className="text-sm text-slate-500">Ticket: {selectedSale.ticketNumber}</p>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-2 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Información general */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-500">Fecha</p>
                  <p className="font-medium text-slate-800">
                    {format(new Date(selectedSale.createdAt), 'dd/MM/yyyy HH:mm:ss', { locale: es })}
                  </p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-500">Atendido por</p>
                  <p className="font-medium text-slate-800">{selectedSale.user?.fullName || 'N/A'}</p>
                </div>
                
                {/* Información del cliente - NUEVO */}
                <div className="bg-indigo-50 rounded-xl p-4 col-span-2">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="w-4 h-4 text-indigo-600" />
                    <p className="text-sm font-semibold text-indigo-700">Cliente</p>
                  </div>
                  {selectedSale.customer ? (
                    <div className="space-y-1">
                      <p className="font-medium text-slate-800">
                        {selectedSale.customer.name} {selectedSale.customer.lastName || ''}
                      </p>
                      {selectedSale.customer.email && (
                        <p className="text-sm text-slate-600">Email: {selectedSale.customer.email}</p>
                      )}
                      {selectedSale.customer.phone && (
                        <p className="text-sm text-slate-600">Teléfono: {selectedSale.customer.phone}</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-slate-600">Venta de mostrador (sin cliente registrado)</p>
                  )}
                </div>

                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-500">Método de pago</p>
                  <p className="font-medium text-slate-800">
                    {getPaymentMethodLabel(selectedSale.paymentMethod).label}
                  </p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-500">Estado</p>
                  <p className="font-medium text-slate-800">
                    {getStatusLabel(selectedSale.status).label}
                  </p>
                </div>
              </div>

              {/* Productos */}
              <div>
                <h4 className="font-semibold text-slate-800 mb-3">Productos</h4>
                <div className="space-y-2">
                  {selectedSale.items?.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                      <div>
                        <p className="font-medium text-slate-800">{item.productName}</p>
                        <p className="text-sm text-slate-500">
                          {item.quantity} x {formatCurrency(item.unitPrice)}
                        </p>
                      </div>
                      <p className="font-semibold text-indigo-600">{formatCurrency(item.total)}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totales */}
              <div className="border-t border-slate-100 pt-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Subtotal</span>
                    <span className="text-slate-800">{formatCurrency(selectedSale.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">IVA (16%)</span>
                    <span className="text-slate-800">{formatCurrency(selectedSale.tax)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold pt-2">
                    <span className="text-slate-800">Total</span>
                    <span className="text-indigo-600">{formatCurrency(selectedSale.total)}</span>
                  </div>
                </div>
              </div>

              {/* Botones */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => handleDownloadPDF(selectedSale)}
                  className="flex-1 py-2.5 bg-blue-100 text-blue-700 rounded-xl font-medium hover:bg-blue-200 transition flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Descargar PDF
                </button>
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    handlePrintTicket(selectedSale);
                  }}
                  className="flex-1 py-2.5 bg-green-100 text-green-700 rounded-xl font-medium hover:bg-green-200 transition flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir
                </button>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="flex-1 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ticket Preview Modal */}
      {showTicketPreview && selectedSale && (
        <TicketPreview
          ticketData={{
            ticketNumber: selectedSale.ticketNumber,
            date: format(new Date(selectedSale.createdAt), 'dd/MM/yyyy HH:mm:ss', { locale: es }),
            customerName: selectedSale.customer ? `${selectedSale.customer.name} ${selectedSale.customer.lastName || ''}` : 'Mostrador',
            customerPhone: selectedSale.customer?.phone || '',
            customerEmail: selectedSale.customer?.email || '',
            items: selectedSale.items.map(item => ({
              name: item.productName,
              quantity: item.quantity,
              price: item.unitPrice,
              total: item.total
            })),
            subtotal: selectedSale.subtotal,
            tax: selectedSale.tax,
            total: selectedSale.total,
            paymentMethod: selectedSale.paymentMethod,
            seller: selectedSale.user?.fullName || 'N/A'
          }}
          onPrint={async () => {
           await handlePrintTicket(selectedSale);
            setShowTicketPreview(false);
          }}
          onClose={() => setShowTicketPreview(false)}
        />
      )}
    </div>
  );
};

export default SalesHistory;