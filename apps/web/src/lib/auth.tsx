'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ApiError, apiFetch, clearStoredTokens, getStoredTokens, setStoredTokens } from './api';
import {
  consumeGoogleRedirectIdToken,
  signInWithGoogleFirebase,
  signOutFirebase,
} from './firebase';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  city?: string | null;
  profileImage?: string | null;
  authProvider?: string;
  accountStatus?: string;
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  planTier: 'FREE' | 'PREMIUM' | 'PROFESSIONAL';
  subscriptionPlanCode?: 'FREE' | 'PREMIUM_ANNUAL' | 'PROFESSIONAL_ANNUAL' | 'SINGLE_EVENT_PASS';
  subscriptionStatus?: 'ACTIVE' | 'EXPIRED';
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  loginWithGoogle: () => Promise<UserProfile | null>;
  completeGoogleRedirect: () => Promise<UserProfile | null>;
  register: (payload: {
    email: string;
    fullName: string;
    phone?: string;
    password: string;
  }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const googleInFlightRef = useRef<Promise<UserProfile | null> | null>(null);

  const exchangeFirebaseIdToken = useCallback(async (idToken: string): Promise<UserProfile> => {
    const res = await apiFetch<{
      user: UserProfile;
      accessToken: string;
      refreshToken: string;
    }>('/auth/firebase/google', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ idToken }),
    });
    setStoredTokens(res.accessToken, res.refreshToken);
    setUser(res.user);
    return res.user;
  }, []);

  const refreshUser = useCallback(async () => {
    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch<{ user: UserProfile }>('/auth/me');
      setUser(res.user);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        clearStoredTokens();
        await signOutFirebase();
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    const onExpired = () => {
      void signOutFirebase();
      setUser(null);
      setLoading(false);
    };
    window.addEventListener('utsavly:auth-expired', onExpired);
    return () => window.removeEventListener('utsavly:auth-expired', onExpired);
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{
      user: UserProfile;
      accessToken: string;
      refreshToken: string;
    }>('/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    });
    setStoredTokens(res.accessToken, res.refreshToken);
    setUser(res.user);
    return res.user;
  };

  const loginWithGoogle = useCallback(async (): Promise<UserProfile | null> => {
    if (googleInFlightRef.current) {
      return googleInFlightRef.current;
    }
    const run = (async () => {
      const result = await signInWithGoogleFirebase();
      if (result.redirected) {
        return null;
      }
      return exchangeFirebaseIdToken(result.idToken);
    })();

    googleInFlightRef.current = run;
    try {
      return await run;
    } finally {
      googleInFlightRef.current = null;
    }
  }, [exchangeFirebaseIdToken]);

  const completeGoogleRedirect = useCallback(async (): Promise<UserProfile | null> => {
    const idToken = await consumeGoogleRedirectIdToken();
    if (!idToken) return null;
    return exchangeFirebaseIdToken(idToken);
  }, [exchangeFirebaseIdToken]);

  const register = async (payload: {
    email: string;
    fullName: string;
    phone?: string;
    password: string;
  }) => {
    const res = await apiFetch<{
      user: UserProfile;
      accessToken: string;
      refreshToken: string;
    }>('/auth/register', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(payload),
    });
    setStoredTokens(res.accessToken, res.refreshToken);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    const { refreshToken } = getStoredTokens();
    try {
      await apiFetch('/auth/logout', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // ignore
    }
    clearStoredTokens();
    await signOutFirebase();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        loginWithGoogle,
        completeGoogleRedirect,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
