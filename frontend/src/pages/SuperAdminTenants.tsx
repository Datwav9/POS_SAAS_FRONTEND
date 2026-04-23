import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '../components/SuperAdminLayout';
import { 
  Plus, 
  Pencil, 
  Trash2, 
  Search,
  X,
  Building2,
  Eye,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface Tenant {
  id: string;
  name: string;
  slug: string;
  subscriptionStatus: string;
  trialEndsAt: string;
  businessType: string;
  phone: string;
  address: string;
  isActive: boolean;
  createdAt: string;
  stats?: {
    users: number;
    products: number;
    sales: number;
    customers: number;
  };
}

const SuperAdminTenants = () => {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [filteredTenants, setFilteredTenants] = useState<Tenant[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    subscriptionStatus: 'active',
    businessType: '',
    phone: '',
    address: ''
  });

  useEffect(() => {
    loadTenants();
  }, []);

  useEffect(() => {
    filterTenants();
  }, [search, tenants]);

  const loadTenants = async () => {
    try {
      const response = await api.get('/super-admin/tenants');
      setTenants(response.data);
      setFilteredTenants(response.data);
    } catch (error) {
      toast.error('Error al cargar empresas');
    }
  };

  const filterTenants = () => {
    if (!search) {
      setFilteredTenants(tenants);
    } else {
      const filtered = tenants.filter(t => 
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.slug.toLowerCase().includes(search.toLowerCase()) ||
        t.businessType?.toLowerCase().includes(search.toLowerCase())
      );
      setFilteredTenants(filtered);
    }
  };

  const handleOpenModal = (tenant?: Tenant) => {
    if (tenant) {
      setEditingTenant(tenant);
      setFormData({
        name: tenant.name,
        slug: tenant.slug,
        subscriptionStatus: tenant.subscriptionStatus,
        businessType: tenant.businessType || '',
        phone: tenant.phone || '',
        address: tenant.address || ''
      });
    } else {
      setEditingTenant(null);
      setFormData({
        name: '',
        slug: '',
        subscriptionStatus: 'active',
        businessType: '',
        phone: '',
        address: ''
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (editingTenant) {
        await api.put(`/super-admin/tenants/${editingTenant.id}`, formData);
        toast.success('Empresa actualizada');
      } else {
        await api.post('/super-admin/tenants', formData);
        toast.success('Empresa creada');
      }
      loadTenants();
      setShowModal(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al guardar');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (tenant: Tenant) => {
    if (confirm(`¿Eliminar la empresa "${tenant.name}"?`)) {
      try {
        await api.delete(`/super-admin/tenants/${tenant.id}`);
        toast.success('Empresa eliminada');
        loadTenants();
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Error al eliminar');
      }
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return { label: 'Activa', color: 'bg-emerald-100 text-emerald-700', icon: <CheckCircle className="w-3 h-3" /> };
      case 'trial':
        return { label: 'Prueba', color: 'bg-amber-100 text-amber-700', icon: <Clock className="w-3 h-3" /> };
      default:
        return { label: 'Suspendida', color: 'bg-red-100 text-red-700', icon: <XCircle className="w-3 h-3" /> };
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <SuperAdminLayout>
      <div>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Gestión de Empresas</h1>
            <p className="text-sm text-slate-500 mt-1">Administra todas las empresas del sistema</p>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:shadow-lg transition"
          >
            <Plus className="w-5 h-5" />
            Nueva Empresa
          </button>
        </div>

        {/* Barra de búsqueda */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nombre, slug o tipo de negocio..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Tabla de empresas */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Empresa</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Slug</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase">Estado</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase">Usuarios</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase">Productos</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase">Ventas</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Registro</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTenants.map((tenant) => {
                  const status = getStatusBadge(tenant.subscriptionStatus);
                  return (
                    <tr key={tenant.id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
                            <Building2 className="w-5 h-5 text-indigo-600" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-800">{tenant.name}</p>
                            {tenant.businessType && (
                              <p className="text-xs text-slate-500">{tenant.businessType}</p>
                            )}
                          </div>
                        </div>
                       </td>
                      <td className="px-6 py-4 text-sm font-mono text-slate-600">{tenant.slug}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${status.color}`}>
                          {status.icon}
                          {status.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center text-sm text-slate-600">{tenant.stats?.users || 0}</td>
                      <td className="px-6 py-4 text-center text-sm text-slate-600">{tenant.stats?.products || 0}</td>
                      <td className="px-6 py-4 text-center text-sm text-slate-600">{tenant.stats?.sales || 0}</td>
                      <td className="px-6 py-4 text-sm text-slate-500">{formatDate(tenant.createdAt)}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleOpenModal(tenant)}
                          className="text-indigo-600 hover:text-indigo-700 mr-3"
                          title="Editar"
                        >
                          <Pencil className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(tenant)}
                          className="text-red-600 hover:text-red-700"
                          title="Eliminar"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredTenants.length === 0 && (
            <div className="text-center py-12">
              <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No se encontraron empresas</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de empresa */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {editingTenant ? 'Editar Empresa' : 'Nueva Empresa'}
                </h2>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Nombre *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Slug *</label>
                <input
                  type="text"
                  required
                  value={formData.slug}
                  onChange={(e) => setFormData({...formData, slug: e.target.value.toLowerCase()})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-xs text-slate-500 mt-1">Identificador único (ej: mi-empresa)</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Estado</label>
                <select
                  value={formData.subscriptionStatus}
                  onChange={(e) => setFormData({...formData, subscriptionStatus: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="active">Activa</option>
                  <option value="trial">Prueba</option>
                  <option value="suspended">Suspendida</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Tipo de negocio</label>
                <input
                  type="text"
                  value={formData.businessType}
                  onChange={(e) => setFormData({...formData, businessType: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Ropa, Abarrotes, Electrónica..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Teléfono</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Dirección</label>
                <textarea
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition disabled:opacity-50"
                >
                  {isLoading ? 'Guardando...' : (editingTenant ? 'Actualizar' : 'Crear')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
};

export default SuperAdminTenants;