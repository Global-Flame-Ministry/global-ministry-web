import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuthContext';

/** Pages only the main admin may open (Users, Recently deleted). Others go to the dashboard. */
export default function MainAdminOnly({ children }: { children: ReactNode }) {
  const { isMainAdmin, authReady } = useAuth();
  if (!authReady) return null;
  return isMainAdmin ? <>{children}</> : <Navigate to="/admin" replace />;
}
