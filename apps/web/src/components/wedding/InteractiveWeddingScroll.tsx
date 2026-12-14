'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import type { HinduPalettePreset, SacredDeityKey } from '@utsavly/shared';
import { ChevronUp, ScrollText, Sparkles } from 'lucide-react';
import { SacredDeityEmblem } from './HinduMotifs';

export type WeddingScrollVariant = 'patrika' | 'sacred-union' | 'chapter';

interface InteractiveWeddingScrollProps {
  id?: string;
  testId?: string;
  variant: WeddingScrollVariant;
  title: string;
  sanskritLabel?: string;
  subtitle?: string;
  promptText: string;
  palette: HinduPalettePreset;
  deityKey?: SacredDeityKey;
  customDeityImageUrl?: string;
  showHeadingLabel?: boolean;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

function ScrollRoller({
  position,
  isOpen,
  accentColor,
  primaryColor,
}: {
  position: 'top' | 'bottom';
  isOpen: boolean;
  accentColor: string;
  primaryColor: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`relative z-20 flex items-center select-none transition-transform duration-700 ease-out ${
        position === 'top' ? '-mb-1.5' : '-mt-1.5'
      }`}
      style={{
        transform: isOpen
          ? position === 'top'
            ? 'translateY(0) scaleX(1.01)'
            : 'translateY(0) scaleX(1.01)'
          : 'translateY(0) scaleX(1)',
      }}
    >
      {/* Left carved brass/gold finial */}
      <div className="flex items-center">
        <div
          className="h-5 w-2.5 rounded-l-full shadow-md"
          style={{
            background: `linear-gradient(180deg, #FFF3C4 0%, ${accentColor} 45%, #5E3E11 100%)`,
          }}
        />
        <div
          className="h-8 w-4 rounded-md border shadow-md"
          style={{
            borderColor: 'rgba(94, 62, 17, 0.55)',
            background: `linear-gradient(180deg, #FBF0C9 0%, #D9A94E 32%, #7D5518 75%, #C9963B 100%)`,
          }}
        />
      </div>

      {/* Main turned wood & antique gold scroll dowel */}
      <div
        className="utsavly-scroll-roller-sheen relative h-6 flex-1 overflow-hidden border-y shadow-lg"
        style={{
          borderColor: 'rgba(118, 80, 20, 0.55)',
          background:
            position === 'top'
              ? `linear-gradient(180deg, #FFF5D6 0%, #DFB35D 22%, #A67524 62%, #6D4811 88%, #C6933A 100%)`
              : `linear-gradient(180deg, #C6933A 0%, #6D4811 16%, #A67524 44%, #DFB35D 78%, #FFF5D6 100%)`,
          boxShadow:
            position === 'top'
              ? '0 6px 14px rgba(58, 32, 12, 0.28), inset 0 1px 0 rgba(255,255,255,0.65)'
              : '0 -4px 12px rgba(58, 32, 12, 0.24), 0 6px 14px rgba(58, 32, 12, 0.22), inset 0 -1px 0 rgba(255,255,255,0.5)',
        }}
      >
        {/* Subtle engraved center band matching event primary tone */}
        <div
          className="mx-auto mt-1.5 h-3 w-16 rounded-full border opacity-85"
          style={{
            backgroundColor: primaryColor,
            borderColor: '#FCE9B8',
          }}
        />
      </div>

      {/* Right carved brass/gold finial */}
      <div className="flex items-center">
        <div
          className="h-8 w-4 rounded-md border shadow-md"
          style={{
            borderColor: 'rgba(94, 62, 17, 0.55)',
            background: `linear-gradient(180deg, #FBF0C9 0%, #D9A94E 32%, #7D5518 75%, #C9963B 100%)`,
          }}
        />
        <div
          className="h-5 w-2.5 rounded-r-full shadow-md"
          style={{
            background: `linear-gradient(180deg, #FFF3C4 0%, ${accentColor} 45%, #5E3E11 100%)`,
          }}
        />
      </div>
    </div>
  );
}

function SacredUnionEmblem({
  primaryColor,
  accentColor,
}: {
  primaryColor: string;
  accentColor: string;
}) {
  return (
    <svg
      width="62"
      height="62"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="mx-auto drop-shadow-xs"
    >
      <circle cx="32" cy="32" r="29" stroke={accentColor} strokeWidth="1.4" strokeOpacity="0.65" />
      <circle
        cx="32"
        cy="32"
        r="24.5"
        stroke={primaryColor}
        strokeWidth="1"
        strokeDasharray="2.5 2.5"
        strokeOpacity="0.6"
      />
      {/* Stylized Sacred Lotus */}
      <path
        d="M32 14C35.5 20 37 26.5 32 34C27 26.5 28.5 20 32 14Z"
        fill={primaryColor}
        fillOpacity="0.86"
      />
      <path
        d="M32 34C38 28 45 25 48 27C46 33 40 36.5 32 36C24 36.5 18 33 16 27C19 25 26 28 32 34Z"
        fill={accentColor}
        fillOpacity="0.72"
      />
      <path
        d="M22 39.5C26 42.5 38 42.5 42 39.5"
        stroke={primaryColor}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Interlocking twin wedding rings subtle motif */}
      <circle cx="28" cy="46.5" r="4.2" stroke={accentColor} strokeWidth="1.5" />
      <circle cx="36" cy="46.5" r="4.2" stroke={primaryColor} strokeWidth="1.5" />
    </svg>
  );
}

function CornerFiligree({
  className,
  color,
}: {
  className: string;
  color: string;
}) {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute opacity-75 ${className}`}
    >
      <path
        d="M3 29V9C3 5.7 5.7 3 9 3H29"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M7 21C7 13.3 13.3 7 21 7"
        stroke={color}
        strokeWidth="1"
        strokeDasharray="2 2"
      />
      <circle cx="8" cy="8" r="2.2" fill={color} />
    </svg>
  );
}

export function InteractiveWeddingScroll({
  id,
  testId,
  variant,
  title,
  sanskritLabel,
  subtitle,
  promptText,
  palette,
  deityKey = 'ganesha',
  customDeityImageUrl,
  showHeadingLabel = false,
  defaultOpen = false,
  children,
}: InteractiveWeddingScrollProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isAnimatingClose, setIsAnimatingClose] = useState(false);
  const [contentVisible, setContentVisible] = useState(defaultOpen);
  const closeTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const panelId = useId();

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    };
  }, []);

  const handleOpen = () => {
    if (isOpen) return;
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    setIsAnimatingClose(false);
    setIsOpen(true);
    fadeTimerRef.current = window.setTimeout(() => {
      setContentVisible(true);
    }, 220);
  };

  const handleClose = () => {
    if (!isOpen) return;
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
    setContentVisible(false);
    setIsOpen(false);
    setIsAnimatingClose(true);
    closeTimerRef.current = window.setTimeout(() => {
      setIsAnimatingClose(false);
    }, 740);
  };

  const parchmentColor = palette.surface || '#FFFDF7';
  const accentGold = palette.accent || '#C6973F';
  const primaryColor = palette.primary || '#7C1D26';

  return (
    <section
      id={id}
      data-testid={testId}
      data-scroll-state={isOpen ? 'open' : 'closed'}
      className="relative mx-auto w-full max-w-3xl scroll-mt-20 px-2 py-2 sm:px-4"
    >
      {/* Top turned gold/brass scroll roller */}
      <ScrollRoller
        position="top"
        isOpen={isOpen}
        accentColor={accentGold}
        primaryColor={primaryColor}
      />

      {/* Parchment Body (Closed Front Cover <-> Animated Unrolled Manuscript) */}
      <div
        className="relative mx-2 overflow-hidden border-x shadow-xl transition-shadow duration-700 sm:mx-3"
        style={{
          borderColor: `${accentGold}90`,
          background: `linear-gradient(180deg, ${parchmentColor} 0%, #FDF6E8 52%, #F7EAD2 100%)`,
          boxShadow: isOpen
            ? '0 22px 50px rgba(42, 22, 10, 0.24), inset 0 18px 28px -18px rgba(105, 65, 22, 0.25), inset 0 -18px 28px -18px rgba(105, 65, 22, 0.22)'
            : '0 14px 32px rgba(42, 22, 10, 0.22), inset 0 14px 20px -12px rgba(105, 65, 22, 0.34), inset 0 -14px 20px -12px rgba(105, 65, 22, 0.34)',
        }}
      >
        {/* Subtle parchment grain overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, rgba(198,151,63,0.12), transparent 55%), radial-gradient(circle at 80% 75%, rgba(124,29,38,0.08), transparent 55%)',
          }}
        />

        {/* CLOSED SCROLL COVER STATE */}
        {!isOpen && (
          <button
            type="button"
            aria-expanded={false}
            aria-controls={panelId}
            onClick={handleOpen}
            className="group relative flex w-full cursor-pointer flex-col items-center px-6 py-7 text-center transition-all duration-300 hover:brightness-[0.99] focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:outline-none sm:px-10 sm:py-9"
          >
            {/* Inner ornamental double border */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 rounded-lg border border-dashed sm:inset-4"
              style={{ borderColor: `${accentGold}75` }}
            />

            <CornerFiligree className="top-4 left-4" color={accentGold} />
            <CornerFiligree className="top-4 right-4 rotate-90" color={accentGold} />
            <CornerFiligree className="bottom-4 left-4 -rotate-90" color={accentGold} />
            <CornerFiligree className="right-4 bottom-4 rotate-180" color={accentGold} />

            {/* Vertical silk tie band behind seal */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 opacity-15 transition-opacity group-hover:opacity-25"
              style={{
                background: `linear-gradient(90deg, transparent, ${primaryColor}, transparent)`,
              }}
            />

            {/* Top Sanskrit / sacred blessing */}
            {sanskritLabel && (
              <p
                className="relative z-10 text-xs font-medium tracking-wide sm:text-sm"
                style={{
                  color: primaryColor,
                  fontFamily: "'Noto Serif Devanagari', Georgia, serif",
                }}
              >
                {sanskritLabel}
              </p>
            )}

            {/* Emblem */}
            <div className="relative z-10 mt-3 mb-2 transition-transform duration-500 group-hover:scale-105">
              {variant === 'patrika' ? (
                <SacredDeityEmblem
                  deity={deityKey}
                  customImageUrl={customDeityImageUrl}
                  color={accentGold}
                  size={60}
                />
              ) : (
                <SacredUnionEmblem primaryColor={primaryColor} accentColor={accentGold} />
              )}
            </div>

            {/* Decorative Crest Title (only when explicit chapter label requested) */}
            {showHeadingLabel && (
              <h3
                className="relative z-10 mt-1 font-serif text-2xl font-bold tracking-wide sm:text-3xl"
                style={{ color: primaryColor }}
              >
                {title}
              </h3>
            )}

            {subtitle && (
              <p
                className={`relative z-10 max-w-md font-serif text-sm font-medium sm:text-base ${
                  showHeadingLabel ? 'mt-1 opacity-85' : 'mt-1.5'
                }`}
                style={{ color: showHeadingLabel ? palette.text : primaryColor }}
              >
                {subtitle}
              </p>
            )}

            {/* Ornamental divider with central diamond */}
            <div aria-hidden="true" className="relative z-10 my-4 flex w-44 items-center gap-2">
              <span className="h-px flex-1" style={{ backgroundColor: `${accentGold}95` }} />
              <span
                className="h-2 w-2 rotate-45"
                style={{ backgroundColor: primaryColor }}
              />
              <span className="h-px flex-1" style={{ backgroundColor: `${accentGold}95` }} />
            </div>

            {/* Gold wax/clasp action pill */}
            <span
              className="utsavly-scroll-tie-glow relative z-10 inline-flex items-center gap-2 rounded-full border px-5 py-2 text-xs font-semibold tracking-[0.14em] uppercase transition-transform duration-300 group-hover:scale-105"
              style={{
                background: `linear-gradient(135deg, ${primaryColor} 0%, #58121B 100%)`,
                borderColor: '#F3D283',
                color: '#FFF9EC',
              }}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              {promptText}
            </span>
          </button>
        )}

        {/* UNROLLED SCROLL CONTENT (3D Perspective + Grid Row Smooth Expansion) */}
        <div
          id={panelId}
          aria-hidden={!isOpen}
          className="grid transition-[grid-template-rows] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            gridTemplateRows: isOpen ? '1fr' : '0fr',
            visibility: isOpen || isAnimatingClose ? 'visible' : 'hidden',
          }}
        >
          <div className="min-h-0 overflow-hidden">
            <div
              className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transformOrigin: 'top center',
                transform: isOpen
                  ? 'perspective(1200px) rotateX(0deg) scaleY(1)'
                  : 'perspective(1200px) rotateX(-10deg) scaleY(0.95)',
                opacity: isOpen ? 1 : 0,
              }}
            >
              {/* Top scroll ribbon bar with Fold Scroll control */}
              <div
                className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 sm:px-6"
                style={{
                  borderColor: `${accentGold}45`,
                  background: `linear-gradient(180deg, rgba(255,252,244,0.92), rgba(248,236,214,0.68))`,
                }}
              >
                <div className="flex items-center gap-2">
                  <ScrollText className="h-4 w-4" style={{ color: primaryColor }} />
                  <span
                    className="font-serif text-xs font-semibold tracking-wide sm:text-sm"
                    style={{ color: primaryColor }}
                  >
                    {showHeadingLabel
                      ? title
                      : sanskritLabel || subtitle || 'Sacred Invitation Scroll'}
                  </span>
                </div>

                {isOpen && (
                  <button
                    type="button"
                    aria-expanded={true}
                    aria-controls={panelId}
                    onClick={handleClose}
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wider uppercase transition hover:opacity-85 focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:outline-none"
                    style={{
                      borderColor: `${accentGold}88`,
                      color: primaryColor,
                      backgroundColor: 'rgba(255,253,247,0.9)',
                    }}
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                    Fold Scroll
                  </button>
                )}
              </div>

              {/* Staggered reveal of inner Patrika / Sacred Union content */}
              <div
                className="relative z-10 px-2 py-4 transition-opacity duration-500 sm:px-5 sm:py-6"
                style={{ opacity: contentVisible ? 1 : 0 }}
              >
                {isOpen || isAnimatingClose ? children : null}

                {isOpen && (
                  <div className="mt-4 flex justify-center">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition hover:opacity-85"
                      style={{
                        borderColor: `${accentGold}88`,
                        color: primaryColor,
                        backgroundColor: 'rgba(255, 252, 245, 0.9)',
                      }}
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                      {showHeadingLabel ? `Fold ${title} Scroll` : 'Close Scroll'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom turned gold/brass scroll roller */}
      <ScrollRoller
        position="bottom"
        isOpen={isOpen}
        accentColor={accentGold}
        primaryColor={primaryColor}
      />
    </section>
  );
}
