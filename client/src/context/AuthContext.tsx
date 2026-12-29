import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, pass: string) => Promise<User>;
  register: (data: { email: string; username: string; fullName: string; password: string }) => Promise<User>;
  loginWithOAuthToken: (accessToken: string) => Promise<User>;
  updateSessionUser: (nextUser: User, nextToken?: string) => void;
  loginDemoRole: (role: UserRole) => Promise<User>;
  switchRole: (role: UserRole) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('stackoverhub_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize: default to Public Visitor Mode (currentUser = null, role = 'VISITOR')
  // Restore authenticated session only if a valid token exists
  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('stackoverhub_token');
      if (savedToken) {
        try {
          const profile = await api.getMe();
          setUser(profile);
          setToken(savedToken);
        } catch (err) {
          console.warn('Session expired or invalid, reverting to Public Visitor Mode');
          localStorage.removeItem('stackoverhub_token');
          setToken(null);
          setUser(null);
        }
      } else {
        // Explicitly unauthenticated Public Visitor by default
        setUser(null);
        setToken(null);
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email: string, pass: string): Promise<User> => {
    setIsLoading(true);
    try {
      const data = await api.login(email, pass);
      localStorage.setItem('stackoverhub_token', data.token);
      setToken(data.token);
      setUser(data.user);
      return data.user;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: { email: string; username: string; fullName: string; password: string }): Promise<User> => {
    setIsLoading(true);
    try {
      const data = await api.register(payload);
      localStorage.setItem('stackoverhub_token', data.token);
      setToken(data.token);
      setUser(data.user);
      return data.user;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithOAuthToken = async (accessToken: string): Promise<User> => {
    setIsLoading(true);
    try {
      const data = await api.exchangeOAuthToken(accessToken);
      localStorage.setItem('stackoverhub_token', data.token);
      setToken(data.token);
      setUser(data.user);
      return data.user;
    } finally {
      setIsLoading(false);
    }
  };

  const loginDemoRole = async (targetRole: UserRole): Promise<User> => {
    setIsLoading(true);
    try {
      const data = await api.switchDemoRole(targetRole);
      localStorage.setItem('stackoverhub_token', data.token);
      setToken(data.token);
      setUser(data.user);
      return data.user;
    } catch (err) {
      console.error('Demo login fallback error:', err);
      // Fallback local demo profile
      const mockUsers: Record<UserRole, User> = {
        LEARNER: {
          id: 'user-learner',
          email: 'apprenant@stackoverhub.dev',
          username: 'david.learner',
          fullName: 'David Kalu',
          role: 'LEARNER',
          headline: 'Full-Stack Software Apprentice',
          reputation: 420,
        },
        INSTRUCTOR: {
          id: 'user-instructor',
          email: 'formateur@stackoverhub.dev',
          username: 'sarah.instructor',
          fullName: 'Sarah Lin, PhD',
          role: 'INSTRUCTOR',
          headline: 'Senior Distributed Systems Architect & Course Author',
          reputation: 1540,
        },
        MODERATOR: {
          id: 'user-moderator',
          email: 'moderateur@stackoverhub.dev',
          username: 'marcus.mod',
          fullName: 'Marcus Vance',
          role: 'MODERATOR',
          headline: 'Senior Community Lead & Code Quality Advocate',
          reputation: 740,
        },
        ADMIN: {
          id: 'user-admin',
          email: 'admin@stackoverhub.dev',
          username: 'alex.admin',
          fullName: 'Alexander Wright',
          role: 'ADMIN',
          headline: 'Platform Architect & Lead Administrator',
          reputation: 980,
        },
        VISITOR: {
          id: 'user-visitor',
          email: 'visitor@stackoverhub.io',
          username: 'guest.visitor',
          fullName: 'Guest Visitor',
          role: 'VISITOR',
          headline: 'Aspiring Technical Explorer',
          reputation: 0,
        },
      };

      const selected = mockUsers[targetRole];
      setUser(selected);
      return selected;
    } finally {
      setIsLoading(false);
    }
  };

  const switchRole = async (targetRole: UserRole) => {
    if (targetRole === 'VISITOR') {
      logout();
      return;
    }
    await loginDemoRole(targetRole);
  };

  const updateSessionUser = (nextUser: User, nextToken?: string) => {
    setUser(nextUser);
    if (nextToken) {
      localStorage.setItem('stackoverhub_token', nextToken);
      setToken(nextToken);
    }
  };

  const logout = () => {
    localStorage.removeItem('stackoverhub_token');
    setToken(null);
    setUser(null);
  };

  const currentRole: UserRole = user ? user.role : 'VISITOR';
  const isAuthenticated = Boolean(user && user.role !== 'VISITOR');

  return (
    <AuthContext.Provider
      value={{
        user,
        role: currentRole,
        token,
        isLoading,
        isAuthenticated,
        login,
        register,
        loginWithOAuthToken,
        updateSessionUser,
        loginDemoRole,
        switchRole,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
