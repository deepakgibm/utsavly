'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { APP_BRAND } from '@utsavly/shared';
import { BrandLogo } from '@/components/BrandLogo';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarDays,
  CheckSquare,
  ChevronDown,
  FileSpreadsheet,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  Plus,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  Store,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useV2FeatureFlags } from '@/lib/v2-flags';
import { Button } from '@/components/ui';

export interface HostEventSummary {
  id: string;
  slug?: string;
  title: string;
  eventType: string;
  traditionCode?: string | null;
  status: string;
  operationalStatus?: string | null;
  startDate: string;
  mainEventDate?: string | null;
  endDate: string;
  city?: string | null;
  timezone: string;
  invitationDesign?: {
    id: string;
    isPublished: boolean;
    themeId: string;
    theme?: { name: string; slug: string };
  } | null;
  _count?: { households: number; functions: number };
}

interface DashboardEventContextValue {
  events: HostEventSummary[];
  activeEvent: HostEventSummary | null;
  activeEventId: string | null;
  setActiveEventId: (id: string) => void;
  refetchEvents: () => void;
  loadingEvents: boolean;
}

const DashboardEventContext = createContext<DashboardEventContextValue>({
  events: [],
  activeEvent: null,
  activeEventId: null,
  setActiveEventId: () => {},
  refetchEvents: () => {},
  loadingEvents: true,
});

export function useDashboardEvent() {
  return useContext(DashboardEventContext);
}

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/events', label: 'My Events', icon: Sparkles },
  { href: '/dashboard/designer', label: 'Invitation Designer', icon: Palette },
  { href: '/dashboard/functions', label: 'Functions & Schedule', icon: CalendarDays },
  { href: '/dashboard/guests', label: 'Guests', icon: Users },
  { href: '/dashboard/sharing', label: 'Invitations & Sharing', icon: Send },
  { href: '/dashboard/rsvp', label: 'RSVP Management', icon: CheckSquare },
  { href: '/dashboard/reports', label: 'Reports & Downloads', icon: FileSpreadsheet },
  { href: '/dashboard/planning', label: 'Planning Checklist', icon: CheckSquare },
  { href: '/dashboard/wishlist', label: 'Gift Wishlist', icon: Gift },
  { href: '/dashboard/collaborators', label: 'Collaborators', icon: UserPlus },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const v2Flags = useV2FeatureFlags();
  const [activeEventId, setActiveEventIdState] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { data: events = [], isLoading: loadingEvents, refetch } = useQuery({
    queryKey: ['host-events', user?.id],
    queryFn: () => apiFetch<HostEventSummary[]>('/events'),
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (events.length === 0) return;
    const saved =
      typeof window !== 'undefined'
        ? window.localStorage.getItem('utsavly_active_event_id')
        : null;
    if (saved && events.some((e) => e.id === saved)) {
      setActiveEventIdState(saved);
    } else if (!activeEventId || !events.some((e) => e.id === activeEventId)) {
      setActiveEventIdState(events[0].id);
    }
  }, [events, activeEventId]);

  const setActiveEventId = (id: string) => {
    setActiveEventIdState(id);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('utsavly_active_event_id', id);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-ivory-100 px-4 text-center">
        <BrandLogo variant="icon" surface="light" />
        <p className="font-serif text-xl text-maroon-800">Loading your {APP_BRAND.name} workspace...</p>
      </div>
    );
  }

  const activeEvent = events.find((e) => e.id === activeEventId) || events[0] || null;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link href="/" className="flex items-center px-2 py-1.5">
          <BrandLogo variant="compact" surface="light" />
        </Link>

        {/* Event Switcher */}
        <div className="mt-5 rounded-2xl border border-ivory-300 bg-white p-3 shadow-sm">
          <label htmlFor="event-switcher" className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
            Active Celebration
          </label>
          {events.length > 0 ? (
            <div className="relative mt-1.5">
              <select
                id="event-switcher"
                value={activeEvent?.id || ''}
                onChange={(e) => setActiveEventId(e.target.value)}
                className="min-h-[40px] w-full appearance-none rounded-xl border border-ivory-200 bg-ivory-50 py-1.5 pl-3 pr-8 text-sm font-semibold text-maroon-900"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({ev.status})
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
            </div>
          ) : (
            <p className="mt-1 text-xs text-ink-500">No events yet</p>
          )}
          <Link
            href="/dashboard/events/new"
            onClick={() => setDrawerOpen(false)}
            className="mt-2.5 inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-xl bg-maroon-800 px-3 text-xs font-semibold text-white hover:bg-maroon-700"
          >
            <Plus className="h-3.5 w-3.5" /> New Event Wizard
          </Link>
        </div>

        <nav aria-label="Dashboard Navigation" className="mt-5 space-y-1">
          {NAV_ITEMS.flatMap((item) => {
            const list = [item];
            if (item.href === '/dashboard/planning' && v2Flags['v2.manualVendors']) {
              list.push({
                href: '/dashboard/vendors',
                label: 'Event Vendors',
                icon: Store,
              });
            }
            if (
              item.href === '/dashboard/planning' &&
              (v2Flags['v2.budgetCalculator'] || v2Flags['v2.expenseLedger'])
            ) {
              list.push({
                href: '/dashboard/budget',
                label: 'Budget & Expenses',
                icon: Wallet,
              });
            }
            return list;
          }).map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-maroon-800 text-white shadow-sm'
                    : 'text-ink-700 hover:bg-ivory-200/80 hover:text-maroon-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {user.role === 'ADMIN' && (
            <Link
              href="/admin"
              onClick={() => setDrawerOpen(false)}
              className="mt-3 flex min-h-[42px] items-center gap-3 rounded-xl border border-gold-300 bg-gold-100/70 px-3.5 py-2 text-sm font-semibold text-maroon-900"
            >
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Admin Console</span>
            </Link>
          )}
        </nav>
      </div>

      <div className="border-t border-ivory-300 pt-4">
        <div className="flex items-center gap-3 px-2">
          {user.profileImage ? (
            <img
              src={user.profileImage}
              alt={user.fullName}
              width={36}
              height={36}
              referrerPolicy="no-referrer"
              className="h-9 w-9 shrink-0 rounded-full border border-ivory-300 object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-maroon-100 text-sm font-semibold text-maroon-900"
            >
              {(user.fullName || user.email || 'U').trim().charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-maroon-900">{user.fullName}</p>
            <p className="truncate text-xs text-ink-500">{user.email}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full justify-start text-ink-700"
          onClick={async () => {
            await logout();
            router.push('/login');
          }}
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <DashboardEventContext.Provider
      value={{
        events,
        activeEvent,
        activeEventId: activeEvent?.id || null,
        setActiveEventId,
        refetchEvents: () => {
          refetch();
        },
        loadingEvents,
      }}
    >
      <div className="flex min-h-screen bg-ivory-100">
        {/* Desktop Sidebar */}
        <aside className="hidden w-72 shrink-0 border-r border-ivory-300 bg-ivory-50 lg:block">
          <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-ink-900/50"
              onClick={() => setDrawerOpen(false)}
            />
            <aside className="relative z-10 w-72 max-w-[85vw] overflow-y-auto bg-ivory-50 shadow-2xl">
              <div className="flex justify-end p-2">
                <button
                  type="button"
                  aria-label="Close navigation"
                  onClick={() => setDrawerOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-ink-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {sidebarContent}
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile Top Bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ivory-300 bg-ivory-50/95 px-4 py-3 backdrop-blur lg:hidden">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-ivory-300 text-maroon-900"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate font-serif text-xl font-bold text-maroon-900">
              {activeEvent ? activeEvent.title : APP_BRAND.name}
            </span>
            <Link
              href="/dashboard/events/new"
              aria-label="New event"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-maroon-800 text-white"
            >
              <Plus className="h-5 w-5" />
            </Link>
          </header>

          <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </DashboardEventContext.Provider>
  );
}
