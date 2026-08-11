import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api, { setAccessToken, setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const hasCheckedSession = useRef(false);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  const applySession = useCallback((data) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
  }, []);

  // On first load, attempt a silent refresh using the httpOnly refresh cookie
  // so a page reload doesn't force a re-login while the session is still valid.
  useEffect(() => {
    if (hasCheckedSession.current) return;
    hasCheckedSession.current = true;

    api
      .post('/auth/refresh')
      .then((res) => applySession(res.data.data))
      .catch(() => clearSession())
      .finally(() => setIsLoading(false));
  }, [applySession, clearSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => clearSession());
  }, [clearSession]);

  const login = useCallback(
    async ({ email, password }) => {
      const res = await api.post('/auth/login', { email, password });
      applySession(res.data.data);
      return res.data.data.user;
    },
    [applySession]
  );

  const register = useCallback(async ({ name, email, password, organization }) => {
    const res = await api.post('/auth/register', { name, email, password, organization });
    return res.data.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const hasPermission = useCallback(
    (permission) => Boolean(user?.permissions?.includes(permission)),
    [user]
  );

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    login,
    register,
    logout,
    hasPermission,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
