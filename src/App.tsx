import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';

// Layouts
import AppLayout from './components/layout/AppLayout';
import LoginPage from './views/LoginPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import LoadingSpinner from './components/ui/LoadingSpinner';

// Pages (Lazy Loaded from modular structure)
import * as Modules from './modules/index';
import UnauthorizedPage from './modules/error/UnauthorizedPage';
import NotFoundPage from './modules/error/NotFoundPage';
import Card from './components/ui/Card';
import Button from './components/ui/Button';
import { LogOut } from 'lucide-react';
import { logout } from './services/authService';

const App: React.FC = () => {
  const { user, profile, loading } = useAuth();

  if (loading) return <LoadingSpinner />;

  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
          
          {/* Blocked Account */}
          <Route path="/blocked" element={
            <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4 font-inter">
              <Card className="max-w-md w-full p-8 text-center space-y-6">
                <div className="space-y-2">
                  <h1 className="text-2xl font-bold text-red-600">Tài khoản bị khóa</h1>
                  <p className="text-gray-600">Vui lòng liên hệ Admin để được hỗ trợ.</p>
                </div>
                <div className="pt-4 border-t border-gray-100">
                  <Button onClick={logout} variant="secondary" className="w-full gap-2 font-bold">
                    <LogOut className="w-4 h-4" /> Đăng xuất &amp; Dùng tài khoản khác
                  </Button>
                </div>
              </Card>
            </div>
          } />

          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Protected Main Layout Routes */}
          <Route element={
            <ProtectedRoute>
              <AppLayout profile={profile!} />
            </ProtectedRoute>
          }>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Modules.DashboardPage />} />
            <Route path="/materials" element={<Modules.MaterialsPage />} />
            <Route path="/production-orders" element={<Modules.ProductionOrdersPage profile={profile!} />} />
            <Route path="/production" element={<Modules.ProductionPage profile={profile!} />} />
            <Route path="/inventory" element={<Modules.InventoryPage />} />
            <Route path="/shipping" element={<Modules.ShippingPage profile={profile!} />} />
            <Route path="/orders" element={<Modules.OrdersPage profile={profile!} />} />
            <Route path="/customers" element={<Modules.CustomersPage />} />
            <Route path="/reports" element={<Modules.ReportsPage />} />
            <Route path="/drivers" element={<Modules.DriversPage />} />
            <Route path="/finance" element={<Modules.FinancePage />} />
            <Route path="/admin" element={<Modules.AdminPage />} />
          </Route>

          {/* 404 Route */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default App;
