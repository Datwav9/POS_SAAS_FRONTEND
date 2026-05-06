import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Plus, 
  Pencil, 
  Search,
  X,
  Users,
  ArrowLeft,
  Mail,
  User,
  Shield,
  CheckCircle,
  XCircle,
  Trash2,
  RefreshCw
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface CompanyUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

const CompanyUsers = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<CompanyUser[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<CompanyUser[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<CompanyUser | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showInactive, setShowInactive] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    fullName: '',
    password: '',
    confirmPassword: '',
    role: 'cajero'
  });

  useEffect(() => {
    loadUsers();
  }, [showInactive]);

  useEffect(() => {
    filterUsers();
  }, [search, users]);

  const loadUsers = async () => {
    try {
      const params = new URLSearchParams();
      if (showInactive) params.append('includeInactive', 'true');
      const response = await api.get(`/company/users?${params.toString()}`);
      setUsers(response.data);
      setFilteredUsers(response.data);
    } catch (error) {
      toast.error('Error al cargar usuarios');
    }
  };

  const filterUsers = () => {
    if (!search) {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(u => 
        u.fullName.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase()) ||
        u.role.toLowerCase().includes(search.toLowerCase())
      );
      setFilteredUsers(filtered);
    }
  };

  const handleOpenModal = (userData?: CompanyUser) => {
    if (userData) {
      setEditingUser(userData);
      setFormData({
        email: userData.email,
        fullName: userData.fullName,
        password: '',
        confirmPassword: '',
        role: userData.role
      });
    } else {
      setEditingUser(null);
      setFormData({
        email: '',
        fullName: '',
        password: '',
        confirmPassword: '',
        role: 'cajero'
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editingUser && formData.password !== formData.confirmPassword) {
      toast.error('Las contraseñas no coinciden');
      return;
    }
    
    if (!editingUser && formData.password.length < 6) {
      toast.error('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    setIsLoading(true);
    try {
      if (editingUser) {
        await api.put(`/company/users/${editingUser.id}`, {
          fullName: formData.fullName,
          role: formData.role
        });
        toast.success('Usuario actualizado');
      } else {
        await api.post('/company/users', {
          email: formData.email,
          fullName: formData.fullName,
          password: formData.password,
          role: formData.role
        });
        toast.success('Usuario creado');
      }
      loadUsers();
      setShowModal(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al guardar usuario');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleStatus = async (userData: CompanyUser) => {
    const action = userData.isActive ? 'desactivar' : 'activar';
    if (confirm(`¿${action} al usuario ${userData.fullName}?`)) {
      try {
        await api.patch(`/company/users/${userData.id}/toggle-status`);
        toast.success(`Usuario ${action}do`);
        loadUsers();
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Error al cambiar estado');
      }
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return { label: 'Administrador', color: 'bg-indigo-100 text-indigo-700' };
      case 'gerente':
        return { label: 'Gerente', color: 'bg-blue-100 text-blue-700' };
      default:
        return { label: 'Cajero', color: 'bg-slate-100 text-slate-700' };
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
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-2 rounded-xl shadow-lg">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Usuarios de la Empresa
              </h1>
              <p className="text-xs text-slate-500">Gestiona los usuarios de tu empresa</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowInactive(!showInactive)}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition ${
                showInactive 
                  ? 'bg-amber-100 text-amber-700' 
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {showInactive ? '📋 Mostrando inactivos' : '👥 Solo activos'}
            </button>
            {user?.role === 'admin' && (
              <button
                onClick={() => handleOpenModal()}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:shadow-lg transition"
              >
                <Plus className="w-5 h-5" />
                <span>Nuevo Usuario</span>
              </button>
            )}
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100">
              <div className="w-8 h-8 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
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
        {/* Barra de búsqueda */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nombre, email o rol..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Tabla de usuarios */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Usuario</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Email</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Rol</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-slate-600 uppercase">Estado</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase">Registro</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((userData) => {
                  const roleBadge = getRoleBadge(userData.role);
                  return (
                    <tr key={userData.id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
                            <User className="w-5 h-5 text-indigo-600" />
                          </div>
                          <span className="font-medium text-slate-800">{userData.fullName}</span>
                        </div>
                       </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1 text-sm text-slate-600">
                          <Mail className="w-4 h-4 text-slate-400" />
                          {userData.email}
                        </div>
                        </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-lg text-xs font-medium ${roleBadge.color}`}>
                          {roleBadge.label}
                        </span>
                        </td>
                      <td className="px-6 py-4 text-center">
                        {userData.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                            <CheckCircle className="w-3 h-3" />
                            Activo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                            <XCircle className="w-3 h-3" />
                            Inactivo
                          </span>
                        )}
                        </td>
                      <td className="px-6 py-4 text-sm text-slate-500">{formatDate(userData.createdAt)}</td>
                      <td className="px-6 py-4 text-right">
                        {/* Solo admin puede editar, desactivar/activar */}
                        {user?.role === 'admin' && (
                          <>
                            <button
                              onClick={() => handleOpenModal(userData)}
                              className="text-indigo-600 hover:text-indigo-700 mr-3"
                              title="Editar"
                            >
                              <Pencil className="w-5 h-5" />
                            </button>
                            {userData.isActive ? (
                              <button
                                onClick={() => handleToggleStatus(userData)}
                                className="text-red-600 hover:text-red-700"
                                title="Desactivar"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleToggleStatus(userData)}
                                className="text-emerald-600 hover:text-emerald-700"
                                title="Restaurar"
                              >
                                <RefreshCw className="w-5 h-5" />
                              </button>
                            )}
                          </>
                        )}
                        {user?.role === 'gerente' && userData.role === 'cajero' && (
                          <button
                            onClick={() => handleOpenModal(userData)}
                            className="text-indigo-600 hover:text-indigo-700"
                            title="Editar"
                          >
                            <Pencil className="w-5 h-5" />
                          </button>
                        )}
                        </td>
                     </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredUsers.length === 0 && (
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No se encontraron usuarios</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de usuario */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {editingUser ? 'Modifica los datos del usuario' : 'Agrega un nuevo usuario a la empresa'}
                </p>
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
                <label className="block text-sm font-medium text-slate-700 mb-2">Nombre completo *</label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Email *</label>
                <input
                  type="email"
                  required
                  disabled={!!editingUser}
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 ${editingUser ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
              </div>

              {!editingUser && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Contraseña *</label>
                    <input
                      type="password"
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Confirmar contraseña *</label>
                    <input
                      type="password"
                      required
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Rol *</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({...formData, role: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {user?.role === 'admin' && <option value="admin">Administrador</option>}
                  {user?.role === 'admin' && <option value="gerente">Gerente</option>}
                  <option value="cajero">Cajero</option>
                </select>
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
                  {isLoading ? 'Guardando...' : (editingUser ? 'Actualizar' : 'Crear')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyUsers;