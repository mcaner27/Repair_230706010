import { createContext, useContext, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSessionUser, setSessionUser } from '@/api/sessionStore';
import type { User, UserRole } from '@/types/api';

interface AuthContextValue {
  user: User | null;
  login: (user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case 'CUSTOMER':
      return '/customer';
    case 'SERVICE_EMPLOYEE':
      return '/dashboard';
    case 'TECHNICIAN':
      return '/technician/requests';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => getSessionUser());
  const queryClient = useQueryClient();

  const login = (nextUser: User) => {
    setSessionUser(nextUser);
    setUser(nextUser);
    queryClient.clear();
  };

  const logout = () => {
    setSessionUser(null);
    setUser(null);
    queryClient.clear();
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
