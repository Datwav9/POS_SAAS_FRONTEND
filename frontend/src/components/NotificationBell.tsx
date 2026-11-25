import { useState, useEffect } from 'react';
import type { JSX } from 'react';
import { Bell, Check, TrendingDown, CreditCard, Info, X } from 'lucide-react';
import io from 'socket.io-client';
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

const NotificationBell = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [socket, setSocket] = useState<any>(null);

  // Cargar notificaciones y conectar WebSocket
  useEffect(() => {
    loadNotifications();
    initSocket();
    
    // Limpiar al desmontar
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []);

  // Actualizar contador cuando cambian las notificaciones
  useEffect(() => {
    setUnreadCount(notifications.filter(n => !n.isRead).length);
  }, [notifications]);

  // Inicializar conexión WebSocket
  const initSocket = () => {
    const token = localStorage.getItem('token');
    if (!token) {
      console.log('No hay token, no se conecta WebSocket');
      return;
    }

    console.log('Conectando a WebSocket...');
    const newSocket = io('http://localhost:3000', {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      console.log('✅ Conectado al servidor de notificaciones');
    });

    newSocket.on('new_notification', (notification: Notification) => {
      console.log('📨 Nueva notificación recibida:', notification);
      
      // Agregar al principio de la lista
      setNotifications(prev => [notification, ...prev]);
      
      // Mostrar toast flotante
      toast.custom((t) => (
        <div className={`${t.visible ? 'animate-in slide-in-from-right' : 'animate-out slide-out-to-right'} max-w-md w-full bg-white shadow-lg rounded-xl pointer-events-auto flex ring-1 ring-black ring-opacity-5`}>
          <div className="flex-1 w-0 p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 pt-0.5">
                {notification.type === 'stock' && <TrendingDown className="h-5 w-5 text-orange-500" />}
                {notification.type === 'credit' && <CreditCard className="h-5 w-5 text-yellow-500" />}
                {notification.type === 'sale' && <Check className="h-5 w-5 text-green-500" />}
                {notification.type === 'system' && <Info className="h-5 w-5 text-blue-500" />}
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm font-medium text-gray-900">{notification.title}</p>
                <p className="mt-1 text-sm text-gray-500">{notification.message}</p>
              </div>
            </div>
          </div>
          <div className="flex border-l border-gray-200">
            <button
              onClick={() => toast.dismiss(t.id)}
              className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-red-600 hover:text-red-500 focus:outline-none"
            >
              Cerrar
            </button>
          </div>
        </div>
      ), { duration: 5000 });
    });

    newSocket.on('connect_error', (error) => {
      console.error('Error de conexión WebSocket:', error);
    });

    newSocket.on('disconnect', () => {
      console.log('❌ Desconectado del servidor de notificaciones');
    });

    setSocket(newSocket);
  };

  // Cargar notificaciones desde el servidor
  const loadNotifications = async () => {
    try {
      const response = await api.get('/notifications?unreadOnly=false');
      setNotifications(response.data);
    } catch (error) {
      console.error('Error al cargar notificaciones:', error);
    }
  };

  // Marcar una notificación como leída
  const markAsRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, isRead: true } : n))
      );
    } catch (error) {
      console.error('Error al marcar como leída:', error);
    }
  };

  // Marcar todas como leídas
  const markAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      toast.success('Todas las notificaciones marcadas como leídas');
    } catch (error) {
      toast.error('Error al marcar notificaciones');
    }
  };

  // Obtener icono según tipo
  const getIcon = (type: string) => {
    const icons: { [key: string]: JSX.Element } = {
      stock: <TrendingDown className="w-5 h-5 text-orange-500" />,
      credit: <CreditCard className="w-5 h-5 text-yellow-500" />,
      sale: <Check className="w-5 h-5 text-green-500" />,
      system: <Info className="w-5 h-5 text-blue-500" />,
    };
    return icons[type] || <Info className="w-5 h-5 text-gray-500" />;
  };

  // Obtener color según prioridad
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'border-l-4 border-red-500';
      case 'medium': return 'border-l-4 border-yellow-500';
      default: return 'border-l-4 border-blue-500';
    }
  };

  // Formatear fecha relativa
  const formatDate = (date: string) => {
    const diff = new Date().getTime() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return 'Ahora';
    if (minutes < 60) return `Hace ${minutes} min`;
    if (hours < 24) return `Hace ${hours} h`;
    return `Hace ${days} d`;
  };

  return (
    <div className="relative">
      {/* Botón de la campana */}
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative p-2 rounded-xl hover:bg-slate-100 transition-all duration-200"
        title="Notificaciones"
      >
        <Bell className="w-5 h-5 text-slate-600" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown de notificaciones */}
      {showDropdown && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowDropdown(false)}
          />
          <div className="absolute right-0 mt-2 w-96 bg-white rounded-2xl shadow-xl border border-slate-100 z-50 overflow-hidden">
            {/* Header */}
            <div className="flex justify-between items-center p-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">Notificaciones</h3>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-red-600 hover:text-red-700 transition"
                >
                  Marcar todas como leídas
                </button>
              )}
            </div>

            {/* Lista de notificaciones */}
            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-8 text-center">
                  <Bell className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500">No hay notificaciones</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Las alertas aparecerán aquí
                  </p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 border-b border-slate-100 hover:bg-slate-50 transition cursor-pointer ${getPriorityColor(notification.priority)} ${!notification.isRead ? 'bg-red-50/30' : ''}`}
                    onClick={() => markAsRead(notification.id)}
                  >
                    <div className="flex gap-3">
                      <div className="flex-shrink-0">
                        {getIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <p className="text-sm font-medium text-slate-800">
                            {notification.title}
                          </p>
                          <span className="text-xs text-slate-400 ml-2 whitespace-nowrap">
                            {formatDate(notification.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                          {notification.message}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default NotificationBell;
