import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { token, admin, checking } = useAuth();

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-charcoal-950 text-stonecream-200">
        Verifying admin session...
      </div>
    );
  }

  if (!token || !admin) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}
