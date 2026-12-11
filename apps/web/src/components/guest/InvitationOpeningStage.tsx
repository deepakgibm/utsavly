'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  CoupleHandsMediaType,
  CoupleNameFormat,
  formatEnvelopeCoupleNames,
} from '@utsavly/shared';
import { ChevronDown, MailOpen, Music, Sparkles } from 'lucide-react';
import { CoupleHandsJoiningAnimation } from './CoupleHandsJoiningAnimation';

const PETAL_POSITIONS = [
  { left: '8%', delay: '0s', color: '#E8A838' },
  { left: '22%', delay: '2.4s', color: '#E07A5F' },
  { left: '42%', delay: '4.8s', color: '#F2CC8F' },
  { left: '66%', delay: '1.6s', color: '#E07A5F' },
  { left: '84%', delay: '3.7s', color: '#E8A838' },
];

export function InvitationOpeningStage({
  introKey,
  eventType,
  coupleOrHostNames,
  honoreePrimaryName,
  honoreeSecondaryName,
  householdName,
  headline,
  familyBlessings,
  eventDateLabel,
  cityLabel,
  showWelcome = true,
  showGaneshBlessing = true,
  showCoupleHandsAnimation = true,
  coupleHandsMediaType = 'default',
  coupleHandsMediaUrl = '',
  coupleHandsPosterUrl = '',
  showEnvelope = true,
  showFamilyDetails = true,
  showEnvelopeFamilyName = false,
  coupleNameFormat = 'and',
  customCoupleSeparator = '',
  forcePreviewOpen,
  onOpenedChange,
  primaryColor,
  secondaryColor,
  accentColor,
  surfaceColor,
  textColor,
  onStartMusic,
}: {
  introKey: string;
  eventType: string;
  coupleOrHostNames: string;
  honoreePrimaryName?: string | null;
  honoreeSecondaryName?: string | null;
  householdName?: string;
  headline: string;
  familyBlessings?: string | null;
  eventDateLabel: string;
  cityLabel?: string | null;
  showWelcome?: boolean;
  showGaneshBlessing?: boolean;
  showCoupleHandsAnimation?: boolean;
  coupleHandsMediaType?: CoupleHandsMediaType;
  coupleHandsMediaUrl?: string;
  coupleHandsPosterUrl?: string;
  showEnvelope?: boolean;
  showFamilyDetails?: boolean;
  showEnvelopeFamilyName?: boolean;
  coupleNameFormat?: CoupleNameFormat;
  customCoupleSeparator?: string;
  forcePreviewOpen?: boolean;
  onOpenedChange?: (opened: boolean) => void;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
  onStartMusic?: () => void;
}) {
  const [opened, setOpened] = useState(Boolean(forcePreviewOpen));
  const [isOpeningAnim, setIsOpeningAnim] = useState(false);
  const pendingScrollToHeroRef = useRef(false);

  const updateOpenedState = (next: boolean) => {
    setOpened(next);
    if (onOpenedChange) {
      onOpenedChange(next);
    }
  };

  // Sync controlled Designer preview stage if provided
  useEffect(() => {
    if (forcePreviewOpen === undefined) return;
    setIsOpeningAnim(false);
    updateOpenedState(forcePreviewOpen);
  }, [forcePreviewOpen]);

  // Do not force animation on repeat visits, and prevent stale scroll restoration from landing past Hero
  useEffect(() => {
    if (forcePreviewOpen !== undefined) return;
    try {
      const seen =
        window.sessionStorage.getItem(`utsavly_intro_seen_${introKey}`) === '1' ||
        window.localStorage.getItem(`utsavly_intro_seen_${introKey}`) === '1';
      if (seen) {
        updateOpenedState(true);
        const insidePreviewModal = Boolean(
          document.getElementById('invitation-hero')?.closest('[role="region"], [role="dialog"]'),
        );
        if (!insidePreviewModal && !window.location.hash && window.scrollY > 0) {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
    } catch {
      // Ignore storage access failures
    }
  }, [introKey, forcePreviewOpen]);

  // Scroll cleanly to the Hero section AFTER React collapses the opening stage
  useEffect(() => {
    if (!opened || !pendingScrollToHeroRef.current) return;
    pendingScrollToHeroRef.current = false;

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const heroEl =
          document.getElementById('invitation-hero') ||
          document.getElementById('invitation-details-start');
        if (!heroEl) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        const scrollParent = heroEl.closest('[role="region"], [role="dialog"]');
        if (scrollParent) {
          heroEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        const navEl = document.querySelector('nav[aria-label="Invitation sections"]');
        const navHeight = navEl ? navEl.getBoundingClientRect().height : 0;
        const heroTop = heroEl.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({
          top: Math.max(0, Math.round(heroTop - navHeight)),
          behavior: 'smooth',
        });
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [opened]);

  const markSeen = () => {
    if (forcePreviewOpen !== undefined) return;
    try {
      window.sessionStorage.setItem(`utsavly_intro_seen_${introKey}`, '1');
      window.localStorage.setItem(`utsavly_intro_seen_${introKey}`, '1');
    } catch {
      // Ignore storage access failures
    }
  };

  const handleOpenEnvelope = () => {
    if (isOpeningAnim) return;
    setIsOpeningAnim(true);
    if (onStartMusic) {
      onStartMusic();
    }
    markSeen();

    window.setTimeout(() => {
      pendingScrollToHeroRef.current = true;
      updateOpenedState(true);
      setIsOpeningAnim(false);
    }, 950);
  };

  const handleSkipIntro = () => {
    markSeen();
    pendingScrollToHeroRef.current = true;
    updateOpenedState(true);
    setIsOpeningAnim(false);
  };

  const handleReplay = () => {
    try {
      window.sessionStorage.removeItem(`utsavly_intro_seen_${introKey}`);
      window.localStorage.removeItem(`utsavly_intro_seen_${introKey}`);
    } catch {
      // Ignore storage access failures
    }
    pendingScrollToHeroRef.current = false;
    setIsOpeningAnim(false);
    updateOpenedState(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const { displayText: formattedCoupleText, first, second } = formatEnvelopeCoupleNames({
    primaryName: honoreePrimaryName,
    secondaryName: honoreeSecondaryName,
    coupleOrHostNames,
    format: coupleNameFormat,
    customText: customCoupleSeparator,
  });
  const isWedding = eventType === 'WEDDING';
  const displayFamilyName = showEnvelopeFamilyName ? (householdName || '').trim() : '';
  const monogram = second
    ? `${first.charAt(0).toUpperCase()} & ${second.charAt(0).toUpperCase()}`
    : first.slice(0, 2).toUpperCase();

  if (!showWelcome && !showEnvelope) {
    return null;
  }

  const replayLabel =
    showWelcome && showEnvelope
      ? 'Replay Welcome & Envelope'
      : showEnvelope
        ? 'Replay Envelope'
        : 'Replay Welcome';

  if (opened) {
    return (
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs sm:px-6"
        style={{
          backgroundColor: surfaceColor,
          borderColor: `${accentColor}44`,
          color: textColor,
        }}
      >
        <div className="flex items-center gap-2 font-medium">
          <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
          <span>
            {displayFamilyName
              ? `Dear ${displayFamilyName} — ${isWedding ? formattedCoupleText : coupleOrHostNames}`
              : `${isWedding ? formattedCoupleText : coupleOrHostNames} — ${headline}`}
          </span>
        </div>
        <button
          type="button"
          onClick={handleReplay}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors hover:opacity-80"
          style={{ borderColor: accentColor, color: primaryColor }}
        >
          <MailOpen className="h-3 w-3" /> {replayLabel}
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label={
        showWelcome && showEnvelope
          ? 'Personalized Welcome and Interactive Envelope'
          : showEnvelope
            ? 'Interactive Invitation Envelope'
            : 'Personalized Welcome'
      }
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-between overflow-hidden px-4 py-8 text-center sm:px-8 sm:py-12"
      style={{
        backgroundColor: '#FAF5EE',
        color: '#24181B',
      }}
    >
      {/* Subtle floating flower petals */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {PETAL_POSITIONS.map((p, i) => (
          <span
            key={i}
            className="utsavly-petal absolute top-0 h-3 w-2 rounded-full opacity-60"
            style={{
              left: p.left,
              animationDelay: p.delay,
              backgroundColor: p.color,
            }}
          />
        ))}
      </div>

      {/* Ornate outer border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-3xl border opacity-45 sm:inset-6"
        style={{ borderColor: accentColor }}
      />

      {/* Screen 1: Lord Ganesh Blessings & Personalized Greeting */}
      {showWelcome ? (
        <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center pt-2">
          {showGaneshBlessing && (
            <>
              <div className="relative flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="utsavly-glow absolute h-44 w-44 rounded-full blur-2xl sm:h-52 sm:w-52"
                  style={{ backgroundColor: `${accentColor}45` }}
                />
                <div
                  className="relative h-36 w-36 overflow-hidden rounded-full border-4 bg-[#FAF5EE] shadow-xl sm:h-44 sm:w-44"
                  style={{ borderColor: accentColor }}
                >
                  <img
                    src="/images/ganesh-blessing.jpg"
                    alt="Sacred illustration of Lord Ganesh surrounded by marigold and lotus florals"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <p
                className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] sm:text-sm"
                style={{ color: primaryColor }}
              >
                With the divine blessings of Lord Ganesh
              </p>
            </>
          )}

          {displayFamilyName && (
            <div
              className="mt-3 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold shadow-sm"
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: accentColor,
                color: primaryColor,
              }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span>Dear {displayFamilyName}</span>
            </div>
          )}

          <p className="mt-3 text-sm font-medium text-ink-700 sm:text-base">
            {isWedding
              ? 'We joyfully invite you to celebrate the wedding of'
              : `We joyfully invite you to celebrate ${headline}`}
          </p>

          <h2
            className="utsavly-fade-up mt-2 font-serif text-4xl font-semibold tracking-tight sm:text-5xl"
            style={{ color: primaryColor }}
          >
            {isWedding ? formattedCoupleText : coupleOrHostNames}
          </h2>

          {showFamilyDetails && (
            <p className="mt-2 max-w-xl text-xs leading-relaxed text-ink-700 sm:text-sm">
              {familyBlessings ||
                'Together with our families, we look forward to celebrating this beautiful occasion with you.'}
            </p>
          )}
          <p className="mt-1.5 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: secondaryColor }}>
            {eventDateLabel}
            {cityLabel ? ` • ${cityLabel}` : ''}
          </p>
        </div>
      ) : (
        <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center pt-6">
          <h2
            className="utsavly-fade-up font-serif text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ color: primaryColor }}
          >
            {isWedding ? formattedCoupleText : coupleOrHostNames}
          </h2>
          <p className="mt-1.5 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: secondaryColor }}>
            {eventDateLabel}
            {cityLabel ? ` • ${cityLabel}` : ''}
          </p>
        </div>
      )}

      {/* Photorealistic Couple Hands Visual between Welcome Text & Envelope */}
      {showCoupleHandsAnimation && (
        <div className="relative z-10 w-full">
          <CoupleHandsJoiningAnimation
            mediaType={coupleHandsMediaType}
            mediaUrl={coupleHandsMediaUrl}
            posterUrl={coupleHandsPosterUrl}
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
            accentColor={accentColor}
          />
        </div>
      )}

      {/* Screen 2: Interactive 3D Perspective Wedding Envelope or Direct Continue */}
      <div
        className={`relative z-10 mx-auto flex w-full max-w-md flex-col items-center pb-2 ${
          showCoupleHandsAnimation ? 'mt-2' : 'mt-6'
        }`}
      >
        {showEnvelope ? (
          <>
            <button
              type="button"
              onClick={handleOpenEnvelope}
              aria-label="Tap to Open Your Invitation"
              className="group relative w-full cursor-pointer rounded-2xl text-left focus-visible:outline-none"
              style={{ perspective: '1200px' }}
            >
              <div className="relative mx-auto h-52 w-full max-w-[360px] sm:h-56">
                {/* Emerging Inner Invitation Card */}
                <div
                  className="absolute inset-x-4 bottom-3 z-10 flex flex-col items-center justify-center rounded-xl border bg-[#FFFDF9] p-4 text-center shadow-lg transition-all duration-700 ease-out"
                  style={{
                    borderColor: accentColor,
                    height: '150px',
                    transform: isOpeningAnim ? 'translateY(-76px) scale(1.03)' : 'translateY(0px)',
                    opacity: isOpeningAnim ? 1 : 0.92,
                  }}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: accentColor }}>
                    {isWedding ? 'Shubh Vivah Invitation' : 'Celebration Invitation'}
                  </p>
                  <p className="mt-1 font-serif text-2xl font-semibold" style={{ color: primaryColor }}>
                    {isWedding ? formattedCoupleText : coupleOrHostNames}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-600">{eventDateLabel}</p>
                </div>

                {/* Envelope Pocket Body */}
                <div
                  className="absolute inset-0 z-20 overflow-hidden rounded-2xl border-2 shadow-2xl transition-transform duration-300 group-hover:scale-[1.015]"
                  style={{
                    background: `linear-gradient(155deg, ${primaryColor} 0%, ${secondaryColor} 100%)`,
                    borderColor: accentColor,
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 opacity-20"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, transparent 50%, rgba(0,0,0,0.22) 100%)',
                    }}
                  />

                  {/* Envelope Top Flap */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 z-30 h-28 origin-top transition-transform duration-700 ease-in-out"
                    style={{
                      background: `linear-gradient(180deg, ${secondaryColor} 0%, ${primaryColor} 100%)`,
                      clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                      borderBottom: `2px solid ${accentColor}`,
                      transform: isOpeningAnim ? 'rotateX(170deg)' : 'rotateX(0deg)',
                    }}
                  />

                  {/* Central Gold Wax Seal Crest */}
                  <div
                    className="relative z-40 flex h-full flex-col items-center justify-center pt-8 transition-opacity duration-300"
                    style={{ opacity: isOpeningAnim ? 0.2 : 1 }}
                  >
                    <div
                      className="flex h-16 w-16 items-center justify-center rounded-full border-2 font-serif text-lg font-bold shadow-lg transition-transform duration-300 group-hover:scale-110"
                      style={{
                        backgroundColor: accentColor,
                        borderColor: '#FFFDF8',
                        color: '#24181B',
                      }}
                    >
                      {monogram}
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-black/25 px-4 py-1 text-xs font-semibold tracking-wide text-ivory-50">
                      <MailOpen className="h-3.5 w-3.5" style={{ color: '#F6DFB0' }} />
                      {isOpeningAnim ? 'Opening Invitation...' : 'Tap to Open Your Invitation'}
                      <Music className="h-3 w-3 opacity-85" />
                    </span>
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={handleSkipIntro}
              className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-5 py-2 text-xs font-semibold transition-colors hover:bg-white"
              style={{ borderColor: `${primaryColor}55`, color: primaryColor }}
            >
              <span>Skip Intro</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleOpenEnvelope}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold text-white shadow-lg transition-opacity hover:opacity-90"
            style={{ backgroundColor: primaryColor }}
          >
            <span>Open Invitation</span>
            <ChevronDown className="h-4 w-4" style={{ color: accentColor }} />
          </button>
        )}
      </div>
    </section>
  );
}
