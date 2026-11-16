import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import api from '../services/api';

interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  hasOpenDrawer: boolean;
  checkDrawerStatus: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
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
      // Verificar si tiene caja abierta al cargar
      checkDrawerStatus();
    } else {
      setIsLoading(false);
    }
  }, []);

  const checkDrawerStatus = async () => {
    try {
      const response = await api.get('/cash-drawer/active');
      setHasOpenDrawer(true);
    } catch (error: any) {
      if (error.response?.status === 404) {
        setHasOpenDrawer(false);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await axios.post('http://localhost:3000/api/auth/login', {
        email,
        password
      });
      
      const { token, user } = response.data;
      setToken(token);
      setUser(user);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      // Verificar si tiene caja abierta
      await checkDrawerStatus();
      
      toast.success(`¡Bienvenido ${user.fullName}!`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al iniciar sesión');
      throw error;
    }
  };

  const register = async (data: any) => {
    try {
      const response = await axios.post('http://localhost:3000/api/auth/register', data);
      const { token, user } = response.data;
      setToken(token);
      setUser(user);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      toast.success('Registro exitoso');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al registrar');
      throw error;
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setHasOpenDrawer(false);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
    toast.success('Sesión cerrada');
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      hasOpenDrawer,
      checkDrawerStatus,
      login, 
      register, 
      logout, 
      isLoading 
    }}>
      {children}
    </AuthContext.Provider>
  );
};
