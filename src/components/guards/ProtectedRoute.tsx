import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuthContext';

const ProtectedRoute = () => {
  const { isAuthenticated, authReady } = useAuth();
  const location = useLocation();
  if (!authReady) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center" role="status" aria-live="polite">
        <span className="sr-only">Checking your session…</span>
        <div className="w-8 h-8 border-2 border-current border-t-transparent rounded-full animate-spin opacity-60" />
      </div>
    );
  }
  return isAuthenticated
    ? <Outlet />
    : <Navigate to="/login" replace state={{ from: location.pathname }} />;
};

export default ProtectedRoute;