"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';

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
  login: (email: string, password: string, name?: string) => Promise<boolean>;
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
        console.log('No auth data found during session check');
        setLoading(false);
        return;
      }

      const { session } = JSON.parse(authData);
      if (!session?.access_token) {
        console.log('No session token found during session check');
        setLoading(false);
        return;
      }

      console.log('Checking session with token:', session.access_token.substring(0, 20) + '...');
      const response = await fetch('/api/auth/session', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Session check successful:', data);
        setUser(data.user);
      } else {
        console.log('Session check failed:', response.status);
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
  const getAuthHeaders = () => {
    const authData = localStorage.getItem('auth');
    if (!authData) {
      console.log('🔍 getAuthHeaders - No auth data found in localStorage');
      return {};
    }
    
    try {
      const data = JSON.parse(authData);
      console.log('🔍 getAuthHeaders - Auth data from localStorage:', {
        hasSession: !!data.session,
        hasAccessToken: !!data.session?.access_token,
        hasUser: !!data.user,
        userTenantId: data.user?.tenantId
      });
      
      // Check if we have a session with access_token
      if (data.session?.access_token) {
        console.log('✅ getAuthHeaders - Found valid session token');
        return {
          'Authorization': `Bearer ${data.session.access_token}`,
        };
      }
      // If no session, we might be in a test mode - return empty headers
      console.log('❌ getAuthHeaders - No valid session found in auth data:', data);
    } catch (error) {
      console.error('❌ getAuthHeaders - Error parsing auth data:', error);
    }
    
    return {};
  };

  const login = async (email: string, password: string, name?: string): Promise<boolean> => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name }),
      });

      const data = await response.json();

      if (response.ok) {
        console.log('Login successful, storing auth data:', data);
        localStorage.setItem('auth', JSON.stringify(data));
        setUser(data.user);
        return true;
      } else {
        throw new Error(data.error || 'Login failed');
      }
    } catch (error) {
      console.error('Login failed:', error);
      return false;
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
