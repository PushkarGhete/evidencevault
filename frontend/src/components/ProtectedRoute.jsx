import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2, ShieldOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Guards a route subtree behind authentication and, optionally, a specific
 * permission. This is a UI convenience only — the backend re-checks every
 * permission server-side on the actual API calls.
 */
export default function ProtectedRoute({ permission }) {
  const { isAuthenticated, isLoading, hasPermission } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-950">
        <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (permission && !hasPermission(permission)) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <ShieldOff className="h-10 w-10 text-danger-400" />
        <h1 className="text-lg font-semibold text-text-primary">Access denied</h1>
        <p className="text-sm text-text-secondary">You don&apos;t have permission to view this page.</p>
      </div>
    );
  }

  return <Outlet />;
}
