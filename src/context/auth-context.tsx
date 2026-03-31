'use client';

import type { User, UserRole, CustomerTier } from '@/types';
import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useSession, signOut, signIn } from '@/lib/auth-client';
import { useRouter } from 'next/navigation';
import { useLanguage } from './language-context';

interface AuthContextType {
  user: User | null;
  session: any | null;
  loginWithNeon: (email: string, password: string, role: UserRole, tier?: CustomerTier, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { data: session, isPending: sessionLoading } = useSession();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { t } = useLanguage();

  const syncProfile = async (sessionUser: any, role?: UserRole, tier?: CustomerTier, name?: string) => {
    try {
      const response = await fetch('/api/auth/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: sessionUser.id,
          email: sessionUser.email,
          name: name || sessionUser.name,
          role: role,
          tier: tier,
        }),
      });

      if (response.ok) {
        const profile = await response.json();
        setUser(profile);
      }
    } catch (error) {
      console.error('Failed to sync profile:', error);
    }
  };

  useEffect(() => {
    if (!sessionLoading) {
      if (session?.user) {
        syncProfile(session.user);
      } else {
        setUser(null);
      }
      setIsLoading(false);
    }
  }, [session, sessionLoading]);

  const loginWithNeon = async (email: string, password: string, role: UserRole, tier?: CustomerTier, name?: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await signIn.email({
        email,
        password,
      });

      if (error) {
        throw error;
      }

      if (data?.user) {
        await syncProfile(data.user, role, tier, name);
        router.push('/dashboard');
      }
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await signOut();
      setUser(null);
      router.push('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, loginWithNeon, logout, isLoading }}>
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
