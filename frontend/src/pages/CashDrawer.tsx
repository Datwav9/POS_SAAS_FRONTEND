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
  AlertCircle
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface DrawerStats {
  totalSales: number;
  totalRevenue: number;
  expectedAmount: number;
  paymentsByMethod: {
    cash: number;
    card: number;
    transfer: number;
  };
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
  const [pageLoading, setPageLoading] = useState(true);

  useEffect(() => {
    checkActiveDrawer();
  }, []);

const checkActiveDrawer = async () => {
  setPageLoading(true);
  try {
    console.log('🔍 Verificando caja activa...');
    const response = await api.get('/cash-drawer/active');
    console.log('📦 Respuesta completa:', response.data);
    
    if (response.data && response.data.drawer) {
      const drawerData = response.data.drawer;
      const statsData = response.data.stats;
      
      console.log('✅ Caja encontrada:', drawerData);
      console.log('📊 Estadísticas:', statsData);
      
      setActiveDrawer({
        id: drawerData.id,
        initialAmount: drawerData.initialAmount,
        expectedAmount: drawerData.expectedAmount,
        openedAt: drawerData.openedAt,
        status: drawerData.status
      });
      
      if (statsData) {
        setStats({
          totalSales: statsData.totalSales || 0,
          totalRevenue: statsData.totalRevenue || 0,
          expectedAmount: statsData.expectedAmount || 0,
          paymentsByMethod: {
            cash: statsData.paymentsByMethod?.cash || 0,
            card: statsData.paymentsByMethod?.card || 0,
            transfer: statsData.paymentsByMethod?.transfer || 0
          }
        });
        setActualCashAmount(statsData.expectedAmount || 0);
      }
    } else {
      console.log('ℹ️ No hay caja abierta');
      setActiveDrawer(null);
      setStats(null);
    }
  } catch (error: any) {
    console.error('❌ Error:', error);
    if (error.response?.status === 404) {
      setActiveDrawer(null);
      setStats(null);
    } else {
      toast.error('Error al cargar información de caja');
    }
  } finally {
    setPageLoading(false);
  }
};

  const handleOpenDrawer = async () => {
    if (initialAmount < 0) {
      toast.error('El monto inicial no puede ser negativo');
      return;
    }

    setIsLoading(true);
    try {
      console.log('📤 Abriendo caja con monto:', initialAmount);
      const response = await api.post('/cash-drawer/open', { initialAmount });
      console.log('✅ Respuesta apertura:', response.data);
      
      toast.success('Caja abierta exitosamente');
      
      // Esperar un momento y verificar el estado de la caja
      setTimeout(async () => {
        if (checkDrawerStatus) {
          await checkDrawerStatus();
        }
        navigate('/pos');
      }, 500);
      
    } catch (error: any) {
      console.error('❌ Error al abrir caja:', error);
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
      console.log('📤 Cerrando caja con monto real:', actualCashAmount);
      const response = await api.post('/cash-drawer/close', {
        actualAmount: actualCashAmount,
        notes: closingNotes
      });
      
      console.log('✅ Respuesta cierre:', response.data);
      toast.success('Caja cerrada exitosamente');
      
      const report = response.data.report?.summary;
      if (report) {
        toast.success(
          `Cierre completado - Total: $${report.totalRevenue?.toFixed(2) || 0} | ` +
          `Diferencia: $${report.difference?.toFixed(2) || 0}`
        );
      }
      
      setShowCloseModal(false);
      setActiveDrawer(null);
      setStats(null);
      setActualCashAmount(0);
      setClosingNotes('');
      
      setTimeout(() => {
        logout();
        navigate('/login');
      }, 2000);
      
    } catch (error: any) {
      console.error('❌ Error al cerrar caja:', error);
      toast.error(error.response?.data?.message || 'Error al cerrar caja');
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    if (!value && value !== 0) return '$0.00';
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2
    }).format(value);
  };

  if (pageLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Cargando...</p>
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
              onClick={() => navigate('/pos')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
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
                      value={initialAmount}
                      onChange={(e) => setInitialAmount(parseFloat(e.target.value) || 0)}
                      className="w-full pl-8 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                    {formatCurrency(activeDrawer.initialAmount)}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-4">
                  <p className="text-sm text-slate-600">Ventas del turno</p>
                  <p className="text-2xl font-bold text-indigo-600 mt-1">
                    {stats?.totalSales || 0}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-4">
                  <p className="text-sm text-slate-600">Ingresos totales</p>
                  <p className="text-2xl font-bold text-emerald-600 mt-1">
                    {formatCurrency(stats?.totalRevenue || 0)}
                  </p>
                </div>
              </div>
            </div>

            {/* Estadísticas de ventas */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">Resumen de Ventas</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600">Ventas en Efectivo</span>
                    <Banknote className="w-5 h-5 text-emerald-600" />
                  </div>
                  <p className="text-2xl font-bold text-emerald-700">
                    {formatCurrency(stats?.paymentsByMethod?.cash || 0)}
                  </p>
                </div>
                
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600">Ventas con Tarjeta</span>
                    <DollarSign className="w-5 h-5 text-blue-600" />
                  </div>
                  <p className="text-2xl font-bold text-blue-700">
                    {formatCurrency(stats?.paymentsByMethod?.card || 0)}
                  </p>
                </div>
                
                <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600">Transferencias</span>
                    <BarChart3 className="w-5 h-5 text-purple-600" />
                  </div>
                  <p className="text-2xl font-bold text-purple-700">
                    {formatCurrency(stats?.paymentsByMethod?.transfer || 0)}
                  </p>
                </div>
              </div>

              <div className="bg-amber-50 rounded-xl p-5 border border-amber-100">
                <div className="flex justify-between items-center flex-wrap gap-3">
                  <div>
                    <p className="font-semibold text-slate-800">Monto esperado en caja</p>
                    <p className="text-sm text-slate-600 mt-1">
                      Inicial + Ventas en efectivo
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-amber-700">
                      {formatCurrency(activeDrawer.expectedAmount)}
                    </p>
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
                Cerrar Caja
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de cierre de caja */}
      {showCloseModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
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
                    Debería haber: {formatCurrency(activeDrawer?.expectedAmount || 0)} en efectivo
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
                      className="w-full pl-8 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      autoFocus
                    />
                  </div>
                  {actualCashAmount > 0 && (
                    <div className={`mt-3 p-3 rounded-xl ${
                      actualCashAmount === activeDrawer?.expectedAmount ? 'bg-emerald-50 border border-emerald-200' : 
                      actualCashAmount > (activeDrawer?.expectedAmount || 0) ? 'bg-amber-50 border border-amber-200' : 
                      'bg-red-50 border border-red-200'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">
                          {actualCashAmount === activeDrawer?.expectedAmount && '✅ Monto exacto'}
                          {actualCashAmount > (activeDrawer?.expectedAmount || 0) && '⚠️ Sobrante en caja'}
                          {actualCashAmount < (activeDrawer?.expectedAmount || 0) && '❌ Faltante en caja'}
                        </span>
                        <span className={`text-xl font-bold ${
                          actualCashAmount === activeDrawer?.expectedAmount ? 'text-emerald-700' : 
                          actualCashAmount > (activeDrawer?.expectedAmount || 0) ? 'text-amber-700' : 
                          'text-red-700'
                        }`}>
                          {formatCurrency(Math.abs(actualCashAmount - (activeDrawer?.expectedAmount || 0)))}
                        </span>
                      </div>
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
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder="Ej: Billetes de $500, monedas, observaciones..."
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => {
                      setShowCloseModal(false);
                      setActualCashAmount(activeDrawer?.expectedAmount || 0);
                      setClosingNotes('');
                    }}
                    className="flex-1 py-3 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleCloseDrawer}
                    disabled={isLoading || actualCashAmount <= 0}
                    className="flex-1 py-3 bg-gradient-to-r from-red-500 to-rose-600 text-white rounded-xl font-medium hover:shadow-lg transition disabled:opacity-50"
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
    </div>
  );
};

export default CashDrawer;