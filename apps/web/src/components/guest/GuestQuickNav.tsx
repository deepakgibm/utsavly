'use client';

import React, { useState } from 'react';
import { CalendarCheck2, Menu, X } from 'lucide-react';

export interface QuickNavItem {
  id: string;
  label: string;
}

export function GuestQuickNav({
  brandLabel,
  items,
  hasRsvp,
  primaryColor,
  accentColor,
  surfaceColor,
  textColor,
}: {
  brandLabel: string;
  items: QuickNavItem[];
  hasRsvp: boolean;
  primaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  if (items.length === 0 && !hasRsvp) return null;

  return (
    <nav
      aria-label="Invitation sections"
      className="sticky top-0 z-30 border-b shadow-sm"
      style={{
        backgroundColor: surfaceColor,
        borderColor: `${accentColor}44`,
      }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <a
          href="#invitation-hero"
          className="truncate font-serif text-lg font-semibold tracking-tight sm:text-xl"
          style={{ color: primaryColor }}
        >
          {brandLabel}
        </a>

        {/* Desktop horizontal menu */}
        <div className="hidden items-center gap-1.5 md:flex">
          {items.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="inline-flex min-h-[36px] items-center rounded-full px-3.5 py-1 text-xs font-semibold transition-colors hover:opacity-80"
              style={{ color: textColor }}
            >
              {item.label}
            </a>
          ))}
          {hasRsvp && (
            <a
              href="#rsvp-section"
              className="ml-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
              style={{ backgroundColor: primaryColor }}
            >
              <CalendarCheck2 className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span>RSVP Now</span>
            </a>
          )}
        </div>

        {/* Mobile compact controls */}
        <div className="flex items-center gap-2 md:hidden">
          {hasRsvp && (
            <a
              href="#rsvp-section"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: primaryColor }}
            >
              <CalendarCheck2 className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span>RSVP</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border"
            style={{ borderColor: `${accentColor}66`, color: primaryColor }}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile vertical menu drawer */}
      {mobileOpen && (
        <div
          className="border-t px-4 py-3 md:hidden"
          style={{ backgroundColor: surfaceColor, borderColor: `${accentColor}33` }}
        >
          <div className="grid grid-cols-2 gap-2">
            {items.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMobileOpen(false)}
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl border px-3 py-2 text-xs font-semibold"
                style={{ borderColor: `${accentColor}44`, color: textColor }}
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}
