import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Bell, 
  Check, 
  X, 
  AlertTriangle, 
  TrendingDown, 
  CreditCard, 
  Info,
  ArrowLeft,
  Trash2
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'stock' | 'credit' | 'sale' | 'system';
  priority: 'low' | 'medium' | 'high';
  isRead: boolean;
  createdAt: string;
  metadata?: any;
}

const Notifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const response = await api.get('/notifications');
      setNotifications(response.data);
    } catch (error) {
      toast.error('Error al cargar notificaciones');
    } finally {
      setIsLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, isRead: true } : n))
      );
    } catch (error) {
      toast.error('Error al marcar notificación');
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      toast.success('Todas las notificaciones marcadas como leídas');
    } catch (error) {
      toast.error('Error al marcar notificaciones');
    }
  };

  const getIcon = (type: string) => {
    const icons: { [key: string]: JSX.Element } = {
      stock: <TrendingDown className="w-6 h-6 text-orange-500" />,
      credit: <CreditCard className="w-6 h-6 text-yellow-500" />,
      sale: <Check className="w-6 h-6 text-green-500" />,
      system: <Info className="w-6 h-6 text-blue-500" />,
    };
    return icons[type] || <Info className="w-6 h-6 text-gray-500" />;
  };

  const getPriorityBadge = (priority: string) => {
    const badges: { [key: string]: { label: string; color: string } } = {
      high: { label: 'Alta', color: 'bg-red-100 text-red-700' },
      medium: { label: 'Media', color: 'bg-yellow-100 text-yellow-700' },
      low: { label: 'Baja', color: 'bg-blue-100 text-blue-700' },
    };
    return badges[priority] || badges.low;
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Cargando notificaciones...</p>
        </div>
      </div>
    );
  }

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
              <span className="text-sm font-medium">Volver</span>
            </button>
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-2 rounded-xl shadow-lg">
              <Bell className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Notificaciones
              </h1>
              <p className="text-xs text-slate-500">Alertas y eventos del sistema</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {notifications.some(n => !n.isRead) && (
              <button
                onClick={markAllAsRead}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-100 text-indigo-700 hover:bg-indigo-200 transition"
              >
                <Check className="w-4 h-4" />
                <span className="text-sm font-medium">Leer todas</span>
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
        <div className="max-w-4xl mx-auto space-y-3">
          {notifications.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-12 text-center">
              <Bell className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-800 mb-2">No hay notificaciones</h3>
              <p className="text-slate-500">Todas las notificaciones aparecerán aquí</p>
            </div>
          ) : (
            notifications.map((notification) => {
              const priorityBadge = getPriorityBadge(notification.priority);
              return (
                <div
                  key={notification.id}
                  className={`bg-white rounded-2xl shadow-sm border transition-all duration-200 ${
                    !notification.isRead ? 'border-indigo-200 shadow-md' : 'border-slate-100'
                  }`}
                >
                  <div className="p-5">
                    <div className="flex gap-4">
                      <div className="flex-shrink-0">
                        {getIcon(notification.type)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2 flex-wrap">
                          <h3 className="font-semibold text-slate-800">
                            {notification.title}
                          </h3>
                          <span className={`px-2 py-0.5 rounded-lg text-xs font-medium ${priorityBadge.color}`}>
                            {priorityBadge.label}
                          </span>
                          {!notification.isRead && (
                            <span className="px-2 py-0.5 rounded-lg text-xs font-medium bg-indigo-100 text-indigo-700">
                              Nueva
                            </span>
                          )}
                        </div>
                        <p className="text-slate-600 text-sm mb-3">
                          {notification.message}
                        </p>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-slate-400">
                            {formatDate(notification.createdAt)}
                          </span>
                          {!notification.isRead && (
                            <button
                              onClick={() => markAsRead(notification.id)}
                              className="text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              Marcar como leída
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default Notifications;