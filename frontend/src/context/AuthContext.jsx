import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import * as api from '../api/misc';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('ps_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('ps_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .fetchMe()
      .then((u) => {
        setUser(u);
        localStorage.setItem('ps_user', JSON.stringify(u));
      })
      .catch(() => {
        localStorage.removeItem('ps_token');
        localStorage.removeItem('ps_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const { token, user: u } = await api.login(email, password);
    localStorage.setItem('ps_token', token);
    localStorage.setItem('ps_user', JSON.stringify(u));
    setUser(u);
    return u;
  };

  const register = async (payload) => {
    const { token, user: u } = await api.register(payload);
    localStorage.setItem('ps_token', token);
    localStorage.setItem('ps_user', JSON.stringify(u));
    setUser(u);
    return u;
  };

  const logout = () => {
    localStorage.removeItem('ps_token');
    localStorage.removeItem('ps_user');
    setUser(null);
  };

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
