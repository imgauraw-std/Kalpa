import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const Ctx = createContext();
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('token'));

  useEffect(() => {
    if (loading) api('/auth/me').then(setUser).catch(() => {}).finally(() => setLoading(false));
  }, []);

  async function signIn(mode, body) {
    const data = await api(`/auth/${mode}`, { method: 'POST', body });
    localStorage.setItem('token', data.token);
    setUser(data.user);
  }
  const logout = () => { localStorage.removeItem('token'); setUser(null); };

  return <Ctx.Provider value={{ user, loading, signIn, logout }}>{children}</Ctx.Provider>;
}
