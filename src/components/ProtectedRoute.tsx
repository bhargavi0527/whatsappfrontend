import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

// Routes that agents can access
const AGENT_ALLOWED_ROUTES = ['/conversations', '/logs'];

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div>Loading...</div>; // You can replace this with a proper loading component
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check if user is an agent and trying to access a restricted route
  // Check both old role system and new role_obj system
  const isAgent = user?.role === 'AGENT' || user?.role_obj?.name === 'AGENT';
  if (isAgent) {
    const isAllowedRoute = AGENT_ALLOWED_ROUTES.some(route => 
      location.pathname === route || location.pathname.startsWith(route + '/')
    );
    
    if (!isAllowedRoute) {
      // Redirect agents to conversations page if they try to access restricted routes
      return <Navigate to="/conversations" replace />;
    }
  }

  return <>{children}</>;
} 