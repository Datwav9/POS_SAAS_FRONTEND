import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  Banknote,
  DollarSign,
  BarChart3,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  TrendingUp,
  AlertCircle,
  Sparkles,
  Package
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface DrawerStats {
  totalSales: number;
  totalRevenue: number;
  totalTax: number;
  initialAmount: number;
  expectedCashAmount: number;
  cashSales: number;
  cardSales: number;
  transferSales: number;
  creditPayments: number;
  creditPaymentsCash: number;
  paymentsByMethod: {
    cash: number;
    card: number;
    transfer: number;
  };
}

interface ReorderSuggestion {
  supplier: {
    id: string;
    name: string;
    phone?: string;
    email?: string;
  };
  products: Array<{
    id: string;
    name: string;
    barcode: string;
    cost: number;
    currentStock: number;
    category: string;
    quantityNeeded?: number;
  }>;
}

interface ActiveDrawer {
  id: string;
  initialAmount: number;
  expectedAmount: number;
  openedAt: string;
  status: string;
}

const formatNumber = (value: number | string | undefined): number => {
  if (value === undefined || value === null) return 0;
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return isNaN(num) ? 0 : num;
};

const CashDrawer = () => {
  const { user, logout, checkDrawerStatus } = useAuth();
  const navigate = useNavigate();
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer | null>(null);
  const [stats, setStats] = useState<DrawerStats | null>(null);
  const [initialAmount, setInitialAmount] = useState<number>(0);
  const [actualCashAmount, setActualCashAmount] = useState<number>(0);
  const [closingNotes, setClosingNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showOrdersConfirmation, setShowOrdersConfirmation] = useState(false);
  const [reorderSuggestions, setReorderSuggestions] = useState<ReorderSuggestion[]>([]);
  const [reorderAvailable, setReorderAvailable] = useState(false);
  const [orderQuantities, setOrderQuantities] = useState<{ [key: string]: number }>({});
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<ReorderSuggestion | null>(null);

  useEffect(() => {
    checkActiveDrawer();
  }, []);

  const checkActiveDrawer = async () => {
    try {
      const response = await api.get('/cash-drawer/active');
      const drawerData = response.data.drawer;
      const statsData = response.data.stats;
      
      setActiveDrawer({
        ...drawerData,
        initialAmount: formatNumber(drawerData.initialAmount),
        expectedAmount: formatNumber(drawerData.expectedAmount)
      });
      
      setStats({
        totalSales: formatNumber(statsData.totalSales),
        totalRevenue: formatNumber(statsData.totalRevenue),
        totalTax: formatNumber(statsData.totalTax),
        initialAmount: formatNumber(statsData.initialAmount),
        expectedCashAmount: formatNumber(statsData.expectedCashAmount),
        cashSales: formatNumber(statsData.cashSales),
        cardSales: formatNumber(statsData.cardSales),
        transferSales: formatNumber(statsData.transferSales),
        creditPayments: formatNumber(statsData.creditPayments),
        creditPaymentsCash: formatNumber(statsData.creditPaymentsCash),
        paymentsByMethod: {
          cash: formatNumber(statsData.paymentsByMethod.cash),
          card: formatNumber(statsData.paymentsByMethod.card),
          transfer: formatNumber(statsData.paymentsByMethod.transfer)
        }
      });
      
      setActualCashAmount(formatNumber(statsData.expectedCashAmount));
    } catch (error: any) {
      if (error.response?.status !== 404) {
        console.error('Error:', error);
      }
    }
  };

  const handleOpenDrawer = async () => {
    if (initialAmount < 0) {
      toast.error('El monto inicial no puede ser negativo');
      return;
    }

    setIsLoading(true);
    try {
      await api.post('/cash-drawer/open', { initialAmount });
      toast.success('Caja abierta exitosamente');
      await checkDrawerStatus();
      navigate('/pos');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al abrir caja');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseDrawer = async () => {
    if (actualCashAmount < 0) {
      toast.error('El monto en efectivo no puede ser negativo');
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.post('/cash-drawer/close', {
        actualAmount: actualCashAmount,
        notes: closingNotes
      });
      
      toast.success('Caja cerrada exitosamente');
      
      const report = response.data.report.summary;
      toast.success(
        `Cierre completado - Efectivo: $${formatNumber(report.actualAmount).toFixed(2)} | ` +
        `Diferencia: $${formatNumber(report.difference).toFixed(2)} (${report.differenceStatus})`
      );
      
      // Guardar sugerencias de reorden
      setReorderAvailable(response.data.reorderAvailable || false);
      setReorderSuggestions(response.data.reorderSuggestions || []);
      
      setShowCloseModal(false);
      setActiveDrawer(null);
      setStats(null);
      setActualCashAmount(0);
      setClosingNotes('');
      
      // Mostrar modal de confirmación de pedidos
      setShowOrdersConfirmation(true);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al cerrar caja');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinishDrawer = () => {
    setTimeout(() => {
      logout();
      navigate('/login');
    }, 500);
  };

  const handleCreateOrders = async () => {
    if (!selectedSupplier) return;

    setIsLoading(true);
    try {
      const items = selectedSupplier.products
        .filter(p => (orderQuantities[p.id] || 0) > 0)
        .map(p => ({
          productId: p.id,
          productName: p.name,
          quantity: orderQuantities[p.id] || 0,
          unitCost: p.cost
        }));

      if (items.length === 0) {
        toast.error('Seleccione al menos un producto');
        setIsLoading(false);
        return;
      }

      const response = await api.post('/purchases', {
        supplierId: selectedSupplier.supplier.id,
        items,
        notes: `Generado automáticamente al cierre de caja`
      });

      toast.success('Orden de compra creada exitosamente');
      
      // Limpiar cantidades y buscar si hay más proveedores
      setOrderQuantities({});
      const remainingSuggestions = reorderSuggestions.filter(
        s => s.supplier.id !== selectedSupplier.supplier.id
      );

      if (remainingSuggestions.length > 0) {
        setReorderSuggestions(remainingSuggestions);
        setSelectedSupplier(remainingSuggestions[0]);
        setShowOrderForm(true);
      } else {
        setShowOrderForm(false);
        setShowOrdersConfirmation(false);
        handleFinishDrawer();
      }
    } catch (error: any) {
      console.error('Error al crear orden:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Error al crear orden';
      toast.error(errorMsg);
      console.log('Response data:', error.response?.data);
      console.log('Status:', error.response?.status);
    } finally {
      setIsLoading(false);
    }
  };

  const difference = stats && actualCashAmount ? actualCashAmount - stats.expectedCashAmount : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header Moderno */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-100 sticky top-0 z-10">
        <div className="flex justify-between items-center px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/pos')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all duration-200"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-medium">Volver al POS</span>
            </button>
            <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-2 rounded-xl shadow-lg">
              <Banknote className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                Cierre de Caja
              </h1>
              <p className="text-xs text-slate-500">Control de turnos y arqueo</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100">
              <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full flex items-center justify-center">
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
        {!activeDrawer ? (
          // Pantalla para abrir caja
          <div className="max-w-md mx-auto mt-12">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
              <div className="text-center mb-6">
                <div className="w-20 h-20 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <Banknote className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                  Abrir Caja
                </h2>
                <p className="text-slate-500 mt-2">
                  Ingresa el monto inicial para comenzar el turno
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Monto inicial en caja
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-500 font-medium">$</span>
                    <input
                      type="number"
                      value={initialAmount === 0 ? '' : initialAmount}
                      onChange={(e) => setInitialAmount(e.target.value === '' ? 0 : parseFloat(e.target.value) || 0)}
                      className="w-full pl-8 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200"
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      autoFocus
                    />
                  </div>
                </div>

                <button
                  onClick={handleOpenDrawer}
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-200 hover:scale-105 disabled:opacity-50"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Abriendo...
                    </span>
                  ) : (
                    'Abrir Caja'
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          // Pantalla de caja abierta
          <div className="space-y-6">
            {/* Información del turno */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">Turno Actual</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Abierto: {new Date(activeDrawer.openedAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 rounded-xl">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  <span className="text-sm font-medium text-emerald-600">Activo</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-4">
                  <p className="text-sm text-slate-600">Monto inicial</p>
                  <p className="text-2xl font-bold text-slate-800 mt-1">
                    ${formatNumber(stats?.initialAmount).toFixed(2)}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-4">
                  <p className="text-sm text-slate-600">Ventas del turno</p>
                  <p className="text-2xl font-bold text-red-600 mt-1">
                    {stats?.totalSales || 0}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-4">
                  <p className="text-sm text-slate-600">Ingresos totales</p>
                  <p className="text-2xl font-bold text-emerald-600 mt-1">
                    ${formatNumber(stats?.totalRevenue).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            {/* Desglose de ventas */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">Desglose de Ventas e Ingresos</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600">Ventas en Efectivo</span>
                    <Banknote className="w-5 h-5 text-emerald-600" />
                  </div>
                  <p className="text-2xl font-bold text-emerald-700">
                    ${formatNumber(stats?.cashSales).toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Dinero físico en caja</p>
                </div>
                
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600">Ventas con Tarjeta</span>
                    <DollarSign className="w-5 h-5 text-blue-600" />
                  </div>
                  <p className="text-2xl font-bold text-blue-700">
                    ${formatNumber(stats?.cardSales).toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Depósito en cuenta</p>
                </div>
                
                <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600">Transferencias</span>
                    <BarChart3 className="w-5 h-5 text-purple-600" />
                  </div>
                  <p className="text-2xl font-bold text-purple-700">
                    ${formatNumber(stats?.transferSales).toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Depósito en cuenta</p>
                </div>

                <div className="bg-red-50 rounded-xl p-4 border border-red-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600">Pagos a Crédito</span>
                    <TrendingUp className="w-5 h-5 text-red-600" />
                  </div>
                  <p className="text-2xl font-bold text-red-700">
                    ${formatNumber(stats?.creditPayments).toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Cobros de deudas</p>
                </div>
              </div>

              <div className="bg-amber-50 rounded-xl p-5 border border-amber-100">
                <div className="flex justify-between items-center flex-wrap gap-3">
                  <div>
                    <p className="font-semibold text-slate-800">Monto esperado en caja (Efectivo)</p>
                    <p className="text-sm text-slate-600 mt-1">
                      Inicial: ${formatNumber(stats?.initialAmount).toFixed(2)} + 
                      Ventas efectivo: ${formatNumber(stats?.cashSales).toFixed(2)} + 
                      Pagos a crédito: ${formatNumber(stats?.creditPaymentsCash).toFixed(2)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-amber-700">
                      ${formatNumber(stats?.expectedCashAmount).toFixed(2)}
                    </p>
                    <p className="text-xs text-slate-500">Lo que debería haber</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Botón para cerrar caja */}
            <div className="flex justify-end">
              <button
                onClick={() => setShowCloseModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-red-500 to-rose-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-200 hover:scale-105"
              >
                <TrendingUp className="w-5 h-5" />
                Cerrar y Arquejar Caja
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de cierre de caja */}
      {showCloseModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-in fade-in zoom-in duration-300">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-800">Arqueo de Caja</h3>
              </div>
              
              <div className="space-y-4">
                <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
                  <p className="text-sm text-slate-600 mb-2">Según el sistema:</p>
                  <p className="text-xl font-bold text-amber-700">
                    Debería haber: ${formatNumber(stats?.expectedCashAmount).toFixed(2)} en efectivo
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Monto REAL en efectivo <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-500 font-medium">$</span>
                    <input
                      type="number"
                      value={actualCashAmount}
                      onChange={(e) => setActualCashAmount(parseFloat(e.target.value) || 0)}
                      className="w-full pl-8 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      autoFocus
                    />
                  </div>
                  {actualCashAmount > 0 && (
                    <div className={`mt-3 p-3 rounded-xl ${
                      difference === 0 ? 'bg-emerald-50 border border-emerald-200' : 
                      difference > 0 ? 'bg-amber-50 border border-amber-200' : 
                      'bg-red-50 border border-red-200'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">
                          {difference === 0 && '✅ Monto exacto'}
                          {difference > 0 && '⚠️ Sobrante en caja'}
                          {difference < 0 && '❌ Faltante en caja'}
                        </span>
                        <span className={`text-xl font-bold ${
                          difference === 0 ? 'text-emerald-700' : 
                          difference > 0 ? 'text-amber-700' : 
                          'text-red-700'
                        }`}>
                          ${Math.abs(difference).toFixed(2)}
                        </span>
                      </div>
                      {difference < 0 && (
                        <p className="text-xs text-red-600 mt-2">
                          ¡POSIBLE ROBO O ERROR! Verifica el conteo.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Notas del arqueo
                  </label>
                  <textarea
                    rows={3}
                    value={closingNotes}
                    onChange={(e) => setClosingNotes(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                    placeholder="Ej: Billetes de $500, monedas, observaciones..."
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => {
                      setShowCloseModal(false);
                      setActualCashAmount(stats?.expectedCashAmount || 0);
                      setClosingNotes('');
                    }}
                    className="flex-1 py-3 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition-all duration-200"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleCloseDrawer}
                    disabled={isLoading || actualCashAmount <= 0}
                    className="flex-1 py-3 bg-gradient-to-r from-red-500 to-rose-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Cerrando...
                      </span>
                    ) : (
                      'Confirmar Cierre'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmación de pedidos a proveedores */}
      {showOrdersConfirmation && !showOrderForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full animate-in fade-in zoom-in duration-300 my-8">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Package className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-800">
                  {reorderAvailable ? 'Sugerencias de Reorden' : '¿Deseas Finalizar?'}
                </h3>
              </div>

              {reorderAvailable && reorderSuggestions.length > 0 ? (
                <>
                  <p className="text-slate-600 mb-4">
                    Se recomienda hacer pedidos a los siguientes proveedores por productos con bajo stock:
                  </p>
                  
                  <div className="space-y-4 max-h-96 overflow-y-auto mb-6">
                    {reorderSuggestions.map((suggestion) => (
                      <div key={suggestion.supplier.id} className="border border-slate-200 rounded-lg p-4">
                        <h4 className="font-semibold text-slate-800 mb-2">
                          📦 {suggestion.supplier.name}
                        </h4>
                        {suggestion.supplier.phone && (
                          <p className="text-sm text-slate-600 mb-1">📞 {suggestion.supplier.phone}</p>
                        )}
                        {suggestion.supplier.email && (
                          <p className="text-sm text-slate-600 mb-2">✉️ {suggestion.supplier.email}</p>
                        )}
                        <div className="text-sm text-slate-600 space-y-1">
                          {suggestion.products.slice(0, 3).map((product) => (
                            <div key={product.id} className="flex justify-between">
                              <span>{product.name}</span>
                              <span className="text-orange-600 font-medium">Stock: {product.currentStock}</span>
                            </div>
                          ))}
                          {suggestion.products.length > 3 && (
                            <p className="text-slate-500 italic">+{suggestion.products.length - 3} productos más</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setShowOrdersConfirmation(false);
                        handleFinishDrawer();
                      }}
                      className="flex-1 py-3 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition-all duration-200"
                    >
                      Finalizar Después
                    </button>
                    <button
                      onClick={() => {
                        setSelectedSupplier(reorderSuggestions[0]);
                        setShowOrderForm(true);
                      }}
                      className="flex-1 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
                    >
                      <Package className="w-4 h-4" />
                      Comenzar Pedidos
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-slate-600 mb-6">
                    El turno ha sido cerrado exitosamente.
                  </p>
                  
                  <div className="flex gap-3">
                    <button
                      onClick={handleFinishDrawer}
                      className="flex-1 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200"
                    >
                      Finalizar
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showOrderForm && selectedSupplier && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full animate-in fade-in zoom-in duration-300 my-8">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Package className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-800">{selectedSupplier.supplier.name}</h3>
                    <p className="text-sm text-slate-600">Selecciona cantidades a pedir</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 max-h-96 overflow-y-auto mb-6">
                {selectedSupplier.products.map((product) => (
                  <div key={product.id} className="border border-slate-200 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="font-medium text-slate-800">{product.name}</p>
                        <p className="text-sm text-slate-600">Stock actual: {product.currentStock}</p>
                        <p className="text-sm text-slate-600">Código: {product.barcode || 'N/A'}</p>
                      </div>
                      <p className="font-semibold text-blue-600">${product.cost.toFixed(2)}</p>
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={orderQuantities[product.id] || 0}
                      onChange={(e) => {
                        const qty = parseInt(e.target.value) || 0;
                        setOrderQuantities({
                          ...orderQuantities,
                          [product.id]: qty
                        });
                      }}
                      placeholder="Cantidad a pedir"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowOrderForm(false)}
                  disabled={isLoading}
                  className="flex-1 py-3 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition-all duration-200 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreateOrders}
                  disabled={isLoading}
                  className="flex-1 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isLoading ? 'Creando...' : 'Crear Orden'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CashDrawer;
