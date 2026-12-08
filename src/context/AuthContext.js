import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    if (typeof window === 'undefined') return null;
    try { return JSON.parse(localStorage.getItem('admin')); } catch { return null; }
  });

  const login = (data) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('admin', JSON.stringify(data));
    localStorage.setItem('token', data.token);
    setAdmin(data);
  };

  const logout = () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('admin');
    localStorage.removeItem('token');
    setAdmin(null);
  };

  const isAuthenticated = () =>
    typeof window !== 'undefined' && !!localStorage.getItem('token');

  return (
    <AuthContext.Provider value={{ admin, login, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
