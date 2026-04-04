'use client';

import type { User, UserRole, CustomerTier } from '@/types';
import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  loginAsRole: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const STORAGE_KEY = 'biosafe_mvp_user';

  const refreshSession = async () => {
    console.log('[AUTH] refreshing session...');

    // 1. Check LocalStorage first for instant MVP bypass
    if (typeof window !== 'undefined') {
      const savedUser = localStorage.getItem(STORAGE_KEY);
      if (savedUser) {
        try {
          const parsedUser = JSON.parse(savedUser);
          console.log('[AUTH] found saved session in localStorage:', parsedUser.email);
          setUser(parsedUser);
          setIsLoading(false);
          // Silently refresh from API in background, but don't block
          fetch('/api/auth/me', { cache: 'no-store' })
            .then(res => res.json())
            .then(data => {
              if (data.user) {
                setUser(data.user);
                localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
              }
            }).catch(() => { });
          return;
        } catch (e) {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
    }

    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const data = await res.json();
      console.log('[AUTH] session response from API:', data);
      if (data.user) {
        setUser(data.user);
        if (typeof window !== 'undefined') {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
        }
      } else {
        console.log('[AUTH] no active session found');
        setUser(null);
      }
    } catch (error) {
      console.error('[AUTH] Failed to fetch session:', error);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshSession();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      setUser(data.user);
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
      }
      router.push('/dashboard');
    } catch (error) {
      console.error('[AUTH] Login failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const loginAsRole = async (role: UserRole) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Fallback: Even if API fails, set a mock user locally for MVP
        console.warn('[AUTH] API bypass failed, using pure frontend fallback');
        const mockUser: User = {
          id: `mvp-${role}`,
          email: `${role}@demo.com`,
          name: `Demo ${role}`,
          role: role as any
        };
        setUser(mockUser);
        if (typeof window !== 'undefined') {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(mockUser));
        }
        router.push('/dashboard');
        return;
      }

      setUser(data.user);
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
      }
      router.push('/dashboard');
    } catch (error) {
      console.error('[AUTH] Bypass login failed:', error);
      // Pure frontend fallback for absolute guarantee
      const mockUser: User = {
        id: `mvp-${role}`,
        email: `${role}@demo.com`,
        name: `Demo ${role}`,
        role: role as any
      };
      setUser(mockUser);
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(mockUser));
      }
      router.push('/dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      router.push('/login');
    } catch (error) {
      console.error('[AUTH] Logout failed:', error);
      setUser(null);
      router.push('/login');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, loginAsRole, logout, isLoading, refreshSession }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
