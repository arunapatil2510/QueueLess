import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getDashboardPath } from '../../utils/roleRoutes';

/**
 * Protects private routes: waits for /api/auth/me verification,
 * redirects unauthenticated users to /login, and enforces role checks.
 */
export function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-vh-100 d-flex flex-column justify-content-center align-items-center bg-light">
        <div
          className="spinner-border text-success mb-3"
          role="status"
          aria-label="Verifying session"
        />
        <p className="text-muted small mb-0">Verifying your session...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return <Outlet />;
}

/**
 * Prevents already logged-in users from seeing /login or /register.
 */
export function PublicOnlyRoute() {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-vh-100 d-flex flex-column justify-content-center align-items-center bg-light">
        <div
          className="spinner-border text-success mb-3"
          role="status"
          aria-label="Loading"
        />
      </div>
    );
  }

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return <Outlet />;
}
