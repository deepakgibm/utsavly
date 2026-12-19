'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { Button, Input } from '@/components/ui';
import { trackConversionEvent } from '@/lib/analytics';
import { useAuth } from '@/lib/auth';

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading: authLoading, register, loginWithGoogle, completeGoogleRedirect } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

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
          setError(err instanceof Error ? err.message : 'Unable to complete Google sign-up');
        }
      });
    return () => {
      active = false;
    };
  }, [completeGoogleRedirect, router]);

  const handleGoogleSignUp = async () => {
    if (submitting || googleSubmitting) return;
    setError(null);
    setGoogleSubmitting(true);
    try {
      const signedInUser = await loginWithGoogle();
      if (signedInUser) {
        trackConversionEvent('registration_completed', { auth_method: 'google' });
        trackConversionEvent('customer_conversion', { stage: 'registered' });
        router.push(signedInUser.role === 'ADMIN' ? '/admin' : '/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to continue with Google');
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
      await register({
        fullName,
        email,
        phone: phone || undefined,
        password,
      });
      trackConversionEvent('registration_completed', { auth_method: 'email' });
      trackConversionEvent('customer_conversion', { stage: 'registered' });
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="hu-platform flex min-h-screen flex-col bg-canvas-100 text-charcoal-900">
      <SiteHeader />
      <main id="main-content" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded-2xl border border-canvas-300 bg-white p-6 shadow-soft sm:p-8">
          <h1 className="font-serif text-3xl font-semibold text-plum-950">
            Create your Hamara Utsav account
          </h1>
          <p className="mt-1 text-sm text-charcoal-700">
            Start crafting your digital invitation and guest list in minutes.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <div className="mt-6">
            <GoogleSignInButton
              onClick={handleGoogleSignUp}
              loading={googleSubmitting}
              disabled={submitting}
            />
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-ivory-300" />
            <span className="text-xs font-medium uppercase tracking-wider text-ink-500">or register with email</span>
            <div className="h-px flex-1 bg-ivory-300" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full name"
              name="fullName"
              autoComplete="name"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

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

            <Input
              label="Phone number (optional)"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-password" className="text-sm font-medium text-charcoal-900">
                Password <span className="text-plum-800" aria-hidden="true">*</span>
              </label>
              <span id="reg-pwd-hint" className="text-xs text-charcoal-500">
                Minimum 8 characters.
              </span>
              <div className="relative">
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  aria-describedby="reg-pwd-hint"
                  minLength={8}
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

            <Button type="submit" size="lg" className="w-full" disabled={submitting || googleSubmitting}>
              {submitting ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-charcoal-700">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-plum-800 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
