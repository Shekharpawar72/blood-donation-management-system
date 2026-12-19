import { createContext, useCallback, useEffect, useState } from 'react';
import api from '../services/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('bdms_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [profile, setProfile] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('bdms_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('bdms_token')));

  const refreshMe = useCallback(async () => {
    const activeToken = localStorage.getItem('bdms_token');
    if (!activeToken) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      const { user: fetchedUser, profile: fetchedProfile } = res.data.data;
      setUser(fetchedUser);
      setProfile(fetchedProfile);
      localStorage.setItem('bdms_user', JSON.stringify(fetchedUser));
    } catch {
      localStorage.removeItem('bdms_token');
      localStorage.removeItem('bdms_user');
      setToken(null);
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const loginSuccess = ({ token: newToken, user: newUser, profile: newProfile = null }) => {
    localStorage.setItem('bdms_token', newToken);
    localStorage.setItem('bdms_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setProfile(newProfile);
  };

  const logout = async () => {
    try {
      if (localStorage.getItem('bdms_token')) {
        await api.post('/auth/logout');
      }
    } catch {
      // Clear local session even if server is unreachable
    } finally {
      localStorage.removeItem('bdms_token');
      localStorage.removeItem('bdms_user');
      setToken(null);
      setUser(null);
      setProfile(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        loginSuccess,
        logout,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
