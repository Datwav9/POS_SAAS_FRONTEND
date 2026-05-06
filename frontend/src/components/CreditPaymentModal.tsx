import React, { useState } from 'react';
import { X, Banknote, CreditCard, Wallet } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface CreditPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerId: string;
  customerName: string;
  currentDebt: number;
  onSuccess: () => void;
}

const CreditPaymentModal: React.FC<CreditPaymentModalProps> = ({
  isOpen,
  onClose,
  customerId,
  customerName,
  currentDebt,
  onSuccess
}) => {
  const [amount, setAmount] = useState<number>(currentDebt);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'transfer'>('cash');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (amount <= 0) {
      toast.error('El monto debe ser mayor a 0');
      return;
    }
    
    if (amount > currentDebt) {
      toast.error(`El monto no puede exceder la deuda actual: $${currentDebt.toFixed(2)}`);
      return;
    }

    setIsLoading(true);
    try {
      await api.post('/credit-payments', {
        customerId,
        amount,
        paymentMethod,
        reference,
        notes
      });
      
      toast.success(`Pago de crédito registrado: $${amount.toFixed(2)}`);
      onSuccess();
      onClose();
      resetForm();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al registrar pago');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setAmount(currentDebt);
    setPaymentMethod('cash');
    setReference('');
    setNotes('');
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2
    }).format(value);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
        <div className="flex justify-between items-center p-6 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Pagar Crédito</h2>
            <p className="text-sm text-slate-500 mt-1">
              Cliente: {customerName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
            <p className="text-sm text-slate-600">Deuda actual:</p>
            <p className="text-2xl font-bold text-amber-700">{formatCurrency(currentDebt)}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Monto a pagar *
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500">$</span>
              <input
                type="number"
                required
                step="0.01"
                min="0.01"
                max={currentDebt}
                value={amount}
                onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                className="w-full pl-8 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="0.00"
              />
            </div>
            {amount > currentDebt && (
              <p className="text-xs text-red-500 mt-1">El monto excede la deuda actual</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Método de pago *
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`flex items-center justify-center gap-2 py-2 px-4 rounded-xl transition ${
                  paymentMethod === 'cash'
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Banknote className="w-4 h-4" />
                <span className="text-sm font-medium">Efectivo</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`flex items-center justify-center gap-2 py-2 px-4 rounded-xl transition ${
                  paymentMethod === 'card'
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span className="text-sm font-medium">Tarjeta</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('transfer')}
                className={`flex items-center justify-center gap-2 py-2 px-4 rounded-xl transition ${
                  paymentMethod === 'transfer'
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Wallet className="w-4 h-4" />
                <span className="text-sm font-medium">Transferencia</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Referencia (opcional)
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="N° de recibo, transacción, etc."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Notas (opcional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Observaciones..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                onClose();
                resetForm();
              }}
              className="px-5 py-2 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isLoading || amount <= 0 || amount > currentDebt}
              className="px-5 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-medium hover:shadow-lg transition disabled:opacity-50"
            >
              {isLoading ? 'Procesando...' : `Pagar ${formatCurrency(amount)}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreditPaymentModal;