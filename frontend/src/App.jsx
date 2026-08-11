import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';

import PublicLayout from './layouts/PublicLayout';
import AuthLayout from './layouts/AuthLayout';
import AppLayout from './layouts/AppLayout';

import Landing from './pages/public/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import DashboardHome from './pages/dashboard/DashboardHome';
import CasesList from './pages/cases/CasesList';
import CaseDetails from './pages/cases/CaseDetails';
import Users from './pages/admin/Users';
import Roles from './pages/admin/Roles';
import AuditLogs from './pages/audit/AuditLogs';
import SecurityDashboard from './pages/security/SecurityDashboard';
import SearchResults from './pages/search/SearchResults';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Landing />} />
            </Route>

            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<DashboardHome />} />
                <Route path="/search" element={<SearchResults />} />
                <Route path="/cases" element={<ProtectedRoute permission="CASE_VIEW" />}>
                  <Route index element={<CasesList />} />
                  <Route path=":id" element={<CaseDetails />} />
                </Route>
                <Route path="/users" element={<ProtectedRoute permission="USER_EDIT" />}>
                  <Route index element={<Users />} />
                </Route>
                <Route path="/roles" element={<ProtectedRoute permission="USER_EDIT" />}>
                  <Route index element={<Roles />} />
                </Route>
                <Route path="/audit-logs" element={<ProtectedRoute permission="AUDIT_VIEW" />}>
                  <Route index element={<AuditLogs />} />
                </Route>
                <Route path="/security" element={<ProtectedRoute permission="AUDIT_VIEW" />}>
                  <Route index element={<SecurityDashboard />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ToastProvider>
  );
}
