'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { genticAuthFormCopy } from '@/cms/gentic-dashboard';

interface User {
  id: string;
  email: string;
  name: string;
  tenantId: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (
    email: string,
    password: string,
    name?: string,
  ) => Promise<{ success: true } | { success: false; error: string }>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
  getAuthHeaders: () => Record<string, string>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const checkSession = async () => {
    try {
      const authData = localStorage.getItem('auth');
      if (!authData) {
        setLoading(false);
        return;
      }

      const { session } = JSON.parse(authData);
      if (!session?.access_token) {
        setLoading(false);
        return;
      }

      const response = await fetch('/api/auth/session', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else {
        localStorage.removeItem('auth');
        setUser(null);
      }
    } catch (error) {
      console.error('Session check failed:', error);
      localStorage.removeItem('auth');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // Helper function to get auth headers for API calls
  const getAuthHeaders = (): Record<string, string> => {
    const authData = localStorage.getItem('auth');
    if (!authData) return {};
    
    try {
      const data = JSON.parse(authData);
      // Check if we have a session with access_token
      if (data.session?.access_token) {
        return {
          'Authorization': `Bearer ${data.session.access_token}`,
        };
      }
      // If no session, we might be in a test mode - return empty headers
      console.log('No valid session found in auth data:', data);
    } catch (error) {
      console.error('Error parsing auth data:', error);
    }
    
    return {};
  };

  const login = async (
    email: string,
    password: string,
    name?: string,
  ): Promise<{ success: true } | { success: false; error: string }> => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        user?: User;
        session?: { access_token?: string };
      };

      if (response.ok && data.user && data.session?.access_token) {
        localStorage.setItem('auth', JSON.stringify(data));
        setUser(data.user);
        return { success: true };
      }

      if (response.ok && data.user && !data.session?.access_token) {
        return {
          success: false,
          error: genticAuthFormCopy.emailNotConfirmed,
        };
      }

      return {
        success: false,
        error: data.error || genticAuthFormCopy.authFailedMessage,
      };
    } catch (error) {
      console.error('Login request failed:', error);
      return { success: false, error: genticAuthFormCopy.networkErrorMessage };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      localStorage.removeItem('auth');
      setUser(null);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkSession, getAuthHeaders }}>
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
