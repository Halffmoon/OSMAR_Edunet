import { useState, createContext, useContext, ReactNode } from 'react';

export type UserRole = 'ship_operator' | 'authority' | 'admin' | 'environmental_agency';

export interface User {
  id: string;
  name: string;
  email: string;
  gmtId: string;
  role: UserRole;
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (gmtId: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock users for demo
const mockUsers: Record<string, User> = {
  'GMT-001-ADMIN': {
    id: '1',
    name: 'Hetvi Hinsu',
    email: 'admin@oceanguard.io',
    gmtId: 'GMT-001-ADMIN',
    role: 'admin',
  },
  'GMT-002-SHIP': {
    id: '2',
    name: 'Pavan Thakkar',
    email: 'operator@vessel.com',
    gmtId: 'GMT-002-SHIP',
    role: 'ship_operator',
  },
  'GMT-003-AUTH': {
    id: '3',
    name: 'Krisha Pandya',
    email: 'authority@port.gov',
    gmtId: 'GMT-003-AUTH',
    role: 'authority',
  },
  'GMT-004-ENV': {
    id: '4',
    name: 'Zenisha Devani',
    email: 'monitor@epa.gov',
    gmtId: 'GMT-004-ENV',
    role: 'environmental_agency',
  },
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const login = async (gmtId: string, email: string, password: string): Promise<boolean> => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const foundUser = mockUsers[gmtId];
    if (foundUser && foundUser.email === email && password.length >= 4) {
      setUser(foundUser);
      return true;
    }
    return false;
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
