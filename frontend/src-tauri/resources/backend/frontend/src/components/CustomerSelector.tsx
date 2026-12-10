import React, { useState, useEffect } from 'react';
import { Search, User, Plus, X } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface Customer {
  id: string;
  name: string;
  lastName: string;
  email: string;
  phone: string;
  creditLimit: number;
  currentCredit: number;
}

interface CustomerSelectorProps {
  onSelectCustomer: (customer: Customer | null) => void;
  selectedCustomer: Customer | null;
  showCreditOption?: boolean;
}

const CustomerSelector: React.FC<CustomerSelectorProps> = ({ 
  onSelectCustomer, 
  selectedCustomer,
  showCreditOption = false 
}) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/customers?isActive=true');
      setCustomers(response.data);
    } catch (error) {
      console.error('Error loading customers:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredCustomers = customers.filter(customer => 
    customer.name.toLowerCase().includes(search.toLowerCase()) ||
    customer.lastName?.toLowerCase().includes(search.toLowerCase()) ||
    customer.email?.toLowerCase().includes(search.toLowerCase()) ||
    customer.phone?.includes(search)
  );

  const handleSelectCustomer = (customer: Customer) => {
    onSelectCustomer(customer);
    setSearch('');
    setShowDropdown(false);
  };

  const handleClearCustomer = () => {
    onSelectCustomer(null);
    setSearch('');
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2
    }).format(value);
  };

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-slate-700 mb-2">
        Cliente
      </label>
      
      {selectedCustomer ? (
        <div className="flex items-center justify-between p-3 bg-indigo-50 rounded-xl border border-indigo-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-medium text-slate-800">
                {selectedCustomer.name} {selectedCustomer.lastName}
              </p>
              <p className="text-xs text-slate-500">
                {selectedCustomer.email || selectedCustomer.phone || 'Sin contacto'}
              </p>
              {showCreditOption && selectedCustomer.creditLimit > 0 && (
                <p className="text-xs text-indigo-600 mt-1">
                  Crédito disponible: {formatCurrency(selectedCustomer.creditLimit - selectedCustomer.currentCredit)}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={handleClearCustomer}
            className="p-1 rounded-lg hover:bg-indigo-100 transition"
          >
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              placeholder="Buscar cliente por nombre, email o teléfono..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          
          {showDropdown && search && (
            <div className="absolute z-20 w-full mt-1 bg-white rounded-xl shadow-lg border border-slate-100 max-h-64 overflow-auto">
              {isLoading ? (
                <div className="p-4 text-center text-slate-500">Cargando...</div>
              ) : filteredCustomers.length === 0 ? (
                <div className="p-4 text-center text-slate-500">No se encontraron clientes</div>
              ) : (
                filteredCustomers.map((customer) => (
                  <button
                    key={customer.id}
                    onClick={() => handleSelectCustomer(customer)}
                    className="w-full p-3 text-left hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-slate-800">
                          {customer.name} {customer.lastName}
                        </p>
                        {customer.email && (
                          <p className="text-xs text-slate-500">{customer.email}</p>
                        )}
                        {customer.phone && (
                          <p className="text-xs text-slate-500">{customer.phone}</p>
                        )}
                      </div>
                      {showCreditOption && customer.creditLimit > 0 && (
                        <div className="text-right">
                          <p className="text-xs text-slate-500">Crédito</p>
                          <p className="text-sm font-medium text-indigo-600">
                            {formatCurrency(customer.creditLimit - customer.currentCredit)}
                          </p>
                        </div>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CustomerSelector;