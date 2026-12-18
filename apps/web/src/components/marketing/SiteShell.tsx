'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Download, Menu, Sparkles, X } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useV2FeatureFlags } from '@/lib/v2-flags';
import { APP_BRAND } from '@utsavly/shared';
import { BrandLogo } from '@/components/BrandLogo';
import { usePwaInstall } from '@/components/providers';
import { Button } from '@/components/ui';

const NAV_LINKS = [
  { href: '/features', label: 'Features' },
  { href: '/templates', label: 'Templates' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { user } = useAuth();
  const v2Flags = useV2FeatureFlags();
  const { canInstall, promptInstall } = usePwaInstall();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleLinks = [
    ...NAV_LINKS.slice(0, 3),
    ...(v2Flags['v2.budgetCalculator']
      ? [{ href: '/budget-calculator', label: 'Budget Calculator' }]
      : []),
    ...(v2Flags['v2.marketplace'] ? [{ href: '/marketplace', label: 'Marketplace' }] : []),
    ...NAV_LINKS.slice(3),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-ivory-300/80 bg-ivory-50/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center text-maroon-900">
          <BrandLogo variant="horizontal" surface="light" showTagline />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {visibleLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-maroon-50 text-maroon-800'
                    : 'text-ink-700 hover:bg-ivory-200/70 hover:text-maroon-900'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          {canInstall && (
            <Button variant="outline" size="sm" onClick={promptInstall}>
              <Download className="h-4 w-4" /> Install App
            </Button>
          )}
          {user ? (
            <Link
              href={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-maroon-800 px-5 py-2 text-sm font-medium text-ivory-50 hover:bg-maroon-700"
            >
              <Sparkles className="h-4 w-4" />
              {user.role === 'ADMIN' ? 'Admin Console' : 'Host Dashboard'}
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-[42px] items-center rounded-xl px-4 py-2 text-sm font-medium text-maroon-800 hover:bg-ivory-200"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-[42px] items-center rounded-xl bg-maroon-800 px-5 py-2 text-sm font-medium text-ivory-50 shadow-sm hover:bg-maroon-700"
              >
                Create Invitation
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-ivory-300 text-maroon-900 lg:hidden"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="border-t border-ivory-200 bg-ivory-50 px-4 pb-5 pt-3 lg:hidden"
        >
          <ul className="space-y-1">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3.5 py-3 text-base font-medium text-ink-900 hover:bg-ivory-200"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-ivory-200 pt-4">
            {user ? (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-maroon-800 px-4 py-2.5 text-sm font-medium text-white"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-ivory-300 bg-white px-4 py-2.5 text-sm font-medium text-maroon-900"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-maroon-800 px-4 py-2.5 text-sm font-medium text-white"
                >
                  Create Your Invitation
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-ivory-300 bg-maroon-900 text-ivory-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <BrandLogo variant="compact" surface="dark" />
          <p className="mt-3 text-sm leading-relaxed text-ivory-200/80">
            Every celebration, beautifully connected. Modern Indian digital invitations, household RSVPs, and collaborative planning.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-lg font-semibold text-gold-300">Platform</h2>
          <ul className="mt-3 space-y-2 text-sm text-ivory-200/85">
            <li><Link href="/features" className="hover:text-white">Features</Link></li>
            <li><Link href="/templates" className="hover:text-white">Invitation Templates</Link></li>
            <li><Link href="/how-it-works" className="hover:text-white">How It Works</Link></li>
            <li><Link href="/pricing" className="hover:text-white">Plans &amp; Limits</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-serif text-lg font-semibold text-gold-300">Celebrations</h2>
          <ul className="mt-3 space-y-2 text-sm text-ivory-200/85">
            <li>Indian Weddings &amp; Multi-Function</li>
            <li>Birthdays &amp; Milestone Anniversaries</li>
            <li>Engagements &amp; Godh Bharai</li>
            <li>Griha Pravesh &amp; Corporate Galas</li>
          </ul>
        </div>

        <div>
          <h2 className="font-serif text-lg font-semibold text-gold-300">Company</h2>
          <ul className="mt-3 space-y-2 text-sm text-ivory-200/85">
            <li><Link href="/about" className="hover:text-white">About {APP_BRAND.name}</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact Support</Link></li>
            <li><Link href="/login" className="hover:text-white">Host Sign In</Link></li>
            <li><Link href="/register" className="hover:text-white">Start Free</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-maroon-800 px-4 py-5 text-center text-xs text-ivory-200/70">
        © {new Date().getFullYear()} {APP_BRAND.name}. {APP_BRAND.tagline}.
      </div>
    </footer>
  );
}
