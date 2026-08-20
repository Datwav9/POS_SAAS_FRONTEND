import { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { Search, X } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  lastName: string;
  email?: string;
  phone?: string;
  currentCredit: number;
  creditLimit: number;
}

interface CustomerSearchSelectProps {
  onSelectCustomer: (customer: Customer) => void;
  selectedCustomer: Customer | null;
  placeholder?: string;
}

export default function CustomerSearchSelect({
  onSelectCustomer,
  selectedCustomer,
  placeholder = 'Buscar cliente por nombre...'
}: CustomerSearchSelectProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Cargar todos los clientes
  useEffect(() => {
    const loadCustomers = async () => {
      try {
        setLoading(true);
        const response = await api.get('/customers');
        const customersWithNumbers = response.data.map((customer: any) => ({
          ...customer,
          creditLimit: Number(customer.creditLimit),
          currentCredit: Number(customer.currentCredit)
        }));
        setCustomers(customersWithNumbers);
      } catch (error) {
        console.error('Error al cargar clientes:', error);
      } finally {
        setLoading(false);
      }
    };

    loadCustomers();
  }, []);

  // Filtrar clientes cuando cambia el texto de búsqueda
  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredCustomers([]);
      setIsOpen(false);
    } else {
      const filtered = customers.filter(
        (customer) =>
          `${customer.name} ${customer.lastName}`
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          customer.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          customer.phone?.includes(searchTerm)
      );
      setFilteredCustomers(filtered);
      setIsOpen(filtered.length > 0);
    }
  }, [searchTerm, customers]);

  // Cerrar dropdown al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectCustomer = (customer: Customer) => {
    onSelectCustomer(customer);
    setSearchTerm(`${customer.name} ${customer.lastName}`);
    setIsOpen(false);
  };

  const handleClear = () => {
    onSelectCustomer(null);
    setSearchTerm('');
    setFilteredCustomers([]);
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Cliente *
      </label>
      
      <div className="relative">
        <div className="absolute left-4 top-1/2 transform -translate-y-1/2">
          <Search className="w-5 h-5 text-gray-400" />
        </div>

        <input
          type="text"
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onFocus={() => {
            if (filteredCustomers.length > 0) {
              setIsOpen(true);
            }
          }}
          disabled={loading}
          className="w-full pl-12 pr-12 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />

        {selectedCustomer && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && filteredCustomers.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto">
          {filteredCustomers.map((customer) => (
            <button
              key={customer.id}
              type="button"
              onClick={() => handleSelectCustomer(customer)}
              className="w-full text-left px-4 py-3 hover:bg-blue-50 border-b border-gray-100 last:border-b-0 transition"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">
                    {customer.name} {customer.lastName}
                  </p>
                  <div className="flex gap-4 text-sm text-gray-500 mt-1">
                    {customer.email && <span>{customer.email}</span>}
                    {customer.phone && <span>{customer.phone}</span>}
                  </div>
                </div>
                <div className="ml-4 text-right">
                  <p className="text-xs text-gray-500">Crédito disponible</p>
                  <p className={`font-semibold ${
                    customer.creditLimit - customer.currentCredit > 0
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}>
                    ${(customer.creditLimit - customer.currentCredit).toFixed(2)}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Mostrar cliente seleccionado con información de crédito */}
      {selectedCustomer && !isOpen && (
        <div className="mt-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-gray-600">
            <strong>Cliente seleccionado:</strong> {selectedCustomer.name} {selectedCustomer.lastName}
          </p>
          <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
            <div>
              <span className="text-gray-600">Límite de crédito:</span>
              <p className="font-semibold text-gray-900">${selectedCustomer.creditLimit.toFixed(2)}</p>
            </div>
            <div>
              <span className="text-gray-600">Crédito disponible:</span>
              <p className={`font-semibold ${
                selectedCustomer.creditLimit - selectedCustomer.currentCredit > 0
                  ? 'text-green-600'
                  : 'text-red-600'
              }`}>
                ${(selectedCustomer.creditLimit - selectedCustomer.currentCredit).toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
