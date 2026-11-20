import React, { useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Banknote } from 'lucide-react';

interface RequireOpenDrawerProps {
  children: React.ReactNode;
}

const RequireOpenDrawer: React.FC<RequireOpenDrawerProps> = ({ children }) => {
  const { hasOpenDrawer, user, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && user && !hasOpenDrawer) {
      navigate('/cash-drawer');
    }
  }, [hasOpenDrawer, isLoading, user, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!hasOpenDrawer && user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white rounded-lg shadow-sm p-8 max-w-md text-center">
          <Banknote className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Caja no abierta</h2>
          <p className="text-gray-600 mb-4">
            Debes abrir la caja antes de comenzar a vender
          </p>
          <button
            onClick={() => navigate('/cash-drawer')}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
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
