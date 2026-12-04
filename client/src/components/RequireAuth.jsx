// Shows its children only to logged-in staff; everyone else goes to the login page
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ChangePasswordPage from '../pages/ChangePasswordPage.jsx';

export default function RequireAuth({ children }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return null; // a split second while we ask the server
  if (!user) return <Navigate to="/giris" replace state={{ from: location.pathname }} />;
  // Accounts created by the admin start with a temporary password
  if (user.mustChangePassword) return <ChangePasswordPage forced />;
  return children;
}
