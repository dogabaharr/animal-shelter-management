// Who is logged in? Loaded once when the app opens, shared with every page.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../api/client.js';

const AuthContext = createContext(null);

export const ROLE_LABELS = { admin: 'Yönetici', veterinarian: 'Veteriner', staff: 'Çalışan' };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checking, setChecking] = useState(true);
  const [started, setStarted] = useState(false);
  // The public website doesn't need to know who is logged in; only check on staff pages
  const { pathname } = useLocation();
  const isStaffPage = pathname.startsWith('/panel') || pathname === '/giris';

  const check = useCallback(async () => {
    try {
      // The login cookie is sent automatically; /auth/me says who it belongs to
      setUser(await api.get('/auth/me'));
    } catch {
      setUser(null);
      const status = await api.get('/auth/status').catch(() => ({ needsSetup: false }));
      setNeedsSetup(status.needsSetup);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (isStaffPage && !started) {
      setStarted(true);
      check();
    }
  }, [isStaffPage, started, check]);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const value = {
    user,
    checking,
    needsSetup,
    isAdmin: user?.role === 'admin',
    login: async (phone, password) => setUser(await api.post('/auth/login', { phone, password })),
    setup: async (data) => {
      setUser(await api.post('/auth/setup', data));
      setNeedsSetup(false);
    },
    changePassword: async (currentPassword, newPassword) =>
      setUser(await api.post('/auth/change-password', { currentPassword, newPassword })),
    logout: async () => {
      await api.post('/auth/logout').catch(() => {});
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
