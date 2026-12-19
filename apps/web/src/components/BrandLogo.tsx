'use client';

import React, { useId } from 'react';
import { APP_BRAND } from '@utsavly/shared';

export type BrandLogoVariant = 'horizontal' | 'compact' | 'icon';
export type BrandLogoSurface = 'light' | 'dark' | 'mono';

export function HamaraUtsavEmblem({
  size = 36,
  surface = 'light',
  className = '',
}: {
  size?: number;
  surface?: BrandLogoSurface;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const isMono = surface === 'mono';
  const isDark = surface === 'dark';

  const bgFill = isMono
    ? 'transparent'
    : isDark
      ? 'url(#huBgDark-' + uid + ')'
      : 'url(#huBgLight-' + uid + ')';
  const archStroke = isMono ? 'currentColor' : isDark ? '#E5CE9E' : '#D2AA62';
  const frameStroke = isMono ? 'currentColor' : '#C49A52';
  const flameFill = isMono ? 'currentColor' : '#FBE5A2';
  const diyaFill = isMono ? 'currentColor' : isDark ? '#E5CE9E' : '#D8B16B';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {!isMono && (
        <defs>
          <linearGradient id={`huBgLight-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6B3868" />
            <stop offset="60%" stopColor="#542B52" />
            <stop offset="100%" stopColor="#351833" />
          </linearGradient>
          <linearGradient id={`huBgDark-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3E1D3C" />
            <stop offset="100%" stopColor="#271026" />
          </linearGradient>
        </defs>
      )}
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        fill={bgFill}
        stroke={isMono ? 'currentColor' : undefined}
        strokeWidth={isMono ? 2 : 0}
      />
      <rect
        x="4.5"
        y="4.5"
        width="55"
        height="55"
        rx="12"
        stroke={frameStroke}
        strokeOpacity={isMono ? 0.45 : 0.75}
        strokeWidth="1.2"
      />
      {/* Lotus Finial */}
      <path d="M32 9C34 12.2 34.8 14.2 32 16.2C29.2 14.2 30 12.2 32 9Z" fill={archStroke} />
      <path d="M32 16.2C28.5 15.6 26.4 13.4 25.5 11.5C28 11.8 30 13.5 32 16.2Z" fill={archStroke} fillOpacity="0.82" />
      <path d="M32 16.2C35.5 15.6 37.6 13.4 38.5 11.5C36 11.8 34 13.5 32 16.2Z" fill={archStroke} fillOpacity="0.82" />
      {/* Mughal Arch */}
      <path
        d="M16 50V31.5C16 23 22.5 18.2 32 15.5C41.5 18.2 48 23 48 31.5V50"
        stroke={archStroke}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M20.5 50V32.5C20.5 26 25.5 22 32 19.6C38.5 22 43.5 26 43.5 32.5V50"
        stroke={isMono ? 'currentColor' : '#FAF5EE'}
        strokeOpacity={isMono ? 0.35 : 0.55}
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      {/* Luminous Diya */}
      <path d="M32 24.5C35.2 28.8 36.8 32 34.6 35.4C33.8 36.6 33 37 32 37C31 37 30.2 36.6 29.4 35.4C27.2 32 28.8 28.8 32 24.5Z" fill={flameFill} />
      <path d="M22.5 39.5C24.4 45.2 39.6 45.2 41.5 39.5C36.8 41.2 27.2 41.2 22.5 39.5Z" fill={diyaFill} />
      <path d="M27 47H37" stroke={archStroke} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function BrandLogo({
  variant = 'horizontal',
  surface = 'light',
  showTagline = false,
  className = '',
}: {
  variant?: BrandLogoVariant;
  surface?: BrandLogoSurface;
  showTagline?: boolean;
  className?: string;
}) {
  const iconSize = variant === 'compact' ? 32 : variant === 'icon' ? 36 : 38;
  const wordmarkColor =
    surface === 'mono'
      ? 'text-current'
      : surface === 'dark'
        ? 'text-canvas-100'
        : 'text-[color:var(--hu-brand-deep,#420B19)]';
  const taglineColor =
    surface === 'mono'
      ? 'text-current opacity-75'
      : surface === 'dark'
        ? 'text-champagne-300'
        : 'text-[color:var(--hu-accent-gold-ink,#7A571A)]';

  if (variant === 'icon') {
    return (
      <span className={`inline-flex items-center ${className}`}>
        <HamaraUtsavEmblem size={iconSize} surface={surface} className="rounded-xl shadow-sm" />
        <span className="visually-hidden">{APP_BRAND.name}</span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <HamaraUtsavEmblem size={iconSize} surface={surface} className="rounded-xl shadow-sm" />
      <span className="leading-tight">
        <span
          className={`block font-serif font-bold tracking-tight ${
            variant === 'compact' ? 'text-xl sm:text-2xl' : 'text-2xl'
          } ${wordmarkColor}`}
        >
          {APP_BRAND.name}
        </span>
        {showTagline && (
          <span className={`hidden text-[10px] font-medium uppercase tracking-[0.2em] sm:block ${taglineColor}`}>
            {APP_BRAND.compactTagline}
          </span>
        )}
      </span>
    </span>
  );
}
