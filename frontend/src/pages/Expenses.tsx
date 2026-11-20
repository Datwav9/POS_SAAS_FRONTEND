import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Plus, 
  Pencil, 
  Trash2, 
  Search,
  X,
  DollarSign,
  ArrowLeft,
  Calendar,
  Tag,
  CreditCard,
  Banknote,
  TrendingUp,
  PieChart,
  Download
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { handleApiError } from '../utils/errorHandler';

interface Category {
  id: string;
  name: string;
  description?: string;
  icon: string;
  color: string;
  isActive: boolean;
}

interface Expense {
  id: string;
  description: string;
  amount: number;
  expenseDate: string;
  paymentMethod: 'cash' | 'card' | 'transfer';
  status: 'pending' | 'paid' | 'cancelled';
  provider: string;
  notes: string;
  category: Category;
  user: { fullName: string };
  createdAt: string;
}

const Expenses = () => {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filteredExpenses, setFilteredExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [showReport, setShowReport] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  
  const [formData, setFormData] = useState({
    description: '',
    categoryId: '',
    amount: '',
    expenseDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'cash',
    provider: '',
    notes: ''
  });

  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: '',
    icon: '💰',
    color: '#6366f1'
  });

  const iconOptions = ['💰', '🍔', '🚗', '💡', '📱', '💻', '📚', '🏠', '💊', '🎉', '📦', '🔧'];
  const colorOptions = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6'];

  useEffect(() => {
    loadExpenses();
    loadCategories();
  }, []);

  useEffect(() => {
    filterExpenses();
  }, [search, filterStatus, filterCategory, dateRange, expenses]);

  const loadExpenses = async () => {
    try {
      const response = await api.get('/expenses');
      setExpenses(response.data);
      setFilteredExpenses(response.data);
    } catch (error) {
      toast.error('Error al cargar gastos');
    }
  };

  const loadCategories = async () => {
    try {
      const response = await api.get('/expenses/categories');
      setCategories(response.data);
    } catch (error) {
      toast.error('Error al cargar categorías');
    }
  };

  const loadReport = async () => {
    try {
      const params = new URLSearchParams();
      if (dateRange.startDate) params.append('startDate', dateRange.startDate);
      if (dateRange.endDate) params.append('endDate', dateRange.endDate);
      
      const response = await api.get(`/expenses/report?${params.toString()}`);
      setReportData(response.data);
      setShowReport(true);
    } catch (error) {
      toast.error('Error al cargar reporte');
    }
  };

  const filterExpenses = () => {
    let filtered = [...expenses];

    if (search) {
      filtered = filtered.filter(e => 
        e.description.toLowerCase().includes(search.toLowerCase()) ||
        e.provider?.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter(e => e.status === filterStatus);
    }

    if (filterCategory !== 'all') {
      filtered = filtered.filter(e => e.category?.id === filterCategory);
    }

    if (dateRange.startDate) {
      filtered = filtered.filter(e => e.expenseDate >= dateRange.startDate);
    }
    if (dateRange.endDate) {
      filtered = filtered.filter(e => e.expenseDate <= dateRange.endDate);
    }

    setFilteredExpenses(filtered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.description) {
      toast.error('La descripción es requerida');
      return;
    }
    if (!formData.categoryId) {
      toast.error('Seleccione una categoría');
      return;
    }
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('El monto debe ser mayor a 0');
      return;
    }

    setIsLoading(true);

    try {
      if (editingExpense) {
        await api.put(`/expenses/${editingExpense.id}`, formData);
        toast.success('Gasto actualizado');
      } else {
        await api.post('/expenses', formData);
        toast.success('Gasto registrado');
      }
      loadExpenses();
      setShowModal(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al guardar gasto');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!categoryForm.name) {
      toast.error('El nombre de la categoría es requerido');
      return;
    }

    setIsLoading(true);

    try {
      if (editingCategory) {
        await api.put(`/expenses/categories/${editingCategory.id}`, categoryForm);
        toast.success('Categoría actualizada');
      } else {
        await api.post('/expenses/categories', categoryForm);
        toast.success('Categoría creada');
      }
      loadCategories();
      setShowCategoryModal(false);
      resetCategoryForm();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al guardar categoría');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (expense: Expense) => {
    if (confirm(`¿Eliminar el gasto "${expense.description}"?`)) {
      try {
        await api.delete(`/expenses/${expense.id}`);
        toast.success('Gasto eliminado');
        loadExpenses();
      } catch (error: any) {
        handleApiError(error, 'Error al eliminar gasto');
      }
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    if (confirm(`¿Eliminar la categoría "${category.name}"?`)) {
      try {
        await api.delete(`/expenses/categories/${category.id}`);
        toast.success('Categoría eliminada');
        loadCategories();
      } catch (error: any) {
        handleApiError(error, 'Error al eliminar categoría');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      description: '',
      categoryId: '',
      amount: '',
      expenseDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'cash',
      provider: '',
      notes: ''
    });
    setEditingExpense(null);
  };

  const resetCategoryForm = () => {
    setCategoryForm({
      name: '',
      description: '',
      icon: '💰',
      color: '#6366f1'
    });
    setEditingCategory(null);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2
    }).format(value);
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'cash':
        return <Banknote className="w-4 h-4" />;
      case 'card':
        return <CreditCard className="w-4 h-4" />;
      default:
        return <DollarSign className="w-4 h-4" />;
    }
  };

  const totalAmount = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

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
            <div className="bg-gradient-to-r from-rose-500 to-pink-600 p-2 rounded-xl shadow-lg">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 bg-clip-text text-transparent">
                Gastos
              </h1>
              <p className="text-xs text-slate-500">Control de gastos operativos</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadReport}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-100 text-red-700 hover:bg-red-200 transition"
            >
              <PieChart className="w-4 h-4" />
              <span className="text-sm font-medium">Reporte</span>
            </button>
            <button
              onClick={() => setShowCategoryModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
            >
              <Tag className="w-4 h-4" />
              <span className="text-sm font-medium">Categorías</span>
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-rose-500 to-pink-600 text-white rounded-xl font-medium hover:shadow-lg transition"
            >
              <Plus className="w-5 h-5" />
              <span>Nuevo Gasto</span>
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
        {/* Filtros */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-slate-700 mb-1">Buscar</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Descripción o proveedor..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="all">Todas</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <option value="all">Todos</option>
                <option value="paid">Pagados</option>
                <option value="pending">Pendientes</option>
                <option value="cancelled">Cancelados</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Desde</label>
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange({...dateRange, startDate: e.target.value})}
                className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Hasta</label>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange({...dateRange, endDate: e.target.value})}
                className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
          </div>
        </div>

        {/* Tarjeta de total */}
        <div className="bg-gradient-to-r from-rose-500 to-pink-600 rounded-2xl p-6 mb-6 text-white">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-rose-100 text-sm">Total de gastos</p>
              <p className="text-3xl font-bold">{formatCurrency(totalAmount)}</p>
              <p className="text-rose-100 text-xs mt-1">{filteredExpenses.length} registros</p>
            </div>
            <DollarSign className="w-12 h-12 text-rose-200 opacity-50" />
          </div>
        </div>

        {/* Tabla de gastos */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-gradient-to-r from-slate-50 to-slate-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Fecha</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Descripción</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Categoría</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Proveedor</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase">Monto</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase">Método</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExpenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                      {new Date(expense.expenseDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-800">
                      {expense.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="flex items-center gap-1 text-sm">
                        <span>{expense.category?.icon}</span>
                        <span>{expense.category?.name}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                      {expense.provider || '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-rose-600">
                      {formatCurrency(expense.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="inline-flex items-center gap-1 text-sm text-slate-600">
                        {getPaymentMethodIcon(expense.paymentMethod)}
                        <span className="capitalize">
                          {expense.paymentMethod === 'cash' ? 'Efectivo' : expense.paymentMethod === 'card' ? 'Tarjeta' : 'Transferencia'}
                        </span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <button
                        onClick={() => {
                          setEditingExpense(expense);
                          setFormData({
                            description: expense.description,
                            categoryId: expense.category?.id || '',
                            amount: expense.amount.toString(),
                            expenseDate: expense.expenseDate,
                            paymentMethod: expense.paymentMethod,
                            provider: expense.provider || '',
                            notes: expense.notes || ''
                          });
                          setShowModal(true);
                        }}
                        className="text-red-600 hover:text-red-700 mr-3 transition"
                      >
                        <Pencil className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(expense)}
                        className="text-red-500 hover:text-red-600 transition"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredExpenses.length === 0 && (
            <div className="text-center py-12">
              <DollarSign className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No se encontraron gastos</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de gasto */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full my-8">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 bg-clip-text text-transparent">
                  {editingExpense ? 'Editar Gasto' : 'Nuevo Gasto'}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {editingExpense ? 'Modifica los datos del gasto' : 'Registra un nuevo gasto'}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="p-2 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Descripción *</label>
                <input
                  type="text"
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  placeholder="Ej: Compra de materiales"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Categoría *</label>
                <select
                  required
                  value={formData.categoryId}
                  onChange={(e) => setFormData({...formData, categoryId: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <option value="">Seleccione una categoría</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Monto *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500">$</span>
                    <input
                      type="number"
                      required
                      step="0.01"
                      value={formData.amount}
                      onChange={(e) => setFormData({...formData, amount: e.target.value})}
                      className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Fecha</label>
                  <input
                    type="date"
                    value={formData.expenseDate}
                    onChange={(e) => setFormData({...formData, expenseDate: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Método de pago</label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({...formData, paymentMethod: e.target.value as any})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="cash">Efectivo</option>
                    <option value="card">Tarjeta</option>
                    <option value="transfer">Transferencia</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Proveedor</label>
                  <input
                    type="text"
                    value={formData.provider}
                    onChange={(e) => setFormData({...formData, provider: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                    placeholder="Nombre del proveedor"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Notas</label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  placeholder="Información adicional..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-5 py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 bg-gradient-to-r from-rose-500 to-pink-600 text-white rounded-xl font-medium hover:shadow-lg transition disabled:opacity-50"
                >
                  {isLoading ? 'Guardando...' : (editingExpense ? 'Actualizar' : 'Registrar')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de categoría */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full my-8">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 bg-clip-text text-transparent">
                  {editingCategory ? 'Editar Categoría' : 'Nueva Categoría'}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {editingCategory ? 'Modifica los datos de la categoría' : 'Agrega una nueva categoría de gasto'}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowCategoryModal(false);
                  resetCategoryForm();
                }}
                className="p-2 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleCategorySubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Nombre *</label>
                <input
                  type="text"
                  required
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({...categoryForm, name: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  placeholder="Ej: Alimentación, Transporte, etc."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Descripción</label>
                <textarea
                  rows={2}
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({...categoryForm, description: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  placeholder="Descripción opcional..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Icono</label>
                  <select
                    value={categoryForm.icon}
                    onChange={(e) => setCategoryForm({...categoryForm, icon: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    {iconOptions.map(icon => (
                      <option key={icon} value={icon}>{icon}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Color</label>
                  <div className="flex gap-2 flex-wrap">
                    {colorOptions.map(color => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setCategoryForm({...categoryForm, color})}
                        className={`w-8 h-8 rounded-full transition-all duration-200 ${
                          categoryForm.color === color ? 'ring-2 ring-offset-2 ring-rose-500' : ''
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowCategoryModal(false);
                    resetCategoryForm();
                  }}
                  className="px-5 py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 bg-gradient-to-r from-rose-500 to-pink-600 text-white rounded-xl font-medium hover:shadow-lg transition disabled:opacity-50"
                >
                  {isLoading ? 'Guardando...' : (editingCategory ? 'Actualizar' : 'Crear')}
                </button>
              </div>
            </form>

            {/* Lista de categorías existentes */}
            <div className="border-t border-slate-100 p-6">
              <h3 className="font-semibold text-slate-800 mb-3">Categorías existentes</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {categories.map(cat => (
                  <div key={cat.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{cat.icon}</span>
                      <div>
                        <p className="font-medium text-slate-800">{cat.name}</p>
                        {cat.description && <p className="text-xs text-slate-500">{cat.description}</p>}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setEditingCategory(cat);
                          setCategoryForm({
                            name: cat.name,
                            description: cat.description || '',
                            icon: cat.icon || '💰',
                            color: cat.color || '#6366f1'
                          });
                        }}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(cat)}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de reporte */}
      {showReport && reportData && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full my-8">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 bg-clip-text text-transparent">
                  Reporte de Gastos
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Resumen de gastos del período
                </p>
              </div>
              <button
                onClick={() => setShowReport(false)}
                className="p-2 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gradient-to-r from-rose-500 to-pink-600 rounded-xl p-4 text-white">
                  <p className="text-sm opacity-90">Total Gastos</p>
                  <p className="text-2xl font-bold">{reportData.summary?.totalExpenses || 0}</p>
                </div>
                <div className="bg-gradient-to-r from-red-500 to-yellow-500 rounded-xl p-4 text-white">
                  <p className="text-sm opacity-90">Monto Total</p>
                  <p className="text-2xl font-bold">{formatCurrency(reportData.summary?.totalAmount || 0)}</p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-slate-800 mb-3">Gastos por Categoría</h3>
                <div className="space-y-2">
                  {reportData.expensesByCategory?.map((cat: any) => (
                    <div key={cat.category} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                      <span>{cat.category}</span>
                      <div className="flex gap-4">
                        <span className="text-sm text-slate-500">{cat.count} gastos</span>
                        <span className="font-semibold text-rose-600">{formatCurrency(cat.amount)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Expenses;
