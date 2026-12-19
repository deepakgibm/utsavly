'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  Bot,
  CalendarDays,
  CheckSquare,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plane,
  Search,
  Settings,
  ShieldAlert,
  Store,
  Tags,
  Target,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useAuth } from '@/lib/auth';
import { superAdminApi, SuperAdminSearchResult } from '@/lib/super-admin-api';

const NAV_ITEMS = [
  { href: '/super-admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/super-admin/users', label: 'User Management', icon: Users },
  { href: '/super-admin/events', label: 'Event Management', icon: CalendarDays },
  { href: '/super-admin/invitations', label: 'Invitation Management', icon: Mail },
  { href: '/super-admin/guests', label: 'Guest Management', icon: Users },
  { href: '/super-admin/rsvps', label: 'RSVP Management', icon: CheckSquare },
  { href: '/super-admin/leads', label: 'Lead Management', icon: Target },
  { href: '/super-admin/travel-hospitality', label: 'Travel & Hospitality', icon: Plane },
  { href: '/super-admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { href: '/super-admin/billing', label: 'Billing & Revenue', icon: CreditCard },
  { href: '/super-admin/marketplace', label: 'Marketplace KYC', icon: Store },
  { href: '/super-admin/rate-cards', label: 'Rate Cards CMS', icon: Tags },
  { href: '/super-admin/automation', label: 'Automation & AI Ops', icon: Bot },
  { href: '/super-admin/audit-logs', label: 'Activity & Audit Logs', icon: Activity },
  { href: '/super-admin/settings', label: 'Platform Settings', icon: Settings },
];

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function SuperAdminShell({
  title,
  subtitle,
  breadcrumbs,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SuperAdminSearchResult | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/super-admin/login');
    }
  }, [loading, user, router]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2 || user?.role !== 'SUPER_ADMIN') {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      superAdminApi
        .search(q)
        .then((res) => {
          setSearchResults(res);
          setSearchOpen(true);
        })
        .catch(() => setSearchResults(null));
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery, user?.role]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Verifying Super Admin session...
      </div>
    );
  }

  if (user.role !== 'SUPER_ADMIN') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
        <div className="max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-7 text-center text-slate-100 shadow-2xl">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-white">Super Admin Access Required</h1>
          <p className="mt-2 text-sm text-slate-400">
            Your account ({user.email}) is signed in with role <strong>{user.role}</strong> and is not authorised for platform administration.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              Go to Host Dashboard
            </Link>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push('/super-admin/login');
              }}
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
            >
              Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isActiveNav = (href: string) => {
    if (href === '/super-admin') return pathname === '/super-admin';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-slate-200 bg-slate-950 text-slate-200 transition-all duration-200 lg:flex ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
          {!collapsed ? (
            <Link href="/super-admin" className="flex items-center gap-2.5 overflow-hidden">
              <BrandLogo variant="compact" surface="dark" />
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                Super
              </span>
            </Link>
          ) : (
            <Link href="/super-admin" className="mx-auto">
              <BrandLogo variant="icon" surface="dark" />
            </Link>
          )}
          <button
            type="button"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((v) => !v)}
            className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:inline-flex"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Super Admin Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActiveNav(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3">
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push('/super-admin/login');
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-900 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-slate-950 text-slate-200 shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
              <BrandLogo variant="horizontal" surface="dark" />
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActiveNav(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-slate-800 p-3">
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push('/super-admin/login');
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-rose-300 hover:bg-slate-900"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs text-slate-500 sm:flex">
              <Link href="/super-admin" className="font-medium text-slate-700 hover:text-slate-900">
                Super Admin
              </Link>
              {(breadcrumbs && breadcrumbs.length > 0 ? breadcrumbs : [{ label: title }]).map(
                (crumb, idx) => (
                  <React.Fragment key={`${crumb.label}-${idx}`}>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                    {crumb.href ? (
                      <Link href={crumb.href} className="hover:text-slate-900">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="font-semibold text-slate-900">{crumb.label}</span>
                    )}
                  </React.Fragment>
                ),
              )}
            </nav>
          </div>

          {/* Global Search */}
          <div ref={searchBoxRef} className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => searchResults && setSearchOpen(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users, events, slugs, guests..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
            {searchOpen && searchResults && (
              <div className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                {searchResults.users.length === 0 &&
                searchResults.events.length === 0 &&
                searchResults.guests.length === 0 ? (
                  <p className="p-3 text-xs text-slate-500">No matching users, events, or guests.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {searchResults.users.length > 0 && (
                      <div>
                        <div className="px-2 py-1 font-semibold uppercase tracking-wide text-slate-400">
                          Users
                        </div>
                        {searchResults.users.map((u) => (
                          <Link
                            key={u.id}
                            href={`/super-admin/users/${u.id}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-slate-100"
                          >
                            <span className="font-medium text-slate-800">{u.fullName}</span>
                            <span className="text-slate-500">{u.email}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                    {searchResults.events.length > 0 && (
                      <div>
                        <div className="px-2 py-1 font-semibold uppercase tracking-wide text-slate-400">
                          Events
                        </div>
                        {searchResults.events.map((ev) => (
                          <Link
                            key={ev.id}
                            href={`/super-admin/events/${ev.id}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-slate-100"
                          >
                            <span className="font-medium text-slate-800">{ev.title}</span>
                            <span className="text-slate-500">/{ev.slug}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                    {searchResults.guests.length > 0 && (
                      <div>
                        <div className="px-2 py-1 font-semibold uppercase tracking-wide text-slate-400">
                          Guest Households
                        </div>
                        {searchResults.guests.map((g) => (
                          <Link
                            key={g.id}
                            href={`/super-admin/events/${g.eventId}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-slate-100"
                          >
                            <span className="font-medium text-slate-800">{g.householdName}</span>
                            <span className="text-slate-500">{g.event.title}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Admin Profile */}
          <div className="flex items-center gap-3">
            <div className="hidden text-right md:block">
              <div className="text-xs font-semibold text-slate-900">{user.fullName}</div>
              <div className="text-[11px] text-slate-500">{user.email}</div>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-amber-400">
              {user.fullName.slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Page Header + Body */}
        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-6">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
              {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
