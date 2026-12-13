'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Eye, Sparkles } from 'lucide-react';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { InvitationRenderer } from '@/components/themes/InvitationRenderer';
import { Badge, Button, ModalDialog } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface ThemeItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  previewImageUrl?: string | null;
  isPremium: boolean;
  defaultPalette?: Record<string, string>;
}

const FALLBACK_THEMES: ThemeItem[] = [
  {
    id: 'royal',
    slug: 'royal-indian-wedding',
    name: 'Royal Indian Wedding',
    category: 'WEDDING',
    description: 'Regal burgundy silk, antique gold filigree arches, and palace-inspired serif typography.',
    previewImageUrl: '/images/themes/royal-indian.jpg',
    isPremium: false,
  },
  {
    id: 'minimal',
    slug: 'minimal-luxury',
    name: 'Minimal Luxury',
    category: 'WEDDING',
    description: 'Warm ivory canvas, champagne hairlines, editorial whitespace, and refined monochrome elegance.',
    previewImageUrl: '/images/themes/minimal-luxury.svg',
    isPremium: false,
  },
  {
    id: 'floral',
    slug: 'floral-garden',
    name: 'Floral Garden',
    category: 'WEDDING',
    description: 'Soft rosewater ivory, sage botanicals, delicate floral borders, and sunlit daytime warmth.',
    previewImageUrl: '/images/themes/floral-garden.jpg',
    isPremium: false,
  },
  {
    id: 'modern',
    slug: 'modern-indian',
    name: 'Modern Indian',
    category: 'WEDDING',
    description: 'Vibrant marigold, deep terracotta, peacock teal, and contemporary geometric jali patterns.',
    previewImageUrl: '/images/themes/modern-indian.jpg',
    isPremium: true,
  },
  {
    id: 'sanskriti',
    slug: 'traditional-sanskriti',
    name: 'Traditional Sanskriti',
    category: 'WEDDING',
    description: 'Auspicious kumkum red, turmeric gold, lotus kalash borders, and sacred heritage artistry.',
    previewImageUrl: '/images/themes/traditional-sanskriti.svg',
    isPremium: false,
  },
  {
    id: 'birthday',
    slug: 'festive-birthday-bloom',
    name: 'Festive Birthday Bloom',
    category: 'BIRTHDAY',
    description: 'Playful celebratory confetti accents, warm coral and gold highlights, and joyful card layout.',
    previewImageUrl: '/images/themes/birthday-bloom.svg',
    isPremium: false,
  },
  {
    id: 'anniversary',
    slug: 'golden-milestone-anniversary',
    name: 'Golden Milestone Anniversary',
    category: 'ANNIVERSARY',
    description: 'Champagne velvet tones, timeless monogram emblem, and graceful evening celebration styling.',
    previewImageUrl: '/images/themes/anniversary-gold.svg',
    isPremium: false,
  },
  {
    id: 'royal-mughal-emerald',
    slug: 'royal-mughal-emerald',
    name: 'Royal Mughal Emerald',
    category: 'WEDDING',
    description: 'Velvet emerald and antique gold stationery with a 3D keepsake box reveal, pull-scroll ceremony date, and interactive festivities deck.',
    previewImageUrl: '/images/themes/royal-mughal-emerald.svg',
    isPremium: true,
  },
  {
    id: 'ram-mandir-ayodhya',
    slug: 'ram-mandir-ayodhya',
    name: 'Ram Mandir – Ayodhya',
    category: 'WEDDING',
    description: 'Traditional Nagara sandstone temple architecture, saffron & ivory surfaces, antique gold borders, marigold & lotus motifs, and rich visual customization.',
    previewImageUrl: '/images/themes/ram-mandir-ayodhya.svg',
    isPremium: true,
  },
];

export default function TemplatesPage() {
  const [filter, setFilter] = useState<string>('ALL');
  const [previewTheme, setPreviewTheme] = useState<ThemeItem | null>(null);

  const { data } = useQuery({
    queryKey: ['public-themes'],
    queryFn: () => apiFetch<ThemeItem[]>('/templates/themes', { skipAuth: true }),
    retry: false,
  });

  const themes = data && data.length > 0 ? data : FALLBACK_THEMES;
  const visible =
    filter === 'ALL' ? themes : themes.filter((t) => t.category === filter);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-700">
            Invitation Studio Gallery
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-maroon-900 sm:text-5xl">
            Invitation templates with distinct soul
          </h1>
          <p className="mt-4 text-base text-ink-700">
            Every template adapts cleanly to your celebration wording, colors, photographs, functions, and guest settings.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {['ALL', 'WEDDING', 'BIRTHDAY', 'ANNIVERSARY'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`min-h-[40px] rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                filter === cat
                  ? 'bg-maroon-800 text-white'
                  : 'border border-ivory-300 bg-white text-ink-700 hover:bg-ivory-200'
              }`}
            >
              {cat === 'ALL' ? 'All Themes' : cat.charAt(0) + cat.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((theme) => (
            <article
              key={theme.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-ivory-300 bg-white shadow-card"
            >
              <div>
                <div className="relative h-56 bg-ivory-100">
                  <img
                    src={theme.previewImageUrl || '/images/themes/royal-indian.jpg'}
                    alt={`${theme.name} template preview`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  {theme.isPremium && (
                    <span className="absolute right-3 top-3 rounded-full bg-gold-500 px-3 py-1 text-xs font-semibold text-ink-900 shadow">
                      Premium
                    </span>
                  )}
                </div>
                <div className="p-5">
                  <Badge variant="maroon">{theme.category}</Badge>
                  <h2 className="mt-2.5 font-serif text-2xl font-semibold text-maroon-900">
                    {theme.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-700">
                    {theme.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-ivory-200 p-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => setPreviewTheme(theme)}
                >
                  <Eye className="h-4 w-4" /> Live Preview
                </Button>
                <Link
                  href="/register"
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-maroon-800 px-3 text-sm font-medium text-white hover:bg-maroon-700"
                >
                  <Sparkles className="h-4 w-4" /> Use Theme
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>

      <ModalDialog
        open={Boolean(previewTheme)}
        onClose={() => setPreviewTheme(null)}
        title={previewTheme ? `${previewTheme.name} — Live Preview` : 'Theme Preview'}
        maxWidthClass="max-w-3xl"
      >
        {previewTheme && (
          <div className="overflow-hidden rounded-2xl border border-ivory-300">
            <InvitationRenderer
              compact
              data={{
                event: {
                  eventType: previewTheme.category,
                  title:
                    previewTheme.category === 'BIRTHDAY'
                      ? 'Aarav Turns Five!'
                      : previewTheme.category === 'ANNIVERSARY'
                        ? '25 Years of Togetherness'
                        : 'Rahul & Priya Wedding',
                  hostNames: 'Kapoor & Mehta Families',
                  familyNames: 'With love from both families & elders',
                  startDate: new Date(Date.now() + 30 * 86400000).toISOString(),
                  endDate: new Date(Date.now() + 32 * 86400000).toISOString(),
                  timezone: 'Asia/Kolkata',
                  city: 'Jaipur',
                  primaryVenueName: 'Heritage Courtyard',
                },
                design: {
                  themeSlug: previewTheme.slug,
                  headline:
                    previewTheme.category === 'BIRTHDAY'
                      ? 'Come Celebrate Five Joyful Years'
                      : previewTheme.category === 'ANNIVERSARY'
                        ? 'Silver Jubilee Celebration'
                        : 'Shubh Vivah',
                  subheadline: 'Together with family and friends',
                  coupleOrHostNames:
                    previewTheme.category === 'BIRTHDAY'
                      ? 'Aarav Kapoor'
                      : previewTheme.category === 'ANNIVERSARY'
                        ? 'Sunita & Rajesh'
                        : 'Rahul & Priya',
                  invitationMessage:
                    'We warmly invite your household to share in our joy, blessings, and celebratory feast.',
                  customPalette: previewTheme.defaultPalette,
                },
                household: { householdName: 'Sharma Family', maxAttendees: 3 },
                functions: [
                  {
                    id: 'fn-demo',
                    title:
                      previewTheme.category === 'BIRTHDAY'
                        ? 'Evening Celebration & Cake'
                        : 'Main Ceremony & Dinner',
                    functionDate: new Date(Date.now() + 30 * 86400000).toISOString(),
                    startTime: '18:30',
                    endTime: '22:30',
                    venueName: 'Heritage Courtyard',
                    dressCode: 'Festive Indian / Smart Formal',
                  },
                ],
                venues: [],
                announcements: [],
                gifts: [],
              }}
            />
          </div>
        )}
      </ModalDialog>

      <SiteFooter />
    </div>
  );
}
