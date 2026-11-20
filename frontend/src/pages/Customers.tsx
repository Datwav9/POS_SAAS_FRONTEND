import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Plus, 
  Pencil, 
  Trash2, 
  Search,
  X,
  Users,
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  Eye,
  CreditCardIcon,
  RotateCcw
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import CustomerCreditModal from '../components/CustomerCreditModal';
import { handleApiError } from '../utils/errorHandler';

interface Customer {
  id: string;
  customerNumber: string;
  name: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  rfc: string;
  creditLimit: number;
  currentCredit: number;
  isActive: boolean;
  notes: string;
  createdAt: string;
  stats?: {
    totalPurchases: number;
    totalSpent: number;
    availableCredit: number;
  };
}

const Customers = () => {
  const { user } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [inactiveCustomers, setInactiveCustomers] = useState<Customer[]>([]);
  const [showInactiveTab, setShowInactiveTab] = useState(false);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [selectedCustomerForCredit, setSelectedCustomerForCredit] = useState<string | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    customerNumber: '',
    name: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    rfc: '',
    creditLimit: '0',
    notes: ''
  });

  useEffect(() => {
    loadCustomers();
    loadInactiveCustomers();
  }, [user?.role]);

  useEffect(() => {
    filterCustomers();
  }, [search, customers]);

  const loadCustomers = async () => {
    try {
      const response = await api.get('/customers');
      setCustomers(response.data);
      setFilteredCustomers(response.data);
    } catch (error) {
      toast.error('Error al cargar clientes');
    }
  };

  const loadInactiveCustomers = async () => {
    if (user?.role !== 'admin') {
      setInactiveCustomers([]);
      return;
    }

    try {
      const response = await api.get('/customers/inactive');
      setInactiveCustomers(response.data);
    } catch (error) {
      console.error('Error loading inactive customers:', error);
    }
  };

  const filterCustomers = () => {
    if (!search) {
      setFilteredCustomers(customers);
    } else {
      const filtered = customers.filter(c => 
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.lastName?.toLowerCase().includes(search.toLowerCase()) ||
        c.email?.toLowerCase().includes(search.toLowerCase()) ||
        c.phone?.includes(search)
      );
      setFilteredCustomers(filtered);
    }
  };

  const handleOpenModal = (customer?: Customer) => {
    if (customer) {
      setEditingCustomer(customer);
      setFormData({
        customerNumber: customer.customerNumber || '',
        name: customer.name,
        lastName: customer.lastName || '',
        email: customer.email || '',
        phone: customer.phone || '',
        address: customer.address || '',
        rfc: customer.rfc || '',
        creditLimit: customer.creditLimit.toString(),
        notes: customer.notes || ''
      });
    } else {
      setEditingCustomer(null);
      setFormData({
        customerNumber: '',
        name: '',
        lastName: '',
        email: '',
        phone: '',
        address: '',
        rfc: '',
        creditLimit: '0',
        notes: ''
      });
    }
    setShowModal(true);
  };

  const handleViewDetails = async (customer: Customer) => {
    try {
      const response = await api.get(`/customers/${customer.id}`);
      setSelectedCustomer(response.data);
      setShowDetailModal(true);
    } catch (error) {
      toast.error('Error al cargar detalles');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const customerData = {
      customerNumber: formData.customerNumber || null,
      name: formData.name,
      lastName: formData.lastName || null,
      email: formData.email || null,
      phone: formData.phone || null,
      address: formData.address || null,
      rfc: formData.rfc || null,
      creditLimit: parseFloat(formData.creditLimit),
      notes: formData.notes || null,
      isActive: true
    };

    try {
      if (editingCustomer) {
        await api.put(`/customers/${editingCustomer.id}`, customerData);
        toast.success('Cliente actualizado');
      } else {
        await api.post('/customers', customerData);
        toast.success('Cliente creado');
      }
      loadCustomers();
      setShowModal(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al guardar cliente');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (customer: Customer) => {
    if (confirm(`¿Eliminar a ${customer.name} ${customer.lastName || ''}?`)) {
      try {
        await api.delete(`/customers/${customer.id}`);

        setCustomers(customers.filter(c => c.id !== customer.id));
        setInactiveCustomers([{ ...customer, isActive: false }, ...inactiveCustomers]);

        if (selectedCustomer?.id === customer.id) {
          setShowDetailModal(false);
          setSelectedCustomer(null);
        }

        toast.success('Cliente desactivado');
      } catch (error: any) {
        handleApiError(error, 'Error al desactivar cliente');
      }
    }
  };

  const handleReactivate = async (customer: Customer) => {
    if (confirm(`¿Reactivar a ${customer.name}?`)) {
      try {
        await api.patch(`/customers/${customer.id}/reactivate`);
        toast.success('Cliente reactivado');
        setInactiveCustomers(inactiveCustomers.filter(c => c.id !== customer.id));
        setCustomers([{ ...customer, isActive: true }, ...customers]);
      } catch (error) {
        toast.error('Error al reactivar cliente');
      }
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2
    }).format(value);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-100 sticky top-0 z-10">
        <div className="flex justify-between items-center px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.location.href = '/pos'}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all duration-200"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-medium">Volver al POS</span>
            </button>
            <div className="bg-gradient-to-r from-red-500 to-yellow-500 p-2 rounded-xl shadow-lg">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 to-yellow-500 bg-clip-text text-transparent">
                Clientes
              </h1>
              <p className="text-xs text-slate-500">Gestión de clientes y créditos</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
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
        {/* Barra de herramientas */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6">
          <div className="flex flex-col md:flex-row justify-between gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por nombre, email o teléfono..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-500 to-yellow-500 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200"
            >
              <Plus className="w-5 h-5" />
              <span>Nuevo Cliente</span>
            </button>
          </div>
        </div>

        {user?.role === 'admin' && (
          <div className="mb-4 flex gap-2">
            <button
              onClick={() => setShowInactiveTab(false)}
              className={`px-4 py-2 rounded-lg ${!showInactiveTab ? 'bg-blue-600 text-white' : 'bg-slate-200'}`}
            >
              Clientes Activos
            </button>
            <button
              onClick={() => setShowInactiveTab(true)}
              className={`px-4 py-2 rounded-lg ${showInactiveTab ? 'bg-blue-600 text-white' : 'bg-slate-200'}`}
            >
              Clientes Inactivos ({inactiveCustomers.length})
            </button>
          </div>
        )}

        {/* Grid de clientes */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(showInactiveTab ? inactiveCustomers : filteredCustomers).map((customer) => (
            <div key={customer.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-md transition-all duration-300">
              <div className="bg-gradient-to-r from-red-500 to-yellow-500 p-4 text-white">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-lg">
                      {customer.name} {customer.lastName}
                    </h3>
                    {customer.email && (
                      <p className="text-indigo-100 text-sm mt-1 flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        {customer.email}
                      </p>
                    )}
                  </div>
                  {!showInactiveTab && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleOpenModal(customer)}
                        className="p-1.5 bg-white/20 rounded-lg hover:bg-white/30 transition"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(customer)}
                        className="p-1.5 bg-white/20 rounded-lg hover:bg-red-500/50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
              
              <div className={`p-4 space-y-3 ${showInactiveTab ? 'opacity-60' : ''}`}>
                {customer.phone && (
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Phone className="w-4 h-4 text-slate-400" />
                    <span>{customer.phone}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span className="text-slate-500">Número de cliente:</span>
                  <span className="font-medium text-slate-700">{customer.customerNumber || '-'}</span>
                </div>
                {customer.address && (
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span className="truncate">{customer.address}</span>
                  </div>
                )}
                <div className="border-t border-slate-100 pt-3 mt-2">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-500">Límite de crédito:</span>
                    <span className="font-medium text-slate-700">{formatCurrency(customer.creditLimit)}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-500">Crédito usado:</span>
                    <span className="font-medium text-amber-600">{formatCurrency(customer.currentCredit)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Crédito disponible:</span>
                    <span className="font-medium text-emerald-600">{formatCurrency(customer.creditLimit - customer.currentCredit)}</span>
                  </div>
                </div>
                {showInactiveTab ? (
                  <button
                    onClick={() => handleReactivate(customer)}
                    className="w-full mt-2 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 flex items-center justify-center gap-2 text-sm font-medium"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reactivar
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => handleViewDetails(customer)}
                      className="w-full mt-2 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition flex items-center justify-center gap-2 text-sm font-medium"
                    >
                      <Eye className="w-4 h-4" />
                      Ver historial
                    </button>
                    <button
                      onClick={() => window.location.href = '/payments'}
                      className="w-full mt-2 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl hover:shadow-lg transition flex items-center justify-center gap-2 text-sm font-medium"
                    >
                      <CreditCardIcon className="w-4 h-4" />
                      Pagos a Crédito
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {(showInactiveTab ? inactiveCustomers.length === 0 : filteredCustomers.length === 0) && (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">
              {showInactiveTab ? 'No se encontraron clientes inactivos' : 'No se encontraron clientes'}
            </p>
          </div>
        )}
      </div>

      {/* Modal de cliente */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full my-8">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold bg-gradient-to-r from-red-600 to-yellow-500 bg-clip-text text-transparent">
                  {editingCustomer ? 'Editar Cliente' : 'Nuevo Cliente'}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {editingCustomer ? 'Modifica los datos del cliente' : 'Agrega un nuevo cliente al sistema'}
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Nombre *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Apellidos</label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Número de Cliente para Facturar</label>
                  <input
                      type="text"
                      value={formData.customerNumber}
                      onChange={(e) => setFormData({...formData, customerNumber: e.target.value})}
                      placeholder="Ej: CLI-001, CTE-001, etc."
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Teléfono</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Dirección</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">RFC</label>
                  <input
                    type="text"
                    value={formData.rfc}
                    onChange={(e) => setFormData({...formData, rfc: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Límite de crédito</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-500">$</span>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.creditLimit === '0' ? '' : formData.creditLimit}
                      onChange={(e) => setFormData({...formData, creditLimit: e.target.value === '' ? '0' : e.target.value})}
                      placeholder="0.00"
                      className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Notas</label>
                  <textarea
                    rows={3}
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder="Información adicional del cliente..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-yellow-500 text-white rounded-xl font-medium hover:shadow-lg transition disabled:opacity-50"
                >
                  {isLoading ? 'Guardando...' : (editingCustomer ? 'Actualizar' : 'Crear')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de detalles del cliente */}
      {showDetailModal && selectedCustomer && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full my-8">
            <div className="sticky top-0 bg-white border-b border-slate-100 p-6 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold text-slate-800">
                  {selectedCustomer.name} {selectedCustomer.lastName}
                </h3>
                <p className="text-sm text-slate-500">Historial de compras y crédito</p>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-2 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Estadísticas */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-red-50 rounded-xl p-4 text-center">
                  <p className="text-2xl font-bold text-red-600">
                    {selectedCustomer.stats?.totalPurchases || 0}
                  </p>
                  <p className="text-xs text-slate-600">Compras</p>
                </div>
                <div className="bg-emerald-50 rounded-xl p-4 text-center">
                  <p className="text-2xl font-bold text-emerald-600">
                    {formatCurrency(selectedCustomer.stats?.totalSpent || 0)}
                  </p>
                  <p className="text-xs text-slate-600">Gastado</p>
                </div>
                <div className="bg-amber-50 rounded-xl p-4 text-center">
                  <p className="text-2xl font-bold text-amber-600">
                    {formatCurrency(selectedCustomer.stats?.availableCredit || 0)}
                  </p>
                  <p className="text-xs text-slate-600">Crédito disponible</p>
                </div>
              </div>

              {/* Información de contacto */}
              <div className="bg-slate-50 rounded-xl p-4 space-y-2">
                <h4 className="font-semibold text-slate-800 mb-2">Información de contacto</h4>
                {selectedCustomer.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span>{selectedCustomer.email}</span>
                  </div>
                )}
                {selectedCustomer.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-slate-400" />
                    <span>{selectedCustomer.phone}</span>
                  </div>
                )}
                {selectedCustomer.address && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span>{selectedCustomer.address}</span>
                  </div>
                )}
                {selectedCustomer.rfc && (
                  <div className="flex items-center gap-2 text-sm">
                    <CreditCard className="w-4 h-4 text-slate-400" />
                    <span>RFC: {selectedCustomer.rfc}</span>
                  </div>
                )}
              </div>

              {/* Notas */}
              {selectedCustomer.notes && (
                <div className="bg-slate-50 rounded-xl p-4">
                  <h4 className="font-semibold text-slate-800 mb-2">Notas</h4>
                  <p className="text-sm text-slate-600">{selectedCustomer.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de crédito del cliente */}
      <CustomerCreditModal 
        customerId={selectedCustomerForCredit || ''} 
        isOpen={showCreditModal} 
        onClose={() => {
          setShowCreditModal(false);
          setSelectedCustomerForCredit(null);
          loadCustomers(); // Recargar para actualizar créditos
        }}
      />
    </div>
  );
};

export default Customers;
