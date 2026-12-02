import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
    TrendingUp,
    ShoppingBag,
    Users,
    DollarSign,
    Calendar,
    ArrowUp,
    ArrowDown,
    Package,
    CreditCard,
    Banknote,
    Loader2,
    Eye,
    Download,
    ArrowLeft,
    BarChart3,
    Truck,
    Printer
} from 'lucide-react';
import {
    LineChart,
    Line,
    AreaChart,
    Area,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts';
import { format, subDays, startOfWeek, endOfWeek, subWeeks } from 'date-fns';
import { es } from 'date-fns/locale';
import api from '../services/api';
import toast from 'react-hot-toast';
import { BackupModal } from '../components/BackupModal';
import PrinterSettings from '../components/PrinterSettings';

interface DashboardData {
    totalSales: number;
    totalRevenue: number;
    totalProducts: number;
    totalUsers: number;
    lowStockProducts: number;
    todaySales: number;
    todayRevenue: number;
    weeklyRevenue: { day: string; revenue: number; sales: number }[];
    topProducts: { name: string; quantity: number; revenue: number }[];
    salesByMethod: { method: string; value: number; color: string }[];
    recentSales: { ticketNumber: string; total: number; createdAt: string; user: { fullName: string } }[];
}

const Dashboard = () => {
    const { user } = useAuth();
    const [data, setData] = useState<DashboardData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [dateRange, setDateRange] = useState<'week' | 'month' | 'year'>('week');
    const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
    const [isPrinterSettingsOpen, setIsPrinterSettingsOpen] = useState(false);

    useEffect(() => {
        loadDashboardData();
    }, [dateRange]);

    const loadDashboardData = async () => {
        setIsLoading(true);
        try {
            const response = await api.get('/dashboard/stats', { params: { range: dateRange } });
            setData(response.data);
        } catch (error) {
            toast.error('Error al cargar datos del dashboard');
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('es-MX', {
            style: 'currency',
            currency: 'MXN',
            minimumFractionDigits: 2
        }).format(value);
    };

    const formatNumber = (value: number) => {
        return new Intl.NumberFormat('es-MX').format(value);
    };

    const COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b'];

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-12 h-12 text-red-500 animate-spin mx-auto mb-4" />
                    <p className="text-slate-600">Cargando dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
            {/* Header */}
            <header className="bg-white/80 backdrop-blur-sm border-b border-slate-100 sticky top-0 z-10">
                <div className="flex justify-between items-center px-6 py-4">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => window.location.href = '/pos'}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all duration-200"
                            title="Volver al Punto de Venta"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span className="text-sm font-medium">Volver al POS</span>
                        </button>
                        <div className="bg-gradient-to-r from-red-500 to-yellow-500 p-2 rounded-xl shadow-lg">
                            <TrendingUp className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 to-yellow-500 bg-clip-text text-transparent">
                                Dashboard
                            </h1>
                            <p className="text-xs text-slate-500">Panel de control y estadísticas</p>
                        </div>
                    </div>

                    <button
                        onClick={() => window.location.href = '/reports'}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-100 text-red-700 hover:bg-red-200 transition"
                    >
                        <BarChart3 className="w-4 h-4" />
                        <span>Reportes</span>
                    </button>
                    <button
                        onClick={() => window.location.href = '/suppliers'}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition"
                    >
                        <Truck className="w-4 h-4" />
                        <span>Proveedores</span>
                    </button>

                    <button
                        onClick={() => window.location.href = '/expenses'}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-100 text-rose-700 hover:bg-rose-200 transition"
                    >
                        <DollarSign className="w-4 h-4" />
                        <span>Gastos</span>
                    </button>

                    <button
                        onClick={() => setIsBackupModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-100 text-orange-700 hover:bg-orange-200 transition"
                        title="Gestionar backups de la base de datos"
                    >
                        <Download className="w-4 h-4" />
                        <span>Backups</span>
                    </button>

                    <button
                        onClick={() => setIsPrinterSettingsOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-100 text-blue-700 hover:bg-blue-200 transition"
                        title="Gestionar impresoras"
                    >
                        <Printer className="w-4 h-4" />
                        <span>Impresoras</span>
                    </button>

                    <button
                        onClick={() => window.location.href = '/users'}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-100 text-purple-700 hover:bg-purple-200 transition"
                        title="Gestionar usuarios del sistema"
                    >
                        <Users className="w-4 h-4" />
                        <span>Usuarios</span>
                    </button>

                    <div className="flex items-center gap-3">
                        {/* Date Range Selector */}
                        <div className="flex gap-2 bg-slate-100 rounded-xl p-1">
                            {[
                                { value: 'week', label: 'Semana' },
                                { value: 'month', label: 'Mes' },
                                { value: 'year', label: 'Año' }
                            ].map((range) => (
                                <button
                                    key={range.value}
                                    onClick={() => setDateRange(range.value as any)}
                                    className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${dateRange === range.value
                                        ? 'bg-white text-red-600 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-800'
                                        }`}
                                >
                                    {range.label}
                                </button>
                            ))}
                        </div>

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
            <div className="p-6 space-y-6">
                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 hover:shadow-md transition-all duration-300">
                        <div className="flex justify-between items-start mb-3">
                            <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                                <DollarSign className="w-5 h-5 text-red-600" />
                            </div>
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                                <ArrowUp className="w-3 h-3 text-emerald-500" />
                                12%
                            </span>
                        </div>
                        <h3 className="text-2xl font-bold text-slate-800">{formatCurrency(data?.totalRevenue || 0)}</h3>
                        <p className="text-sm text-slate-500 mt-1">Ingresos Totales</p>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 hover:shadow-md transition-all duration-300">
                        <div className="flex justify-between items-start mb-3">
                            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                                <ShoppingBag className="w-5 h-5 text-emerald-600" />
                            </div>
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                                <ArrowUp className="w-3 h-3 text-emerald-500" />
                                8%
                            </span>
                        </div>
                        <h3 className="text-2xl font-bold text-slate-800">{formatNumber(data?.totalSales || 0)}</h3>
                        <p className="text-sm text-slate-500 mt-1">Ventas Totales</p>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 hover:shadow-md transition-all duration-300">
                        <div className="flex justify-between items-start mb-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                                <Package className="w-5 h-5 text-blue-600" />
                            </div>
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                                {data?.lowStockProducts && data.lowStockProducts > 0 ? (
                                    <ArrowDown className="w-3 h-3 text-red-500" />
                                ) : (
                                    <ArrowUp className="w-3 h-3 text-emerald-500" />
                                )}
                                {data?.lowStockProducts || 0}
                            </span>
                        </div>
                        <h3 className="text-2xl font-bold text-slate-800">{formatNumber(data?.totalProducts || 0)}</h3>
                        <p className="text-sm text-slate-500 mt-1">Productos Activos</p>
                        {data?.lowStockProducts && data.lowStockProducts > 0 && (
                            <p className="text-xs text-red-500 mt-2">{data.lowStockProducts} productos con stock bajo</p>
                        )}
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 hover:shadow-md transition-all duration-300">
                        <div className="flex justify-between items-start mb-3">
                            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                                <Users className="w-5 h-5 text-purple-600" />
                            </div>
                        </div>
                        <h3 className="text-2xl font-bold text-slate-800">{formatNumber(data?.totalUsers || 0)}</h3>
                        <p className="text-sm text-slate-500 mt-1">Usuarios Activos</p>
                    </div>
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Revenue Chart */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-slate-800">Ingresos por día</h3>
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                                <Calendar className="w-3 h-3" />
                                <span>Últimos 7 días</span>
                            </div>
                        </div>
                        <ResponsiveContainer width="100%" height={300}>
                            <AreaChart data={data?.weeklyRevenue || []}>
                                <defs>
                                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                                <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(value) => `$${value}`} />
                                <Tooltip
                                    formatter={(value: number) => [`$${value.toFixed(2)}`, 'Ingresos']}
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                />
                                <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="url(#revenueGradient)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Sales by Method Pie Chart */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                        <h3 className="font-semibold text-slate-800 mb-4">Ventas por método de pago</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={data?.salesByMethod || []}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={90}
                                    paddingAngle={5}
                                    dataKey="value"
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    labelLine={false}
                                >
                                    {(data?.salesByMethod || []).map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Products and Recent Sales */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Top Products */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                        <h3 className="font-semibold text-slate-800 mb-4">Productos más vendidos</h3>
                        <div className="space-y-3">
                            {(data?.topProducts || []).slice(0, 5).map((product, index) => (
                                <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-yellow-500 rounded-lg flex items-center justify-center">
                                            <span className="text-white text-xs font-bold">{index + 1}</span>
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-800">{product.name}</p>
                                            <p className="text-xs text-slate-500">{product.quantity} unidades</p>
                                        </div>
                                    </div>
                                    <p className="font-semibold text-red-600">{formatCurrency(product.revenue)}</p>
                                </div>
                            ))}
                            {(!data?.topProducts || data.topProducts.length === 0) && (
                                <p className="text-center text-slate-500 py-8">No hay datos disponibles</p>
                            )}
                        </div>
                    </div>

                    {/* Recent Sales */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-slate-800">Ventas recientes</h3>
                            <button
                                onClick={() => window.location.href = '/sales-history'}
                                className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1"
                            >
                                <Eye className="w-3 h-3" />
                                Ver todas
                            </button>
                        </div>
                        <div className="space-y-3">
                            {(data?.recentSales || []).slice(0, 5).map((sale, index) => (
                                <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                                    <div>
                                        <p className="font-medium text-slate-800">{sale.ticketNumber}</p>
                                        <p className="text-xs text-slate-500">
                                            {format(new Date(sale.createdAt), 'dd/MM/yyyy HH:mm', { locale: es })}
                                        </p>
                                        <p className="text-xs text-slate-400">{sale.user?.fullName}</p>
                                    </div>
                                    <p className="font-semibold text-emerald-600">{formatCurrency(sale.total)}</p>
                                </div>
                            ))}
                            {(!data?.recentSales || data.recentSales.length === 0) && (
                                <p className="text-center text-slate-500 py-8">No hay ventas recientes</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Today's Summary */}
                <div className="bg-gradient-to-r from-red-500 to-yellow-500 rounded-2xl p-6 text-white">
                    <div className="flex justify-between items-center flex-wrap gap-4">
                        <div>
                            <p className="text-indigo-100 text-sm">Resumen del día</p>
                            <p className="text-3xl font-bold mt-1">{format(new Date(), 'EEEE, dd MMMM yyyy', { locale: es })}</p>
                        </div>
                        <div className="flex gap-6">
                            <div className="text-center">
                                <p className="text-indigo-100 text-sm">Ventas hoy</p>
                                <p className="text-2xl font-bold">{data?.todaySales || 0}</p>
                            </div>
                            <div className="text-center">
                                <p className="text-indigo-100 text-sm">Ingresos hoy</p>
                                <p className="text-2xl font-bold">{formatCurrency(data?.todayRevenue || 0)}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* BackupModal */}
            <BackupModal 
                isOpen={isBackupModalOpen} 
                onClose={() => setIsBackupModalOpen(false)} 
            />

            {/* PrinterSettings */}
            <PrinterSettings 
                isOpen={isPrinterSettingsOpen} 
                onClose={() => setIsPrinterSettingsOpen(false)} 
            />
        </div>
    );
};

export default Dashboard;
