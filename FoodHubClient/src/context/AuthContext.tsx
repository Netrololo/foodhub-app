import React, { createContext, useContext, useState, useEffect } from 'react';

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  bonusPoints: number;
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isAdmin: boolean;
  login: (token: string, user: UserProfile) => void;
  logout: () => void;
  updateBonusPoints: (points: number) => void;
  refreshBonus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('foodhub_token'));
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('foodhub_user');
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    return { bonusPoints: 100, ...parsed };
  });

  useEffect(() => {
    if (token && user) {
      localStorage.setItem('foodhub_token', token);
      localStorage.setItem('foodhub_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('foodhub_token');
      localStorage.removeItem('foodhub_user');
    }
  }, [token, user]);

  const login = (newToken: string, newUser: UserProfile) => {
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  const updateBonusPoints = (points: number) => {
    setUser((prev) => (prev ? { ...prev, bonusPoints: points } : null));
  };

  const refreshBonus = async () => {
    if (!user?.email) return;
    try {
      const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
      const res = await fetch(`${apiUrl}/auth/bonus/${encodeURIComponent(user.email)}`);
      if (res.ok) {
        const data = await res.json();
        updateBonusPoints(data.bonusPoints);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user?.email) refreshBonus();
  }, [user?.email]);

  const isAdmin = user?.role === 'Admin';

  return (
    <AuthContext.Provider value={{ user, token, isAdmin, login, logout, updateBonusPoints, refreshBonus }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
