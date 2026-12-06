'use client';

import React from 'react';
import {
  CoverImageSettings,
  normalizeCoverImageSettings,
} from '@utsavly/shared';
import {
  Calendar,
  Clock,
  ExternalLink,
  Gift,
  Heart,
  MapPin,
  Megaphone,
  Phone,
  Plane,
  Shirt,
  Sparkles,
} from 'lucide-react';
import { CoverPhotoFrame } from './CoverPhotoFrame';

export interface InvitationFunctionView {
  id: string;
  title: string;
  description?: string | null;
  functionDate: string;
  startTime: string;
  endTime?: string | null;
  venueName?: string | null;
  address?: string | null;
  googleMapsUrl?: string | null;
  dressCode?: string | null;
  publishedNotes?: string | null;
}

export interface InvitationGiftView {
  id: string;
  title: string;
  description?: string | null;
  category: string;
  targetAmount?: number | null;
  currency: string;
  externalUrl?: string | null;
  quantity: number;
  allowMultiplePledges: boolean;
  reservedCount: number;
  isFullyReserved: boolean;
  myIntent?: { intentType: 'INTERESTED' | 'RESERVED' | 'PLEDGED'; pledgeAmount?: number | null } | null;
}

export interface InvitationAnnouncementView {
  id: string;
  title: string;
  message: string;
  publishedAt?: string | null;
}

export interface InvitationRenderData {
  event: {
    eventType: string;
    title: string;
    subtitle?: string | null;
    hostNames: string;
    familyNames?: string | null;
    startDate: string;
    endDate: string;
    timezone: string;
    city?: string | null;
    primaryVenueName?: string | null;
    travelNotes?: string | null;
    guestContactPhone?: string | null;
    guestContactEmail?: string | null;
  };
  design: {
    themeSlug: string;
    headline: string;
    subheadline?: string | null;
    invitationMessage: string;
    coupleOrHostNames: string;
    familyBlessings?: string | null;
    customPalette?: {
      background?: string;
      surface?: string;
      primary?: string;
      secondary?: string;
      accent?: string;
      text?: string;
    };
    customFonts?: {
      heading?: string;
      body?: string;
    };
    coverImageUrl?: string | null;
    coverImageSettings?: Partial<CoverImageSettings> | null;
    visibleSections?: Record<string, boolean>;
  };
  household?: {
    householdName: string;
    maxAttendees: number;
  };
  functions: InvitationFunctionView[];
  venues: Array<{
    id: string;
    name: string;
    addressLine: string;
    city?: string | null;
    googleMapsUrl?: string | null;
    landmark?: string | null;
    parkingNotes?: string | null;
  }>;
  announcements: InvitationAnnouncementView[];
  gifts: InvitationGiftView[];
}

function formatDateInTz(iso: string, tz: string) {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: tz || 'Asia/Kolkata',
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toDateString();
  }
}

export function InvitationRenderer({
  data,
  rsvpSlot,
  onGiftAction,
  giftBusyId,
  compact = false,
}: {
  data: InvitationRenderData;
  rsvpSlot?: React.ReactNode;
  onGiftAction?: (giftId: string, intentType: 'INTERESTED' | 'RESERVED' | 'PLEDGED') => void;
  giftBusyId?: string | null;
  compact?: boolean;
}) {
  const { event, design, household, functions, venues, announcements, gifts } = data;
  const sections = design.visibleSections || {
    hero: true,
    story: true,
    functions: true,
    venue: true,
    travel: true,
    rsvp: true,
    wishlist: true,
    announcements: true,
    contacts: true,
  };

  const palette = {
    background: design.customPalette?.background || '#FAF5EE',
    surface: design.customPalette?.surface || '#FFFFFF',
    primary: design.customPalette?.primary || '#5C1124',
    secondary: design.customPalette?.secondary || '#8A1C33',
    accent: design.customPalette?.accent || '#C69749',
    text: design.customPalette?.text || '#24181B',
  };

  const slug = design.themeSlug;

  // Theme-distinct ornamental headers & card frames
  const isRoyal = slug === 'royal-indian-wedding';
  const isMinimal = slug === 'minimal-luxury';
  const isFloral = slug === 'floral-garden';
  const isModern = slug === 'modern-indian';
  const isSanskriti = slug === 'traditional-sanskriti';
  const isBirthday = slug === 'festive-birthday-bloom';
  const isAnniversary = slug === 'golden-milestone-anniversary';

  const heroArtMap: Record<string, string> = {
    'royal-indian-wedding': '/images/themes/royal-indian.jpg',
    'minimal-luxury': '/images/themes/minimal-luxury.svg',
    'floral-garden': '/images/themes/floral-garden.jpg',
    'modern-indian': '/images/themes/modern-indian.jpg',
    'traditional-sanskriti': '/images/themes/traditional-sanskriti.svg',
    'festive-birthday-bloom': '/images/themes/birthday-bloom.svg',
    'golden-milestone-anniversary': '/images/themes/anniversary-gold.svg',
  };

  const coverImg = design.coverImageUrl || heroArtMap[slug] || '/images/hero-indian-wedding.jpg';
  const coverSettings = normalizeCoverImageSettings(
    design.coverImageSettings,
    design.coverImageUrl || null,
  );
  const isBackgroundLayout = Boolean(coverImg) && coverSettings.layout === 'background';
  const useLightHeaderText = isRoyal || isModern || isBackgroundLayout;
  const useSplitModernGrid =
    isModern &&
    !isBackgroundLayout &&
    coverSettings.layout !== 'full-hero';

  return (
    <div
      style={{
        backgroundColor: palette.background,
        color: palette.text,
      }}
      className="min-h-full w-full transition-colors"
    >
      {/* HERO SECTION — Visually distinct per theme */}
      {sections.hero !== false && (
        <header
          className={
            isBackgroundLayout
              ? 'relative flex min-h-[460px] flex-col justify-end overflow-hidden px-5 pb-10 pt-36 text-center sm:min-h-[540px] sm:pt-48'
              : isRoyal
                ? 'relative overflow-hidden px-5 py-12 text-center text-ivory-50'
                : useSplitModernGrid
                  ? 'relative overflow-hidden px-5 py-10'
                  : 'relative overflow-hidden px-5 py-10 text-center'
          }
          style={
            isBackgroundLayout
              ? {
                  backgroundColor: palette.primary,
                  color: '#FFFDF8',
                  borderBottom: `4px solid ${palette.accent}`,
                }
              : isRoyal
                ? {
                    background: `linear-gradient(160deg, ${palette.primary} 0%, #380814 100%)`,
                    borderBottom: `4px solid ${palette.accent}`,
                  }
                : isSanskriti
                  ? {
                      backgroundColor: palette.background,
                      borderTop: `8px solid ${palette.primary}`,
                      borderBottom: `3px double ${palette.accent}`,
                    }
                  : isModern
                    ? {
                        backgroundColor: palette.primary,
                        color: '#FFFDF8',
                      }
                    : {
                        backgroundColor: palette.background,
                      }
          }
        >
          {isBackgroundLayout && coverImg && (
            <>
              <div className="absolute inset-0">
                <CoverPhotoFrame
                  src={coverImg}
                  alt={design.coupleOrHostNames}
                  settings={coverSettings}
                  accentColor={palette.accent}
                  surfaceColor={palette.primary}
                  isMinimal={isMinimal}
                />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(20,10,14,0.14) 0%, rgba(20,10,14,0.42) 52%, rgba(20,10,14,0.84) 100%)',
                }}
              />
            </>
          )}

          {/* Theme-specific motif header */}
          {isSanskriti && (
            <div
              className="relative z-10 mx-auto mb-5 flex max-w-md items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.25em]"
              style={{ color: useLightHeaderText ? '#F8EED8' : palette.primary }}
            >
              <span className="h-px flex-1" style={{ backgroundColor: palette.accent }} />
              <span>Shubh Aamantran</span>
              <span className="h-px flex-1" style={{ backgroundColor: palette.accent }} />
            </div>
          )}

          {isFloral && (
            <div
              className="relative z-10 mx-auto mb-4 inline-flex items-center gap-2 rounded-full px-4 py-1 text-xs font-medium uppercase tracking-wider"
              style={{
                backgroundColor: isBackgroundLayout ? 'rgba(255,255,255,0.16)' : '#F2E7E4',
                color: isBackgroundLayout ? '#FAF5EE' : palette.secondary,
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Botanical Celebration
            </div>
          )}

          {isBirthday && (
            <div
              className="relative z-10 mx-auto mb-4 inline-flex items-center gap-2 rounded-full px-4 py-1 text-xs font-semibold uppercase tracking-widest"
              style={{
                backgroundColor: isBackgroundLayout ? 'rgba(255,255,255,0.16)' : '#FDE8D7',
                color: isBackgroundLayout ? '#FAF5EE' : palette.primary,
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Birthday Celebration
            </div>
          )}

          {isAnniversary && (
            <div
              className="relative z-10 mx-auto mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em]"
              style={{
                borderColor: palette.accent,
                color: isBackgroundLayout ? '#FAF5EE' : palette.primary,
              }}
            >
              <Heart className="h-3.5 w-3.5" />
              Milestone Anniversary
            </div>
          )}

          <div
            className={
              useSplitModernGrid
                ? 'relative z-10 mx-auto grid max-w-4xl items-center gap-6 md:grid-cols-2'
                : coverSettings.layout === 'full-hero' && !isBackgroundLayout
                  ? 'relative z-10 mx-auto max-w-3xl'
                  : 'relative z-10 mx-auto max-w-2xl'
            }
          >
            <div className={useSplitModernGrid ? 'text-left' : 'text-center'}>
              {household && (
                <p
                  className="mb-3 inline-block rounded-full px-3.5 py-1 text-xs font-medium tracking-wide"
                  style={{
                    backgroundColor: useLightHeaderText
                      ? 'rgba(255,255,255,0.16)'
                      : 'rgba(92,17,36,0.08)',
                    color: useLightHeaderText ? '#F8EED8' : palette.primary,
                  }}
                >
                  Personal Invitation for {household.householdName}
                </p>
              )}

              <p
                className="text-xs font-semibold uppercase tracking-[0.26em]"
                style={{ color: useLightHeaderText ? '#E4C687' : palette.primary }}
              >
                {design.subheadline || event.subtitle || event.hostNames}
              </p>

              <h1
                className={`mt-3 font-serif font-semibold leading-tight ${
                  compact ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-6xl'
                }`}
                style={{
                  color: useLightHeaderText ? '#FAF5EE' : palette.primary,
                }}
              >
                {design.coupleOrHostNames}
              </h1>

              <p
                className="mt-2 font-serif text-xl italic"
                style={{ color: useLightHeaderText ? '#F3E9DA' : palette.text }}
              >
                {design.headline}
              </p>

              {(design.familyBlessings || event.familyNames) && (
                <p
                  className="mt-4 text-sm leading-relaxed opacity-90"
                  style={{ color: useLightHeaderText ? '#F3E9DA' : palette.text }}
                >
                  {design.familyBlessings || event.familyNames}
                </p>
              )}

              <div
                className={`mt-6 inline-flex flex-wrap items-center gap-4 rounded-2xl border px-5 py-3 text-sm ${
                  isMinimal ? 'rounded-none border-x-0' : ''
                }`}
                style={{
                  borderColor: useLightHeaderText ? 'rgba(228,198,135,0.45)' : palette.accent,
                  backgroundColor: useLightHeaderText
                    ? 'rgba(20,10,14,0.45)'
                    : palette.surface,
                  color: useLightHeaderText ? '#FAF5EE' : palette.text,
                }}
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Calendar className="h-4 w-4" style={{ color: palette.accent }} />
                  {formatDateInTz(event.startDate, event.timezone)}
                </span>
                {event.city && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" style={{ color: palette.accent }} />
                    {event.primaryVenueName ? `${event.primaryVenueName}, ${event.city}` : event.city}
                  </span>
                )}
              </div>
            </div>

            {coverImg && !isBackgroundLayout && (
              <div className={useSplitModernGrid ? '' : 'mt-7'}>
                <CoverPhotoFrame
                  src={coverImg}
                  alt={design.coupleOrHostNames}
                  settings={coverSettings}
                  accentColor={palette.accent}
                  surfaceColor={palette.surface}
                  isMinimal={isMinimal}
                />
              </div>
            )}
          </div>
        </header>
      )}

      <div className="mx-auto max-w-3xl space-y-10 px-4 py-10 sm:px-6">
        {/* INVITATION MESSAGE */}
        {sections.story !== false && (
          <section
            className={`p-6 text-center sm:p-8 ${
              isMinimal ? 'border-y bg-transparent' : 'rounded-2xl border shadow-card'
            }`}
            style={{
              backgroundColor: isMinimal ? 'transparent' : palette.surface,
              borderColor: isMinimal ? palette.accent : `${palette.accent}55`,
            }}
          >
            <h2 className="font-serif text-2xl font-semibold sm:text-3xl" style={{ color: palette.primary }}>
              With Warmth &amp; Joy
            </h2>
            <p className="mt-3 whitespace-pre-line text-base leading-relaxed opacity-90">
              {design.invitationMessage}
            </p>
          </section>
        )}

        {/* ANNOUNCEMENTS */}
        {sections.announcements !== false && announcements.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Megaphone className="h-5 w-5" style={{ color: palette.secondary }} />
              <h2 className="font-serif text-2xl font-semibold" style={{ color: palette.primary }}>
                Latest Updates from Host
              </h2>
            </div>
            <div className="space-y-3">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-2xl border-l-4 p-4 shadow-sm"
                  style={{
                    backgroundColor: palette.surface,
                    borderColor: palette.accent,
                  }}
                >
                  <h3 className="font-semibold text-base" style={{ color: palette.primary }}>
                    {a.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed opacity-90">{a.message}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* FUNCTIONS TIMELINE */}
        {sections.functions !== false && functions.length > 0 && (
          <section className="space-y-4">
            <div className="text-center">
              <h2 className="font-serif text-3xl font-semibold" style={{ color: palette.primary }}>
                Celebration Schedule
              </h2>
              <p className="mt-1 text-sm opacity-75">
                Events &amp; timings ({event.timezone})
              </p>
            </div>
            <div className="space-y-4">
              {functions.map((fn) => (
                <article
                  key={fn.id}
                  className="rounded-2xl border p-5 shadow-card"
                  style={{
                    backgroundColor: palette.surface,
                    borderColor: `${palette.accent}55`,
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-2xl font-semibold" style={{ color: palette.primary }}>
                        {fn.title}
                      </h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm opacity-85">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4" style={{ color: palette.accent }} />
                          {formatDateInTz(fn.functionDate, event.timezone)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-4 w-4" style={{ color: palette.accent }} />
                          {fn.startTime}
                          {fn.endTime ? ` – ${fn.endTime}` : ''}
                        </span>
                      </div>
                    </div>
                    {fn.dressCode && (
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
                        style={{
                          backgroundColor: `${palette.accent}22`,
                          color: palette.primary,
                        }}
                      >
                        <Shirt className="h-3.5 w-3.5" />
                        {fn.dressCode}
                      </span>
                    )}
                  </div>

                  {fn.description && (
                    <p className="mt-3 text-sm leading-relaxed opacity-85">{fn.description}</p>
                  )}

                  {(fn.venueName || fn.address || fn.googleMapsUrl) && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm" style={{ borderColor: `${palette.accent}33` }}>
                      <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: palette.secondary }} />
                        <span>
                          <strong>{fn.venueName}</strong>
                          {fn.address ? ` — ${fn.address}` : ''}
                        </span>
                      </div>
                      {fn.googleMapsUrl && (
                        <a
                          href={fn.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium underline underline-offset-4"
                          style={{ color: palette.secondary }}
                        >
                          Directions <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  )}

                  {fn.publishedNotes && (
                    <p className="mt-2 text-xs italic opacity-75">Note: {fn.publishedNotes}</p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* VENUES & TRAVEL */}
        {sections.venue !== false && (venues.length > 0 || event.travelNotes) && (
          <section className="space-y-4">
            <h2 className="text-center font-serif text-3xl font-semibold" style={{ color: palette.primary }}>
              Venue &amp; Travel Guide
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {venues.map((v) => (
                <div
                  key={v.id}
                  className="rounded-2xl border p-5"
                  style={{ backgroundColor: palette.surface, borderColor: `${palette.accent}55` }}
                >
                  <h3 className="font-serif text-xl font-semibold" style={{ color: palette.primary }}>
                    {v.name}
                  </h3>
                  <p className="mt-1 text-sm opacity-85">
                    {v.addressLine}
                    {v.city ? `, ${v.city}` : ''}
                  </p>
                  {v.landmark && <p className="mt-1 text-xs opacity-75">Landmark: {v.landmark}</p>}
                  {v.parkingNotes && <p className="mt-1 text-xs opacity-75">Parking: {v.parkingNotes}</p>}
                  {v.googleMapsUrl && (
                    <a
                      href={v.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
                      style={{ color: palette.secondary }}
                    >
                      Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ))}
              {sections.travel !== false && event.travelNotes && (
                <div
                  className="rounded-2xl border p-5 sm:col-span-2"
                  style={{ backgroundColor: palette.surface, borderColor: `${palette.accent}55` }}
                >
                  <div className="flex items-center gap-2 font-serif text-xl font-semibold" style={{ color: palette.primary }}>
                    <Plane className="h-5 w-5" style={{ color: palette.accent }} />
                    Accommodation &amp; Travel
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed opacity-85">
                    {event.travelNotes}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* RSVP SECTION */}
        {sections.rsvp !== false && rsvpSlot && (
          <section id="rsvp-section">{rsvpSlot}</section>
        )}

        {/* GIFT WISHLIST */}
        {sections.wishlist !== false && gifts.length > 0 && (
          <section className="space-y-4">
            <div className="text-center">
              <div className="inline-flex items-center gap-2">
                <Gift className="h-5 w-5" style={{ color: palette.accent }} />
                <h2 className="font-serif text-3xl font-semibold" style={{ color: palette.primary }}>
                  Blessings &amp; Gift Wishlist
                </h2>
              </div>
              <p className="mt-1 text-sm opacity-75">
                Your presence is the greatest gift. If you wish to reserve a gift, no online payment is required.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {gifts.map((gift) => (
                <div
                  key={gift.id}
                  className="flex flex-col justify-between rounded-2xl border p-5 shadow-card"
                  style={{ backgroundColor: palette.surface, borderColor: `${palette.accent}55` }}
                >
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: palette.secondary }}>
                      {gift.category}
                    </span>
                    <h3 className="mt-1 font-serif text-xl font-semibold" style={{ color: palette.primary }}>
                      {gift.title}
                    </h3>
                    {gift.description && (
                      <p className="mt-1.5 text-sm opacity-80">{gift.description}</p>
                    )}
                    {gift.targetAmount !== null && gift.targetAmount !== undefined && (
                      <p className="mt-2 text-sm font-medium">
                        Suggested Value: {gift.currency} {gift.targetAmount.toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t" style={{ borderColor: `${palette.accent}33` }}>
                    {gift.myIntent ? (
                      <div className="text-xs font-semibold text-emerald-700">
                        You marked this as: {gift.myIntent.intentType}
                      </div>
                    ) : gift.isFullyReserved ? (
                      <div className="text-xs font-medium opacity-70">Already reserved by a guest</div>
                    ) : onGiftAction ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={giftBusyId === gift.id}
                          onClick={() => onGiftAction(gift.id, 'RESERVED')}
                          className="min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                          style={{ backgroundColor: palette.primary }}
                        >
                          Reserve Gift
                        </button>
                        <button
                          type="button"
                          disabled={giftBusyId === gift.id}
                          onClick={() => onGiftAction(gift.id, 'INTERESTED')}
                          className="min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-medium"
                          style={{ borderColor: palette.accent, color: palette.primary }}
                        >
                          Mark Interested
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs opacity-70">Available for guests</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* APPROVED HOST CONTACTS */}
        {sections.contacts !== false && (event.guestContactPhone || event.guestContactEmail) && (
          <footer
            className="rounded-2xl border p-6 text-center text-sm"
            style={{ backgroundColor: palette.surface, borderColor: `${palette.accent}44` }}
          >
            <div className="flex items-center justify-center gap-2 font-serif text-xl font-semibold" style={{ color: palette.primary }}>
              <Phone className="h-4 w-4" style={{ color: palette.accent }} />
              Hospitality &amp; Guest Assistance
            </div>
            <p className="mt-2 opacity-85">
              {event.guestContactPhone && <span>Phone: {event.guestContactPhone}</span>}
              {event.guestContactPhone && event.guestContactEmail && <span> • </span>}
              {event.guestContactEmail && <span>Email: {event.guestContactEmail}</span>}
            </p>
            <p className="mt-4 text-xs opacity-60">Crafted with Utsavly — Every celebration, beautifully connected.</p>
          </footer>
        )}
      </div>
    </div>
  );
}
