import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import api from '../services/api';
import toast from 'react-hot-toast';

interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
  tenantId?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  hasOpenDrawer: boolean;
  checkDrawerStatus: () => Promise<boolean>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [hasOpenDrawer, setHasOpenDrawer] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
      axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
      
      // Verificar estado de la caja después de restaurar sesión
      checkDrawerStatus();
    }
    setIsLoading(false);
  }, []);

  const checkDrawerStatus = async (): Promise<boolean> => {
    try {
      const response = await api.get('/cash-drawer/active');
      setHasOpenDrawer(true);
      return true;
    } catch (error: any) {
      if (error.response?.status === 404) {
        setHasOpenDrawer(false);
      }
      return false;
    }
  };

const login = async (email: string, password: string) => {
  try {
    const response = await axios.post('http://localhost:3000/api/auth/login', {
      email,
      password
    });
    
    const { token, user } = response.data;
    
    console.log('✅ Login exitoso');
    console.log('Usuario:', user);
    console.log('Rol:', user.role);
    
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    
    setToken(token);
    setUser(user);
    
    // Verificar estado de la caja (solo para no super_admin)
    if (user.role !== 'super_admin') {
      await checkDrawerStatus();
    }
    
    toast.success(`¡Bienvenido ${user.fullName}!`);
    
    // Redirigir según el rol
    if (user.role === 'super_admin') {
      window.location.href = '/super-admin';
    } else {
      window.location.href = '/pos';
    }
    
  } catch (error: any) {
    console.error('❌ Error en login:', error.response?.data);
    toast.error(error.response?.data?.message || 'Error al iniciar sesión');
    throw error;
  }
};

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
    setToken(null);
    setUser(null);
    setHasOpenDrawer(false);
    toast.success('Sesión cerrada');
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      hasOpenDrawer,
      checkDrawerStatus,
      login, 
      logout, 
      isLoading 
    }}>
      {children}
    </AuthContext.Provider>
  );
};