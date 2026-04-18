import React, { createContext, useContext, useEffect, useState } from 'react';
import { UserProfile } from '@/src/types';
import { storage } from '@/src/lib/localStorage';

interface AuthContextType {
  user: UserProfile | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
  login: async () => {},
  signup: async () => {},
  logout: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = storage.getCurrentUser();
    if (savedUser) {
      setUser(savedUser);
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const users = storage.getUsers();
    const found = users.find(u => u.email === email && u.password === password);
    if (found) {
      setUser(found);
      storage.setCurrentUser(found);
    } else {
      throw new Error('Invalid email or password');
    }
  };

  const signup = async (email: string, password: string, name: string) => {
    const users = storage.getUsers();
    if (users.some(u => u.email === email)) {
      throw new Error('User already exists');
    }
    const newUser: UserProfile = {
      uid: Math.random().toString(36).substr(2, 9),
      email,
      password,
      displayName: name,
      role: users.length === 0 ? 'admin' : 'user', // First user is admin
      createdAt: new Date().toISOString(),
    };
    storage.saveUser(newUser);
    setUser(newUser);
    storage.setCurrentUser(newUser);
  };

  const logout = () => {
    setUser(null);
    storage.setCurrentUser(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      profile: user, 
      loading, 
      isAdmin: user?.role === 'admin',
      login,
      signup,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
