import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center">Checking your session...</p>;
  if (!user) return <Navigate to="/roles" replace />;
  if (!roles.includes(user.role)) return <Navigate to={`/dashboard/${user.role}`} replace />;
  return children;
}
