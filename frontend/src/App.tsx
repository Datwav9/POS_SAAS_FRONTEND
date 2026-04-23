import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { ThemeProvider } from './contexts/ThemeContext';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import RegisterTenant from './pages/RegisterTenant';
import POS from './pages/POS';
import AdminProducts from './pages/AdminProducts';
import Categories from './pages/Categories';
import CashDrawer from './pages/CashDrawer';
import Dashboard from './pages/Dashboard';
import SalesHistory from './pages/SalesHistory';
import Customers from './pages/Customers';
import Notifications from './pages/Notifications';
import AdvancedReports from './pages/AdvancedReports';
import Suppliers from './pages/Suppliers';
import Purchases from './pages/Purchases';
import Expenses from './pages/Expenses';
import Backup from './pages/Backup';
import SuperAdmin from './pages/SuperAdmin';
import RequireOpenDrawer from './components/RequireOpenDrawer';
import { useAuth } from './contexts/AuthContext';
import SuperAdminDashboard from './pages/SuperAdmin';
import SuperAdminTenants from './pages/SuperAdminTenants';
import SuperAdminUsers from './pages/SuperAdminUsers';
import CompanyUsers from './pages/CompanyUsers';

const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) => {
  const { token, user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Cargando...</p>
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
      {/* Rutas públicas */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<RegisterTenant />} />

      {/* Rutas protegidas */}
      <Route path="/pos" element={
        <ProtectedRoute allowedRoles={['admin', 'gerente', 'cajero']}>
          <RequireOpenDrawer>
            <POS />
          </RequireOpenDrawer>
        </ProtectedRoute>
      } />

      <Route path="/dashboard" element={
        <ProtectedRoute allowedRoles={['admin', 'gerente', 'super_admin']}>
          <Dashboard />
        </ProtectedRoute>
      } />

      <Route path="/admin/products" element={
        <ProtectedRoute allowedRoles={['admin', 'gerente']}>
          <RequireOpenDrawer>
            <AdminProducts />
          </RequireOpenDrawer>
        </ProtectedRoute>
      } />

      <Route path="/categories" element={
        <ProtectedRoute allowedRoles={['admin', 'gerente']}>
          <Categories />
        </ProtectedRoute>
      } />

      <Route path="/cash-drawer" element={
        <ProtectedRoute>
          <CashDrawer />
        </ProtectedRoute>
      } />

      <Route path="/customers" element={
        <ProtectedRoute allowedRoles={['admin', 'gerente']}>
          <Customers />
        </ProtectedRoute>
      } />

      <Route path="/sales-history" element={
        <ProtectedRoute allowedRoles={['admin', 'gerente']}>
          <SalesHistory />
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

      <Route path="/backup" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <Backup />
        </ProtectedRoute>
      } />

      <Route path="/notifications" element={
        <ProtectedRoute>
          <Notifications />
        </ProtectedRoute>
      } />

      <Route path="/super-admin" element={
        <ProtectedRoute allowedRoles={['super_admin']}>
          <SuperAdminDashboard />
        </ProtectedRoute>
      } />
      <Route path="/super-admin/tenants" element={
        <ProtectedRoute allowedRoles={['super_admin']}>
          <SuperAdminTenants />
        </ProtectedRoute>
      } />
      <Route path="/super-admin/users" element={
        <ProtectedRoute allowedRoles={['super_admin']}>
          <SuperAdminUsers />
        </ProtectedRoute>
      } />

      <Route path="/company/users" element={
        <ProtectedRoute allowedRoles={['admin', 'gerente']}>
          <CompanyUsers />
        </ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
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
              }}
            />
            <AppRoutes />
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;