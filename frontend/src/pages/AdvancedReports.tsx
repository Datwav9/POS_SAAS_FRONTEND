import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  TrendingUp,
  Package,
  Users,
  DollarSign,
  Download,
  Calendar,
  BarChart,
  Clock,
  ArrowLeft
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const AdvancedReports = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('sales');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [reportData, setReportData] = useState<any>(null);

  // Función para cargar el reporte (sin limpiar datos primero)
  const loadReport = async () => {
    setIsLoading(true);
    try {
      let endpoint = '';
      switch (activeTab) {
        case 'sales':
          endpoint = '/reports/sales';
          break;
        case 'products':
          endpoint = '/reports/top-products';
          break;
        case 'customers':
          endpoint = '/reports/top-customers';
          break;
        case 'profit':
          endpoint = '/reports/profit';
          break;
        case 'inventory':
          endpoint = '/reports/inventory';
          break;
        case 'hourly':
          endpoint = '/reports/by-hour';
          break;
        case 'weekly':
          endpoint = '/reports/by-weekday';
          break;
        default:
          endpoint = '/reports/sales';
      }

      const params = new URLSearchParams();
      if (dateRange.startDate) params.append('startDate', dateRange.startDate);
      if (dateRange.endDate) params.append('endDate', dateRange.endDate);

      const response = await api.get(`${endpoint}?${params.toString()}`);
      setReportData(response.data);
    } catch (error) {
      console.error('Error loading report:', error);
      toast.error('Error al cargar reporte');
      setReportData(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Cambiar de pestaña y cargar inmediatamente
  const handleTabChange = async (tabId: string) => {
    if (tabId === activeTab) return; // No hacer nada si es la misma pestaña
    setActiveTab(tabId);
    // Cargar datos inmediatamente después de cambiar el tab
    await loadReport();
  };

  // Generar reporte con los filtros actuales
  const handleGenerateReport = async () => {
    await loadReport();
  };

  // Cargar datos al iniciar
  useEffect(() => {
    loadReport();
  }, []);

  const exportToPDF = async () => {
    try {
      const params = new URLSearchParams();
      params.append('type', activeTab);
      if (dateRange.startDate) params.append('startDate', dateRange.startDate);
      if (dateRange.endDate) params.append('endDate', dateRange.endDate);

      const response = await api.get(`/reports/export-pdf?${params.toString()}`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `reporte_${activeTab}_${new Date().toISOString().split('T')[0]}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Reporte PDF generado');
    } catch (error) {
      console.error('Error exporting PDF:', error);
      toast.error('Error al generar PDF');
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2
    }).format(value);
  };

  const renderReport = () => {
    if (!reportData) {
      return (
        <div className="text-center py-12">
          <BarChart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">Selecciona filtros y genera un reporte</p>
        </div>
      );
    }

    switch (activeTab) {
      case 'sales':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-4 text-white">
                <p className="text-sm opacity-90">Total Ventas</p>
                <p className="text-2xl font-bold">{reportData.summary?.totalSales || 0}</p>
              </div>
              <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-4 text-white">
                <p className="text-sm opacity-90">Ingresos Totales</p>
                <p className="text-2xl font-bold">{formatCurrency(reportData.summary?.totalRevenue || 0)}</p>
              </div>
              <div className="bg-gradient-to-r from-amber-500 to-orange-600 rounded-xl p-4 text-white">
                <p className="text-sm opacity-90">Ticket Promedio</p>
                <p className="text-2xl font-bold">{formatCurrency(reportData.summary?.averageTicket || 0)}</p>
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 border border-slate-100">
              <h3 className="font-semibold mb-3">Ventas por Método de Pago</h3>
              <div className="space-y-2">
                {Object.entries(reportData.summary?.paymentsByMethod || {}).map(([method, amount]) => (
                  <div key={method} className="flex justify-between items-center">
                    <span className="capitalize">
                      {method === 'cash' ? 'Efectivo' :
                        method === 'card' ? 'Tarjeta' :
                          method === 'transfer' ? 'Transferencia' : 'Crédito'}
                    </span>
                    <span className="font-semibold">{formatCurrency(Number(amount))}</span>
                  </div>
                ))}
              </div>
            </div>

            {reportData.salesByDay && reportData.salesByDay.length > 0 && (
              <div className="bg-white rounded-xl p-4 border border-slate-100">
                <h3 className="font-semibold mb-3">Ventas por Día</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {reportData.salesByDay.map((day: any) => (
                    <div key={day.date} className="flex justify-between items-center border-b border-slate-100 pb-2">
                      <span>{day.date}</span>
                      <div className="flex gap-4">
                        <span className="text-sm text-slate-500">{day.sales} ventas</span>
                        <span className="font-semibold">{formatCurrency(day.revenue)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );

      case 'products':
        const productsData = Array.isArray(reportData) ? reportData : [];
        if (productsData.length === 0) {
          return (
            <div className="text-center py-12">
              <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No hay datos de productos</p>
            </div>
          );
        }
        return (
          <div className="bg-white rounded-xl overflow-hidden border border-slate-100">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Producto</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase">Cantidad</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase">Ingresos</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase">Precio Prom.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productsData.map((item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 text-sm font-medium text-slate-800">{item.productName}</td>
                      <td className="px-4 py-3 text-sm text-right">{item.totalQuantity}</td>
                      <td className="px-4 py-3 text-sm text-right text-emerald-600 font-semibold">{formatCurrency(Number(item.totalRevenue))}</td>
                      <td className="px-4 py-3 text-sm text-right">{formatCurrency(Number(item.averagePrice))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'customers':
        const customersData = Array.isArray(reportData) ? reportData : [];
        if (customersData.length === 0) {
          return (
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No hay datos de clientes</p>
            </div>
          );
        }
        return (
          <div className="bg-white rounded-xl overflow-hidden border border-slate-100">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Cliente</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase">Compras</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase">Total Gastado</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase">Ticket Prom.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customersData.map((item: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 text-sm font-medium text-slate-800">
                        {item.customerName} {item.customerLastName || ''}
                      </td>
                      <td className="px-4 py-3 text-sm text-right">{item.totalPurchases}</td>
                      <td className="px-4 py-3 text-sm text-right text-emerald-600 font-semibold">{formatCurrency(Number(item.totalSpent))}</td>
                      <td className="px-4 py-3 text-sm text-right">{formatCurrency(Number(item.averageTicket))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'profit':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-6 text-white">
              <p className="text-sm opacity-90">Ingresos Totales</p>
              <p className="text-3xl font-bold">{formatCurrency(reportData.summary?.totalRevenue || 0)}</p>
            </div>
            <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-xl p-6 text-white">
              <p className="text-sm opacity-90">Costo Total</p>
              <p className="text-3xl font-bold">{formatCurrency(reportData.summary?.totalCost || 0)}</p>
            </div>
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-6 text-white">
              <p className="text-sm opacity-90">Utilidad Neta</p>
              <p className="text-3xl font-bold">{formatCurrency(reportData.summary?.totalProfit || 0)}</p>
            </div>
            <div className="bg-gradient-to-r from-cyan-500 to-blue-500 rounded-xl p-6 text-white">
              <p className="text-sm opacity-90">Margen de Utilidad</p>
              <p className="text-3xl font-bold">{reportData.summary?.profitMargin || 0}%</p>
            </div>
          </div>
        );

      case 'inventory':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl p-4 border border-slate-100">
                <p className="text-sm text-slate-500">Total Productos</p>
                <p className="text-2xl font-bold">{reportData.summary?.totalProducts || 0}</p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-slate-100">
                <p className="text-sm text-slate-500">Valor Inventario</p>
                <p className="text-2xl font-bold">{formatCurrency(reportData.summary?.totalValue || 0)}</p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-slate-100">
                <p className="text-sm text-slate-500">Stock Bajo</p>
                <p className="text-2xl font-bold text-orange-600">{reportData.summary?.lowStockCount || 0}</p>
              </div>
            </div>

            {reportData.lowStockProducts && reportData.lowStockProducts.length > 0 && (
              <div className="bg-orange-50 rounded-xl p-4 border border-orange-200">
                <h3 className="font-semibold mb-3 text-orange-700">⚠️ Productos con Stock Bajo</h3>
                <div className="space-y-2">
                  {reportData.lowStockProducts.map((product: any) => (
                    <div key={product.id} className="flex justify-between items-center border-b border-orange-100 pb-2">
                      <span className="text-orange-800">{product.name}</span>
                      <span className="font-medium text-orange-600">{product.stock} unidades</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {reportData.productsByCategory && reportData.productsByCategory.length > 0 && (
              <div className="bg-white rounded-xl p-4 border border-slate-100">
                <h3 className="font-semibold mb-3">Productos por Categoría</h3>
                <div className="space-y-2">
                  {reportData.productsByCategory.map((cat: any) => (
                    <div key={cat.category} className="flex justify-between items-center">
                      <span>{cat.category}</span>
                      <span className="text-sm text-slate-500">{cat.count} productos</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );

      case 'hourly':
        const hourlyData = Array.isArray(reportData) ? reportData : [];
        if (hourlyData.length === 0) {
          return (
            <div className="text-center py-12">
              <Clock className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No hay datos de ventas por hora</p>
            </div>
          );
        }
        return (
          <div className="bg-white rounded-xl p-4 border border-slate-100">
            <h3 className="font-semibold mb-3">Ventas por Hora</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {hourlyData.map((item: any) => (
                <div key={item.hour} className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <span className="font-medium">{item.hour}:00 - {item.hour}:59</span>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-slate-500">{item.count} ventas</span>
                    <span className="font-semibold text-emerald-600">{formatCurrency(Number(item.revenue))}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'weekly':
        const weeklyData = Array.isArray(reportData) ? reportData : [];
        if (weeklyData.length === 0) {
          return (
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No hay datos de ventas por día</p>
            </div>
          );
        }
        const weekOrder = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
        const orderedData = [...weeklyData].sort((a, b) => {
          return weekOrder.indexOf(a.weekdayName) - weekOrder.indexOf(b.weekdayName);
        });
        return (
          <div className="bg-white rounded-xl p-4 border border-slate-100">
            <h3 className="font-semibold mb-3">Ventas por Día de la Semana</h3>
            <div className="space-y-2">
              {orderedData.map((item: any) => (
                <div key={item.weekday} className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <span className="font-medium">{item.weekdayName}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-slate-500">{item.count} ventas</span>
                    <span className="font-semibold text-emerald-600">{formatCurrency(Number(item.revenue))}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      default:
        return <p className="text-center text-slate-500 py-8">Selecciona un reporte</p>;
    }
  };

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
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-2 rounded-xl shadow-lg">
              <BarChart className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Reportes Avanzados
              </h1>
              <p className="text-xs text-slate-500">Análisis detallados de tu negocio</p>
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
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6">
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Desde</label>
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                className="px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Hasta</label>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                className="px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              onClick={handleGenerateReport}
              className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:shadow-md transition"
            >
              Generar Reporte
            </button>
            <button
              onClick={exportToPDF}
              className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-lg hover:shadow-md transition flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Exportar PDF
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {[
            { id: 'sales', label: '📊 Ventas', icon: TrendingUp },
            { id: 'products', label: '🏷️ Productos', icon: Package },
            { id: 'customers', label: '👥 Clientes', icon: Users },
            { id: 'profit', label: '💰 Utilidades', icon: DollarSign },
            { id: 'inventory', label: '📦 Inventario', icon: Package },
            { id: 'hourly', label: '⏰ Por Hora', icon: Clock },
            { id: 'weekly', label: '📅 Por Día', icon: Calendar }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all duration-200 ${activeTab === tab.id
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Contenido del reporte */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : (
          renderReport()
        )}
      </div>
    </div>
  );
};

export default AdvancedReports;