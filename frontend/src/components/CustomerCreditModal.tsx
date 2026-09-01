import { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface CustomerCreditSummary {
  customer: {
    id: string;
    name: string;
    lastName?: string;
    email?: string;
    phone?: string;
  };
  creditLimit: number;
  currentCredit: number;
  totalCreditSales: number;
  totalPaid: number;
  creditUtilization: {
    percentage: string;
    available: number;
  };
  salesCount: number;
  paymentsCount: number;
}

interface Payment {
  id: string;
  amount: number;
  paymentMethod: string;
  status: string;
  notes?: string;
  createdAt: string;
}

interface CustomerCreditModalProps {
  customerId: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function CustomerCreditModal({ customerId, isOpen, onClose }: CustomerCreditModalProps) {
  const [summary, setSummary] = useState<CustomerCreditSummary | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [newPayment, setNewPayment] = useState({
    amount: '',
    paymentMethod: 'cash',
    notes: ''
  });

  useEffect(() => {
    if (isOpen && customerId) {
      loadCustomerCredit();
      loadPayments();
    }
  }, [isOpen, customerId]);

  const loadCustomerCredit = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/payments/credit-summary/${customerId}`);
      setSummary(response.data);
    } catch (error) {
      toast.error('Error al cargar información de crédito');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadPayments = async () => {
    try {
      const response = await api.get(`/payments/customer/${customerId}`);
      setPayments(response.data);
    } catch (error) {
      console.error(error);
    }
  };

  const handleMakePayment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPayment.amount) {
      toast.error('Ingrese el monto');
      return;
    }

    try {
      setLoading(true);
      await api.post('/payments', {
        customerId,
        amount: parseFloat(newPayment.amount),
        paymentMethod: newPayment.paymentMethod,
        notes: newPayment.notes || null
      });

      toast.success('Pago registrado correctamente');
      setNewPayment({ amount: '', paymentMethod: 'cash', notes: '' });
      loadCustomerCredit();
      loadPayments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al registrar pago');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full mx-4 max-h-96 overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 flex justify-between items-center">
          <h2 className="text-2xl font-bold">Crédito del Cliente</h2>
          <button
            onClick={onClose}
            className="text-white hover:bg-blue-800 p-1 rounded transition"
          >
            ✕
          </button>
        </div>

        {loading && !summary ? (
          <div className="p-8 text-center">
            <p className="text-gray-600">Cargando...</p>
          </div>
        ) : summary ? (
          <div className="p-6 space-y-6">
            {/* Información del Cliente */}
            <div>
              <h3 className="font-semibold text-gray-800 mb-2">Cliente</h3>
              <p className="text-gray-700">
                {summary.customer.name} {summary.customer.lastName || ''}
              </p>
              {summary.customer.email && (
                <p className="text-gray-600 text-sm">{summary.customer.email}</p>
              )}
            </div>

            {/* Resumen de Crédito */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-gray-600 text-sm">Límite de Crédito</p>
                <p className="text-2xl font-bold text-blue-600">
                  ${Number(summary.creditLimit).toFixed(2)}
                </p>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-gray-600 text-sm">Crédito Utilizado</p>
                <p className="text-2xl font-bold text-red-600">
                  ${Number(summary.currentCredit).toFixed(2)}
                </p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-gray-600 text-sm">Disponible</p>
                <p className="text-2xl font-bold text-green-600">
                  ${Number(summary.creditUtilization.available).toFixed(2)}
                </p>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <p className="text-gray-600 text-sm">Utilización</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {summary.creditUtilization.percentage}%
                </p>
              </div>
            </div>

            {/* Formulario de Pago */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-3">Registrar Pago</h3>
              <form onSubmit={handleMakePayment} className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Monto *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={newPayment.amount}
                    onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Método
                    </label>
                    <select
                      value={newPayment.paymentMethod}
                      onChange={(e) => setNewPayment({ ...newPayment, paymentMethod: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    >
                      <option value="cash">Efectivo</option>
                      <option value="card">Tarjeta</option>
                      <option value="transfer">Transferencia</option>
                      <option value="check">Cheque</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Notas
                    </label>
                    <input
                      type="text"
                      placeholder="Opcional"
                      value={newPayment.notes}
                      onChange={(e) => setNewPayment({ ...newPayment, notes: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition font-semibold text-sm"
                >
                  {loading ? 'Registrando...' : 'Registrar Pago'}
                </button>
              </form>
            </div>

            {/* Histórico de Pagos */}
            {payments.length > 0 && (
              <div>
                <h3 className="font-semibold text-gray-800 mb-3">Últimos Pagos</h3>
                <div className="space-y-2">
                  {payments.slice(0, 5).map((payment) => (
                    <div key={payment.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg text-sm">
                      <div>
                        <p className="font-medium text-gray-800">
                          ${parseFloat(payment.amount.toString()).toFixed(2)}
                        </p>
                        <p className="text-gray-600 text-xs">
                          {format(new Date(payment.createdAt), 'dd/MM/yyyy', { locale: es })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium text-blue-600">{payment.paymentMethod}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
