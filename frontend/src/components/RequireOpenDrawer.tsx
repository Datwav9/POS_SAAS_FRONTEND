import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { Banknote } from 'lucide-react';

const RequireOpenDrawer = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading, checkDrawerStatus, hasOpenDrawer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [checking, setChecking] = useState(true);

  // Si es Super Admin, no validar caja
  if (user?.role === 'super_admin') {
    return <>{children}</>;
  }

  useEffect(() => {
    const verifyDrawer = async () => {
      if (!isLoading && user) {
        await checkDrawerStatus();
      }
      setChecking(false);
    };
    
    verifyDrawer();
  }, [isLoading, user]);

  if (isLoading || checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Verificando caja...</p>
        </div>
      </div>
    );
  }

  if (!hasOpenDrawer && user && location.pathname !== '/cash-drawer') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-sm p-8 max-w-md text-center">
          <div className="w-20 h-20 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Banknote className="w-10 h-10 text-amber-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Caja no abierta</h2>
          <p className="text-slate-500 mb-6">Debes abrir la caja antes de comenzar a vender</p>
          <button
            onClick={() => navigate('/cash-drawer')}
            className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-6 py-2.5 rounded-xl font-medium hover:shadow-lg transition"
          >
            Ir a apertura de caja
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default RequireOpenDrawer;