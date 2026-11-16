import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Plus, Edit2, Trash2, Lock } from 'lucide-react';

interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'gerente' | 'vendedor';
  createdAt: string;
  updatedAt: string;
}

interface FormData {
  email: string;
  fullName: string;
  password: string;
  role: 'admin' | 'gerente' | 'vendedor';
}

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>({
    email: '',
    fullName: '',
    password: '',
    role: 'vendedor'
  });

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (error) {
      toast.error('Error al cargar usuarios');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.email || !formData.fullName || !formData.role) {
      toast.error('Completa todos los campos');
      return;
    }

    if (!editingId && !formData.password) {
      toast.error('La contraseña es requerida para nuevos usuarios');
      return;
    }

    try {
      setLoading(true);
      if (editingId) {
        await api.put(`/users/${editingId}`, {
          email: formData.email,
          fullName: formData.fullName,
          role: formData.role
        });
        toast.success('Usuario actualizado');
      } else {
        await api.post('/users', formData);
        toast.success('Usuario creado');
      }
      setFormData({ email: '', fullName: '', password: '', role: 'vendedor' });
      setEditingId(null);
      setShowForm(false);
      loadUsers();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Error al guardar usuario';
      
      if (error.response?.status === 403) {
        toast.error('No tienes permisos suficientes para esta acción');
      } else if (error.response?.status === 400) {
        toast.error(errorMessage);
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (user: User) => {
    setFormData({
      email: user.email,
      fullName: user.fullName,
      password: '',
      role: user.role
    });
    setEditingId(user.id);
    setShowForm(true);
  };

  const handleDelete = async (userId: string, userName: string) => {
    if (!window.confirm(`¿Eliminar usuario "${userName}"?`)) return;

    try {
      const response = await api.delete(`/users/${userId}`);
      toast.success('Usuario eliminado correctamente');
      loadUsers();
    } catch (error: any) {
      console.error('Error completo:', error);
      console.error('Response:', error.response);
      console.error('Status:', error.response?.status);
      console.error('Data:', error.response?.data);
      
      // Capturar el mensaje del backend
      const errorMessage = error.response?.data?.message || error.message || 'Error al eliminar usuario';
      
      toast.error(errorMessage);
      console.log('Toast mostrado con:', errorMessage);
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-red-100 text-red-800';
      case 'gerente':
        return 'bg-yellow-100 text-yellow-800';
      case 'vendedor':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-100 sticky top-0 z-10">
        <div className="flex justify-between items-center px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.location.href = '/dashboard'}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all duration-200"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver
            </button>
            <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 to-yellow-500 bg-clip-text text-transparent">
              Gestión de Usuarios
            </h1>
          </div>
          <button
            onClick={() => {
              setShowForm(!showForm);
              setEditingId(null);
              setFormData({ email: '', fullName: '', password: '', role: 'vendedor' });
            }}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-500 to-yellow-500 text-white rounded-xl font-medium hover:shadow-lg transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            {showForm ? 'Cancelar' : '+ Nuevo Usuario'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="p-6">
        <div className="max-w-6xl mx-auto">
          {/* Formulario */}
          {showForm && (
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">
                {editingId ? 'Editar Usuario' : 'Crear Nuevo Usuario'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                      disabled={editingId ? true : false}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nombre Completo *
                    </label>
                    <input
                      type="text"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                  {!editingId && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Contraseña *
                      </label>
                      <input
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Rol *
                    </label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="vendedor">Vendedor</option>
                      <option value="gerente">Gerente</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 disabled:bg-gray-400 transition"
                >
                  {loading ? 'Guardando...' : editingId ? 'Actualizar' : 'Crear Usuario'}
                </button>
              </form>
            </div>
          )}

          {/* Tabla de Usuarios */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-100 border-b">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold text-gray-700">Email</th>
                  <th className="text-left px-6 py-3 font-semibold text-gray-700">Nombre Completo</th>
                  <th className="text-left px-6 py-3 font-semibold text-gray-700">Rol</th>
                  <th className="text-left px-6 py-3 font-semibold text-gray-700">Creado</th>
                  <th className="text-center px-6 py-3 font-semibold text-gray-700">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {loading && users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center px-6 py-4 text-gray-600">
                      Cargando usuarios...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center px-6 py-4 text-gray-600">
                      No hay usuarios registrados
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id} className="border-b hover:bg-gray-50">
                      <td className="px-6 py-3 text-gray-800">{user.email}</td>
                      <td className="px-6 py-3 text-gray-800">{user.fullName}</td>
                      <td className="px-6 py-3">
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getRoleColor(user.role)}`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-gray-600 text-sm">
                        {new Date(user.createdAt).toLocaleDateString('es-MX')}
                      </td>
                      <td className="px-6 py-3 text-center space-x-2">
                        <button
                          onClick={() => handleEdit(user)}
                          className="text-blue-600 hover:text-blue-800 inline-flex items-center gap-1"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {currentUser?.id !== user.id && (
                          <button
                            onClick={() => handleDelete(user.id, user.fullName)}
                            className="text-red-600 hover:text-red-800 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-4 h-4" />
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
