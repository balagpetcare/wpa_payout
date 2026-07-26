'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import axios from 'axios';
import { apiClient } from '@/utils/apiClient';

export interface AdminUserSession {
  userId: string;
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
  countryScopes: string[];
  sourceAppScopes: string[];
}

interface AuthContextType {
  user: AdminUserSession | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signIn: async () => {},
  signOut: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const fetchSession = async () => {
    try {
      const res = await apiClient.get('/auth/me');
      setUser(res.data);
    } catch {
      setUser(null);
      if (pathname && !pathname.startsWith('/auth/sign-in')) {
        router.push('/auth/sign-in');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [pathname]);

  const signIn = async (email: string, password: string) => {
    const res = await axios.post('/api/auth/sign-in', { email, password });
    setUser(res.data.user);
    router.push('/dashboard');
  };

  const signOut = async () => {
    await axios.post('/api/auth/sign-out');
    setUser(null);
    router.push('/auth/sign-in');
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AuthContext);
}
