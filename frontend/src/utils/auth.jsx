import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, onSessionExpired, setToken } from './api';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));
  const [expired, setExpired] = useState(false);

  function logOut() {
    setToken(null);
    setUser(null);
  }

  useEffect(() => {
    onSessionExpired(() => {
      logOut();
      setExpired(true);
    });
    if (!getToken()) return;
    api('GET', '/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function signIn(path, fields) {
    const data = await api('POST', path, fields);
    setToken(data.token);
    setExpired(false);
    setUser(data.user);
  }

  return (
    <AuthContext.Provider value={{ user, loading, expired, signIn, logOut }}>{children}</AuthContext.Provider>
  );
}
