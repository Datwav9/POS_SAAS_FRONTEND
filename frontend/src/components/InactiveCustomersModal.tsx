import React, { useState, useEffect } from 'react';
import { X, Search, RefreshCw, UserCheck } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface Customer {
  id: string;
  name: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  creditLimit: number;
  currentCredit: number;
  updatedAt: string;
}

interface InactiveCustomersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestore: () => void;
}

const InactiveCustomersModal: React.FC<InactiveCustomersModalProps> = ({ isOpen, onClose, onRestore }) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadInactiveCustomers();
    }
  }, [isOpen, search]);

  const loadInactiveCustomers = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      
      const response = await api.get(`/customers/inactive/list?${params.toString()}`);
      setCustomers(response.data);
    } catch (error) {
      toast.error('Error al cargar clientes inactivos');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestore = async (customer: Customer) => {
    if (confirm(`¿Restaurar a ${customer.name} ${customer.lastName || ''}?`)) {
      try {
        await api.patch(`/customers/${customer.id}/restore`);
        toast.success('Cliente restaurado');
        loadInactiveCustomers();
        onRestore();
      } catch (error) {
        toast.error('Error al restaurar cliente');
      }
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
              Clientes Inactivos
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Clientes desactivados que pueden ser restaurados
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-slate-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar cliente inactivo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* Lista de clientes */}
        <div className="overflow-y-auto max-h-[60vh] p-4">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div>
            </div>
          ) : customers.length === 0 ? (
            <div className="text-center py-12">
              <UserCheck className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No hay clientes inactivos</p>
            </div>
          ) : (
            <div className="space-y-3">
              {customers.map((customer) => (
                <div key={customer.id} className="bg-slate-50 rounded-xl p-4 hover:shadow-md transition">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-slate-800">
                        {customer.name} {customer.lastName || ''}
                      </h3>
                      {customer.email && (
                        <p className="text-sm text-slate-500 mt-1">{customer.email}</p>
                      )}
                      {customer.phone && (
                        <p className="text-sm text-slate-500">{customer.phone}</p>
                      )}
                      <p className="text-xs text-slate-400 mt-2">
                        Eliminado: {formatDate(customer.updatedAt)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRestore(customer)}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Restaurar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50">
          <p className="text-xs text-slate-500 text-center">
            Los clientes eliminados permanecen aquí por 30 días antes de ser eliminados permanentemente
          </p>
        </div>
      </div>
    </div>
  );
};

export default InactiveCustomersModal;