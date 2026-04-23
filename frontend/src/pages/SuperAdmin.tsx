import React, { useState, useEffect } from 'react';
import SuperAdminLayout from '../components/SuperAdminLayout';
import { Building2, Users, Package, ShoppingCart, DollarSign, TrendingUp, CheckCircle, XCircle } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const SuperAdminDashboard = () => {
  const [stats, setStats] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [statsRes, tenantsRes] = await Promise.all([
        api.get('/super-admin/stats'),
        api.get('/super-admin/tenants')
      ]);
      setStats(statsRes.data);
      setTenants(tenantsRes.data);
    } catch (error) {
      toast.error('Error al cargar datos');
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

  if (isLoading) {
    return (
      <SuperAdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout>
      <div>
        <h1 className="text-2xl font-bold text-slate-800 mb-6">Dashboard Global</h1>
        
        {/* Tarjetas de estadísticas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
            <div className="flex items-center justify-between mb-2">
              <Building2 className="w-8 h-8 text-indigo-600" />
              <span className="text-2xl font-bold text-indigo-600">{stats?.summary?.totalTenants || 0}</span>
            </div>
            <p className="text-sm text-slate-600">Empresas registradas</p>
          </div>
          
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
            <div className="flex items-center justify-between mb-2">
              <Users className="w-8 h-8 text-emerald-600" />
              <span className="text-2xl font-bold text-emerald-600">{stats?.summary?.totalUsers || 0}</span>
            </div>
            <p className="text-sm text-slate-600">Usuarios totales</p>
          </div>
          
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
            <div className="flex items-center justify-between mb-2">
              <ShoppingCart className="w-8 h-8 text-amber-600" />
              <span className="text-2xl font-bold text-amber-600">{stats?.summary?.totalSales || 0}</span>
            </div>
            <p className="text-sm text-slate-600">Ventas totales</p>
          </div>
          
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
            <div className="flex items-center justify-between mb-2">
              <DollarSign className="w-8 h-8 text-emerald-600" />
              <span className="text-2xl font-bold text-emerald-600">{formatCurrency(stats?.summary?.totalRevenue || 0)}</span>
            </div>
            <p className="text-sm text-slate-600">Ingresos totales</p>
          </div>
        </div>

        {/* Estados de suscripción */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 mb-8">
          <h2 className="font-semibold text-slate-800 mb-4">Estados de Suscripción</h2>
          <div className="flex gap-4">
            <div className="flex-1 text-center p-3 bg-emerald-50 rounded-xl">
              <CheckCircle className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
              <p className="text-2xl font-bold text-emerald-600">{stats?.subscriptionStats?.active || 0}</p>
              <p className="text-xs text-slate-600">Activas</p>
            </div>
            <div className="flex-1 text-center p-3 bg-amber-50 rounded-xl">
              <TrendingUp className="w-5 h-5 text-amber-600 mx-auto mb-1" />
              <p className="text-2xl font-bold text-amber-600">{stats?.subscriptionStats?.trial || 0}</p>
              <p className="text-xs text-slate-600">Prueba</p>
            </div>
            <div className="flex-1 text-center p-3 bg-red-50 rounded-xl">
              <XCircle className="w-5 h-5 text-red-600 mx-auto mb-1" />
              <p className="text-2xl font-bold text-red-600">{stats?.subscriptionStats?.suspended || 0}</p>
              <p className="text-xs text-slate-600">Suspendidas</p>
            </div>
          </div>
        </div>

        {/* Últimas empresas registradas */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">Últimas Empresas Registradas</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-medium text-slate-500">Empresa</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-slate-500">Slug</th>
                  <th className="px-5 py-3 text-center text-xs font-medium text-slate-500">Estado</th>
                  <th className="px-5 py-3 text-center text-xs font-medium text-slate-500">Usuarios</th>
                  <th className="px-5 py-3 text-right text-xs font-medium text-slate-500">Registro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tenants.slice(0, 5).map((tenant) => (
                  <tr key={tenant.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 text-sm font-medium text-slate-800">{tenant.name}</td>
                    <td className="px-5 py-3 text-sm text-slate-600">{tenant.slug}</td>
                    <td className="px-5 py-3 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        tenant.subscriptionStatus === 'active' ? 'bg-emerald-100 text-emerald-700' :
                        tenant.subscriptionStatus === 'trial' ? 'bg-amber-100 text-amber-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {tenant.subscriptionStatus === 'active' ? 'Activa' :
                         tenant.subscriptionStatus === 'trial' ? 'Prueba' : 'Suspendida'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-center text-sm text-slate-600">{tenant.stats?.users || 0}</td>
                    <td className="px-5 py-3 text-right text-sm text-slate-500">
                      {new Date(tenant.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </SuperAdminLayout>
  );
};

export default SuperAdminDashboard;