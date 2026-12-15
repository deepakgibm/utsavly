'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { apiFetch, setStoredTokens } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { signInWithGoogleFirebase } from '@/lib/firebase';

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const { user, loading, refreshUser, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user?.role === 'SUPER_ADMIN') {
      router.replace('/super-admin');
    }
  }, [loading, user, router]);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || googleSubmitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ accessToken: string; refreshToken: string }>(
        '/auth/super-admin/login',
        {
          method: 'POST',
          skipAuth: true,
          body: JSON.stringify({ email, password }),
        },
      );
      setStoredTokens(res.accessToken, res.refreshToken);
      await refreshUser();
      router.replace('/super-admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate Super Admin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (submitting || googleSubmitting) return;
    setError(null);
    setGoogleSubmitting(true);
    try {
      const fb = await signInWithGoogleFirebase();
      if (fb.redirected) return;
      const res = await apiFetch<{ accessToken: string; refreshToken: string }>(
        '/auth/super-admin/firebase',
        {
          method: 'POST',
          skipAuth: true,
          body: JSON.stringify({ idToken: fb.idToken }),
        },
      );
      setStoredTokens(res.accessToken, res.refreshToken);
      await refreshUser();
      router.replace('/super-admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Super Admin sign-in failed.');
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-950 px-4 py-10">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-7 text-slate-100 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <BrandLogo variant="horizontal" surface="dark" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Super Admin
          </span>
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-white">
          Platform Administration Sign In
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Restricted to authorised Hamara Utsav platform administrators.
        </p>

        {user && user.role !== 'SUPER_ADMIN' && (
          <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
            Signed in currently as <strong>{user.email}</strong> ({user.role}), which does not have Super Admin access.{' '}
            <button
              type="button"
              onClick={() => void logout()}
              className="underline hover:text-white"
            >
              Sign out to switch account
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handlePasswordLogin} className="mt-5 space-y-4">
          <div>
            <label htmlFor="sa-email" className="block text-xs font-medium text-slate-300">
              Administrator Email
            </label>
            <input
              id="sa-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@hamarautsav.com"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
            />
          </div>

          <div>
            <label htmlFor="sa-password" className="block text-xs font-medium text-slate-300">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="sa-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 pr-10 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || googleSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting ? 'Verifying...' : 'Sign In to Super Admin'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
          <span className="h-px flex-1 bg-slate-800" />
          <span>OR</span>
          <span className="h-px flex-1 bg-slate-800" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={submitting || googleSubmitting}
          className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-100 transition hover:bg-slate-800 disabled:opacity-60"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c6.9 0 9.1-4.8 9.1-7.3 0-.5 0-.9-.1-1.3H12z"
            />
          </svg>
          {googleSubmitting ? 'Checking Google identity...' : 'Continue with Authorised Google Account'}
        </button>

        <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
          <Link href="/" className="hover:text-slate-200">
            Back to Hamara Utsav
          </Link>
          <Link href="/login" className="hover:text-slate-200">
            Host Login
          </Link>
        </div>
      </div>
    </div>
  );
}
