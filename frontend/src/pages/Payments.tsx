import { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ArrowLeft, Plus } from 'lucide-react';
import CustomerSearchSelect from '../components/CustomerSearchSelect';

interface Customer {
  id: string;
  name: string;
  lastName: string;
  email?: string;
  phone?: string;
  currentCredit: number;
  creditLimit: number;
}

interface Payment {
  id: string;
  customerId: string;
  customer?: {
    id: string;
    name: string;
    lastName?: string;
  };
  amount: number;
  paymentMethod: 'cash' | 'card' | 'transfer' | 'check';
  status: 'pending' | 'completed' | 'cancelled';
  notes?: string;
  createdAt: string;
}

interface PaymentSummary {
  totalPayments: number;
  totalAmount: number;
  paymentsByMethod: Record<string, number>;
}

export default function Payments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<PaymentSummary | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [showNewPaymentForm, setShowNewPaymentForm] = useState(false);
  const [selectedCustomerForPayment, setSelectedCustomerForPayment] = useState<Customer | null>(null);
  const [newPayment, setNewPayment] = useState({
    amount: '',
    paymentMethod: 'cash',
    notes: ''
  });

  // Cargar pagos
  const loadPayments = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (selectedCustomerId) params.append('customerId', selectedCustomerId);

      const response = await api.get(`/payments?${params.toString()}`);
      setPayments(response.data.payments);
      setSummary(response.data.summary);
    } catch (error) {
      toast.error('Error al cargar pagos');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomerForPayment(customer);
    // Llenar automáticamente el monto con lo que debe el cliente
    setNewPayment({
      ...newPayment,
      amount: Math.max(0, customer.currentCredit).toString()
    });
  };

  const handleSearchPayments = () => {
    loadPayments();
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedCustomerForPayment || !newPayment.amount) {
      toast.error('Selecciona un cliente e ingresa el monto');
      return;
    }

    try {
      setLoading(true);
      await api.post('/payments', {
        customerId: selectedCustomerForPayment.id,
        amount: parseFloat(newPayment.amount),
        paymentMethod: newPayment.paymentMethod,
        notes: newPayment.notes || null
      });

      toast.success('Pago registrado correctamente');
      setNewPayment({ amount: '', paymentMethod: 'cash', notes: '' });
      setSelectedCustomerForPayment(null);
      setShowNewPaymentForm(false);
      loadPayments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al registrar pago');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelPayment = async (paymentId: string) => {
    if (!window.confirm('¿Está seguro de que desea cancelar este pago?')) return;

    try {
      await api.put(`/payments/${paymentId}/cancel`);
      toast.success('Pago cancelado correctamente');
      loadPayments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al cancelar pago');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-100 sticky top-0 z-10">
        <div className="flex justify-between items-center px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.location.href = "/pos"}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all duration-200"
              title="Regresar al POS"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-medium">Volver al POS</span>
            </button>
            <h1 className="text-xl font-bold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
              Pagos a Crédito
            </h1>
          </div>
          <button
            onClick={() => setShowNewPaymentForm(!showNewPaymentForm)}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            {showNewPaymentForm ? 'Cancelar' : '+ Nuevo Pago'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="p-6">
        <div className="max-w-7xl mx-auto">
          {/* Formulario Nuevo Pago */}
          {showNewPaymentForm && (
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">Registrar Nuevo Pago</h2>
              <form onSubmit={handleCreatePayment} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <CustomerSearchSelect
                      onSelectCustomer={handleSelectCustomer}
                      selectedCustomer={selectedCustomerForPayment}
                      placeholder="Buscar cliente por nombre, email o teléfono..."
                    />
                  </div>

                  {/* Tarjeta de Cliente Seleccionado */}
                  {selectedCustomerForPayment && (
                    <div className="md:col-span-2 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Cliente</p>
                          <p className="text-lg font-semibold text-gray-800">
                            {selectedCustomerForPayment.name} {selectedCustomerForPayment.lastName}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600">Crédito Disponible</p>
                          <p className="text-lg font-semibold text-green-600">
                            ${(selectedCustomerForPayment.creditLimit - selectedCustomerForPayment.currentCredit).toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600">Debe</p>
                          <p className="text-lg font-semibold text-red-600">
                            ${selectedCustomerForPayment.currentCredit.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Monto *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={newPayment.amount}
                      onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })}
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Método de Pago
                    </label>
                    <select
                      value={newPayment.paymentMethod}
                      onChange={(e) => setNewPayment({ ...newPayment, paymentMethod: e.target.value as any })}
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="cash">Efectivo</option>
                      <option value="card">Tarjeta</option>
                      <option value="transfer">Transferencia</option>
                      <option value="check">Cheque</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Notas
                    </label>
                    <input
                      type="text"
                      placeholder="Notas adicionales"
                      value={newPayment.notes}
                      onChange={(e) => setNewPayment({ ...newPayment, notes: e.target.value })}
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition"
                >
                  {loading ? 'Guardando...' : 'Registrar Pago'}
                </button>
              </form>
            </div>
          )}

          {/* Filtros */}
          <div className="bg-white rounded-lg shadow-md p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Desde</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Hasta</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Cliente ID</label>
                <input
                  type="text"
                  placeholder="Filtrar por cliente"
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={handleSearchPayments}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition h-10"
              >
                Buscar
              </button>
            </div>
          </div>

          {/* Resumen */}
          {summary && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-white rounded-lg shadow-md p-4">
                <p className="text-gray-600 text-sm">Total de Pagos</p>
                <p className="text-3xl font-bold text-blue-600">{summary.totalPayments}</p>
              </div>
              <div className="bg-white rounded-lg shadow-md p-4">
                <p className="text-gray-600 text-sm">Monto Total</p>
                <p className="text-3xl font-bold text-green-600">${summary.totalAmount.toFixed(2)}</p>
              </div>
              <div className="bg-white rounded-lg shadow-md p-4">
                <p className="text-gray-600 text-sm">Métodos Usados</p>
                <div className="text-sm mt-2">
                  {Object.entries(summary.paymentsByMethod).map(([method, amount]) => (
                    <p key={method} className="text-gray-700">
                      {method}: ${(amount as number).toFixed(2)}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tabla de Pagos */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-100 border-b">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold text-gray-700">Fecha</th>
                  <th className="text-left px-6 py-3 font-semibold text-gray-700">Cliente</th>
                  <th className="text-left px-6 py-3 font-semibold text-gray-700">Monto</th>
                  <th className="text-left px-6 py-3 font-semibold text-gray-700">Método</th>
                  <th className="text-left px-6 py-3 font-semibold text-gray-700">Estado</th>
                  <th className="text-left px-6 py-3 font-semibold text-gray-700">Notas</th>
                  <th className="text-center px-6 py-3 font-semibold text-gray-700">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center px-6 py-4 text-gray-600">
                      Cargando...
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center px-6 py-4 text-gray-600">
                      No hay pagos registrados
                    </td>
                  </tr>
                ) : (
                  payments.map((payment) => (
                    <tr key={payment.id} className="border-b hover:bg-gray-50">
                      <td className="px-6 py-3 text-gray-800">
                        {format(new Date(payment.createdAt), 'dd/MM/yyyy HH:mm', { locale: es })}
                      </td>
                      <td className="px-6 py-3 text-gray-800">
                        {payment.customer ? `${payment.customer.name} ${payment.customer.lastName || ''}` : 'N/A'}
                      </td>
                      <td className="px-6 py-3 font-semibold text-green-600">
                        ${parseFloat(payment.amount.toString()).toFixed(2)}
                      </td>
                      <td className="px-6 py-3 text-gray-800 text-sm">
                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {payment.paymentMethod}
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <span
                          className={`px-2 py-1 rounded text-sm font-semibold ${
                            payment.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : payment.status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {payment.status}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-gray-600 text-sm">{payment.notes || '-'}</td>
                      <td className="px-6 py-3 text-center">
                        {payment.status === 'completed' && (
                          <button
                            onClick={() => handleCancelPayment(payment.id)}
                            className="text-red-600 hover:text-red-800 text-sm font-semibold"
                          >
                            Cancelar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
