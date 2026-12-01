import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import Login from './pages/Login';
import POS from './pages/POS';
import AdminProducts from './pages/AdminProducts';
import CashDrawer from './pages/CashDrawer';
import RequireOpenDrawer from './components/RequireOpenDrawer';
import { useAuth } from './contexts/AuthContext';
import Dashboard from './pages/Dashboard';
import SalesHistory from './pages/SalesHistory';
import Customers from './pages/Customers';
import Notifications from './pages/Notifications';
import Categories from './pages/Categories';
import AdvancedReports from './pages/AdvancedReports';
import Suppliers from './pages/Suppliers';
import Purchases from './pages/Purchases';
import Expenses from './pages/Expenses';
import Payments from './pages/Payments';
import TicketConfig from './pages/TicketConfig';
import InventoryReceipt from './pages/InventoryReceipt';
import Users from './pages/Users';
import { PrinterSettings } from './components/PrinterSettings';

const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) => {
  const { token, user, isLoading } = useAuth();
  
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
  
  if (!token) {
    return <Navigate to="/login" />;
  }
  
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/pos" />;
  }
  
  return <>{children}</>;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/cash-drawer" element={
        <ProtectedRoute>
          <CashDrawer />
        </ProtectedRoute>
      } />
      <Route path="/pos" element={
        <ProtectedRoute>
          <RequireOpenDrawer>
            <POS />
          </RequireOpenDrawer>
        </ProtectedRoute>
      } />
      <Route path="/admin/products" element={
        <ProtectedRoute allowedRoles={['admin', 'gerente']}>
          <RequireOpenDrawer>
            <AdminProducts />
          </RequireOpenDrawer>
        </ProtectedRoute>
      } />
      <Route path="/sales-history" element={
  <ProtectedRoute allowedRoles={['admin', 'gerente']}>
    <SalesHistory />
  </ProtectedRoute>
} />
      <Route path="/dashboard" element={
  <ProtectedRoute allowedRoles={['admin', 'gerente']}>
    <Dashboard />
  </ProtectedRoute>
} />
<Route path="/notifications" element={
  <ProtectedRoute>
    <Notifications />
  </ProtectedRoute>
} />
      <Route path="/customers" element={
  <ProtectedRoute allowedRoles={['admin', 'gerente']}>
    <Customers />
  </ProtectedRoute>
} />
<Route path="/categories" element={
  <ProtectedRoute allowedRoles={['admin', 'gerente']}>
    <Categories />
  </ProtectedRoute>
} />
<Route path="/reports" element={
  <ProtectedRoute allowedRoles={['admin', 'gerente']}>
    <AdvancedReports />
  </ProtectedRoute>
} />
<Route path="/suppliers" element={
  <ProtectedRoute allowedRoles={['admin', 'gerente']}>
    <Suppliers />
  </ProtectedRoute>
} />
<Route path="/purchases" element={
  <ProtectedRoute allowedRoles={['admin', 'gerente']}>
    <Purchases />
  </ProtectedRoute>
} />
<Route path="/expenses" element={
  <ProtectedRoute allowedRoles={['admin', 'gerente']}>
    <Expenses />
  </ProtectedRoute>
} />

<Route path="/payments" element={
  <ProtectedRoute allowedRoles={['admin', 'gerente']}>
    <Payments />
  </ProtectedRoute>
} />

<Route path="/ticket-config" element={
  <ProtectedRoute allowedRoles={['admin', 'gerente']}>
    <TicketConfig />
  </ProtectedRoute>
} />

<Route path="/inventory-receipt" element={
  <ProtectedRoute allowedRoles={['admin', 'gerente', 'almacen']}>
    <RequireOpenDrawer>
      <InventoryReceipt />
    </RequireOpenDrawer>
  </ProtectedRoute>
} />

<Route path="/users" element={
  <ProtectedRoute allowedRoles={['admin']}>
   <Users />
  </ProtectedRoute>
} />

<Route path="/printers" element={
  <ProtectedRoute allowedRoles={['admin', 'gerente']}>
    <PrinterSettings />
  </ProtectedRoute>
} />

     <Route path="/" element={<Navigate to="/pos" />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 3000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 2000,
                iconTheme: {
                  primary: '#10B981',
                  secondary: '#fff',
                },
              },
              error: {
                duration: 4000,
                iconTheme: {
                  primary: '#EF4444',
                  secondary: '#fff',
                },
              },
            }}
          />
          <AppRoutes />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
