'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { Button, Input, ModalDialog } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const { user, loading: authLoading, login, loginWithGoogle, completeGoogleRedirect } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);

  const [resetToken, setResetToken] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const tok = new URLSearchParams(window.location.search).get('resetToken');
    if (tok) {
      setResetToken(tok);
      setResetOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(user.role === 'ADMIN' ? '/admin' : '/dashboard');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    let active = true;
    completeGoogleRedirect()
      .then((signedInUser) => {
        if (active && signedInUser) {
          router.replace(signedInUser.role === 'ADMIN' ? '/admin' : '/dashboard');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to complete Google sign-in');
        }
      });
    return () => {
      active = false;
    };
  }, [completeGoogleRedirect, router]);

  const handleGoogleLogin = async () => {
    if (submitting || googleSubmitting) return;
    setError(null);
    setGoogleSubmitting(true);
    try {
      const signedInUser = await loginWithGoogle();
      if (signedInUser) {
        router.push(signedInUser.role === 'ADMIN' ? '/admin' : '/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google');
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || googleSubmitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const signedInUser = await login(email, password);
      router.push(signedInUser.role === 'ADMIN' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotMsg(null);
    try {
      const res = await apiFetch<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email: forgotEmail }),
      });
      setForgotMsg(res.message);
    } catch (err) {
      setForgotMsg(err instanceof Error ? err.message : 'Could not process request');
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetMsg(null);
    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ token: resetToken, newPassword }),
      });
      setResetMsg('Password updated! You may now sign in with your new password.');
      setResetOpen(false);
    } catch (err) {
      setResetMsg(err instanceof Error ? err.message : 'Invalid or expired reset token');
    }
  };

  return (
    <div className="hu-platform flex min-h-screen flex-col bg-canvas-100 text-charcoal-900">
      <SiteHeader />
      <main id="main-content" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded-2xl border border-canvas-300 bg-white p-6 shadow-soft sm:p-8">
          <h1 className="font-serif text-3xl font-semibold text-plum-950">Welcome back</h1>
          <p className="mt-1 text-sm text-charcoal-700">
            Sign in to manage your invitations, guests, and celebrations.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}
          {resetMsg && !resetOpen && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            >
              {resetMsg}
            </div>
          )}

          <div className="mt-6">
            <GoogleSignInButton
              onClick={handleGoogleLogin}
              loading={googleSubmitting}
              disabled={submitting}
            />
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-ivory-300" />
            <span className="text-xs font-medium uppercase tracking-wider text-ink-500">or sign in with email</span>
            <div className="h-px flex-1 bg-ivory-300" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-password" className="text-sm font-medium text-charcoal-900">
                Password <span className="text-plum-800" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-canvas-300 bg-white px-3.5 py-2.5 pr-12 text-charcoal-900 focus:border-plum-800"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-charcoal-500 hover:bg-mauve-100"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-xs font-medium text-plum-800 hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting || googleSubmitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-charcoal-700">
            New to Hamara Utsav?{' '}
            <Link href="/register" className="font-semibold text-plum-800 hover:underline">
              Create your free account
            </Link>
          </p>
        </div>
      </main>

      <ModalDialog open={forgotOpen} onClose={() => setForgotOpen(false)} title="Reset Password">
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <p className="text-sm text-ink-700">
            Enter your account email address to receive password reset instructions.
          </p>
          <Input
            label="Account email"
            type="email"
            required
            value={forgotEmail}
            onChange={(e) => setForgotEmail(e.target.value)}
          />
          {forgotMsg && (
            <div role="status" className="rounded-xl bg-ivory-100 px-3.5 py-2.5 text-sm text-ink-800">
              {forgotMsg}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setForgotOpen(false)}>Close</Button>
            <Button type="submit">Send Reset Link</Button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog open={resetOpen} onClose={() => setResetOpen(false)} title="Set New Password">
        <form onSubmit={handleResetSubmit} className="space-y-4">
          <Input
            label="New password (min 8 characters)"
            type="password"
            minLength={8}
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          {resetMsg && (
            <div role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {resetMsg}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button type="submit">Update Password</Button>
          </div>
        </form>
      </ModalDialog>

      <SiteFooter />
    </div>
  );
}
