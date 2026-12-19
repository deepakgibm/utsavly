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

const PRIMARY_NAV_LINKS = [
  { href: '/features', label: 'Features' },
  { href: '/event-types', label: 'Event Types' },
  { href: '/templates', label: 'Templates' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/pricing', label: 'Pricing' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { user } = useAuth();
  const v2Flags = useV2FeatureFlags();
  const { canInstall, promptInstall } = usePwaInstall();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleLinks = [
    ...PRIMARY_NAV_LINKS.slice(0, 4),
    ...(v2Flags['v2.budgetCalculator']
      ? [{ href: '/budget-calculator', label: 'Budget Calculator' }]
      : []),
    ...(v2Flags['v2.marketplace'] ? [{ href: '/marketplace', label: 'Vendors' }] : []),
    ...PRIMARY_NAV_LINKS.slice(4),
  ];

  const drawerLinks = [
    ...visibleLinks,
    { href: '/about', label: 'About' },
    { href: '/contact', label: 'Contact' },
  ];

  return (
    <header className="hu-platform sticky top-0 z-40 border-b border-canvas-300/90 bg-canvas-100/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center text-plum-900">
          <BrandLogo variant="horizontal" surface="light" showTagline />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-0.5 xl:flex">
          {visibleLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-plum-100 text-plum-900'
                    : 'text-charcoal-700 hover:bg-mauve-200/70 hover:text-plum-900'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 xl:flex">
          {canInstall && (
            <Button variant="outline" size="sm" onClick={promptInstall} className="whitespace-nowrap">
              <Download className="h-4 w-4" /> Install App
            </Button>
          )}
          {user ? (
            <Link
              href={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl bg-plum-800 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-plum-900"
            >
              <Sparkles className="h-4 w-4" />
              {user.role === 'ADMIN' ? 'Admin Console' : 'Host Dashboard'}
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-[42px] items-center whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium text-plum-900 transition-colors hover:bg-mauve-200/70"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-[42px] items-center whitespace-nowrap rounded-xl bg-plum-800 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-plum-900"
              >
                Start Planning
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-canvas-300 bg-white text-plum-900 xl:hidden"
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
          className="border-t border-canvas-300 bg-canvas-100 px-4 pb-5 pt-3 xl:hidden"
        >
          <ul className="space-y-1">
            {drawerLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`block rounded-xl px-3.5 py-3 text-base font-medium transition-colors ${
                      active
                        ? 'bg-plum-100 text-plum-900'
                        : 'text-charcoal-900 hover:bg-mauve-200/70'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-canvas-300 pt-4">
            {canInstall && (
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  setMobileOpen(false);
                  promptInstall();
                }}
              >
                <Download className="h-4 w-4" /> Install App
              </Button>
            )}
            {user ? (
              <Link
                href={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-plum-800 px-4 py-2.5 text-sm font-medium text-white"
              >
                {user.role === 'ADMIN' ? 'Admin Console' : 'Open Dashboard'}
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-canvas-300 bg-white px-4 py-2.5 text-sm font-medium text-plum-900"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-plum-800 px-4 py-2.5 text-sm font-medium text-white"
                >
                  Start Planning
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
  const v2Flags = useV2FeatureFlags();

  return (
    <footer className="hu-platform border-t border-plum-800 bg-plum-950 text-canvas-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <BrandLogo variant="compact" surface="dark" />
          <p className="mt-3 text-sm leading-relaxed text-mauve-200/90">
            Every celebration, perfectly planned. Inclusive digital invitations, household RSVPs,
            schedules, and collaborative event planning in one calm workspace.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-lg font-semibold text-champagne-300">Platform</h2>
          <ul className="mt-3 space-y-2 text-sm text-mauve-200/90">
            <li><Link href="/features" className="hover:text-white">Features</Link></li>
            <li><Link href="/event-types" className="hover:text-white">Event Types</Link></li>
            <li><Link href="/templates" className="hover:text-white">Invitation Templates</Link></li>
            <li><Link href="/preview" className="hover:text-white">Personalized Preview</Link></li>
            <li><Link href="/demo" className="hover:text-white">Interactive Demo</Link></li>
            <li><Link href="/pricing" className="hover:text-white">Plans &amp; Pricing</Link></li>
            {v2Flags['v2.budgetCalculator'] && (
              <li><Link href="/budget-calculator" className="hover:text-white">Budget Calculator</Link></li>
            )}
            {v2Flags['v2.marketplace'] && (
              <li><Link href="/marketplace" className="hover:text-white">Service Providers</Link></li>
            )}
          </ul>
        </div>

        <div>
          <h2 className="font-serif text-lg font-semibold text-champagne-300">Celebrations &amp; Solutions</h2>
          <ul className="mt-3 space-y-2 text-sm text-mauve-200/90">
            <li><Link href="/solutions/digital-wedding-invitations" className="hover:text-white">Digital Wedding Invitations</Link></li>
            <li><Link href="/solutions/wedding-rsvp-management" className="hover:text-white">Wedding RSVP Management</Link></li>
            <li><Link href="/solutions/wedding-guest-management" className="hover:text-white">Guest List Management</Link></li>
            <li><Link href="/event-types#milestones" className="hover:text-white">Birthdays &amp; Anniversaries</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-serif text-lg font-semibold text-champagne-300">Company &amp; Legal</h2>
          <ul className="mt-3 space-y-2 text-sm text-mauve-200/90">
            <li><Link href="/about" className="hover:text-white">About {APP_BRAND.name}</Link></li>
            <li><Link href="/partners" className="hover:text-white">Become a Partner</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact &amp; Support</Link></li>
            <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-plum-900 px-4 py-5 text-center text-xs text-mauve-200/80">
        © {new Date().getFullYear()} {APP_BRAND.name}. Every celebration, perfectly planned.
      </div>
    </footer>
  );
}
