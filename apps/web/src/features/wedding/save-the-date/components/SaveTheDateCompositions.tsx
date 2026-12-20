'use client';

import React from 'react';
import {
  buildSaveTheDateMonthCalendar,
  type SaveTheDateCustomizationConfig,
  type SaveTheDateFormattedDate,
  type SaveTheDatePhotoConfig,
  type SaveTheDateTextStyle,
} from '@utsavly/shared';
import { Heart, Plane } from 'lucide-react';
import {
  CoupleSilhouetteSvg,
  LaurelSvg,
  PalaceSkylineSvg,
  PassportEmblemSvg,
  SunsetHorizonSvg,
  TempleGopuramSvg,
  WreathArtwork,
} from '../assets/ArtworkLibrary';

export interface CompositionContext {
  groomDisplay: string;
  brideDisplay: string;
  initials: string;
  groomCode: string;
  cityCode: string;
  dateParts: SaveTheDateFormattedDate | null;
  fullAddress: string;
  venueName: string;
  weddingTime: string;
  introMessage: string;
  message: string;
  familyNames: string;
  contactDetails: string;
  shouldShowTime: boolean;
  shouldShowVenue: boolean;
  shouldShowAddress: boolean;
  config: SaveTheDateCustomizationConfig;
  textCss: (style: SaveTheDateTextStyle) => React.CSSProperties;
}

function PhotoFrame({
  photo,
  accent,
  height = 175,
  width = 140,
  className = '',
}: {
  photo?: SaveTheDatePhotoConfig;
  accent: string;
  height?: number;
  width?: number;
  className?: string;
}) {
  if (!photo?.visible || !photo.imageUrl) return null;
  const radius =
    photo.frameShape === 'circle'
      ? '9999px'
      : photo.frameShape === 'oval'
        ? '50% / 50%'
        : photo.frameShape === 'arch'
          ? '999px 999px 8px 8px'
          : '6px';

  return (
    <div
      className={`overflow-hidden border shadow-sm ${className}`}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: radius,
        borderColor: `${accent}88`,
      }}
    >
      <img
        src={photo.imageUrl}
        alt="Couple portrait"
        draggable={false}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: `${photo.posX}% ${photo.posY}%`,
          transform: `scale(${photo.scale <= 5 ? photo.scale : photo.scale / 100})`,
          filter: photo.grayscale ? 'grayscale(1)' : 'none',
        }}
      />
    </div>
  );
}

function Barcode({ color, height = 22 }: { color: string; height?: number }) {
  const widths = [2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 2];
  return (
    <div className="flex items-stretch gap-[2px]" aria-hidden="true" style={{ height: `${height}px` }}>
      {widths.map((w, i) => (
        <span key={i} style={{ width: `${w}px`, backgroundColor: i % 2 === 0 ? color : 'transparent', borderRight: i % 2 === 1 ? `1px solid ${color}` : undefined }} />
      ))}
    </div>
  );
}

export function SpecialCompositionBody({ ctx }: { ctx: CompositionContext }) {
  const { config, textCss, dateParts, groomDisplay, brideDisplay, initials, cityCode, fullAddress } = ctx;
  const { decorations, typography, couple, visibility, labels, layout, photo } = config;
  const comp = layout.composition || 'classic-center';
  const accent = layout.accentBarColor || decorations.borderColor;
  const surface = layout.cardSurfaceColor || '#FFFFFF';
  const sep = couple.separator || '&';

  // ---------------- NEWSPAPER EDITION ----------------
  if (comp === 'newspaper') {
    const issueDate = dateParts ? `${dateParts.monthLong.toUpperCase()} ${dateParts.year}` : 'EDITION 2027';
    return (
      <div className="relative z-10 flex h-full w-full flex-col justify-between p-5 text-[#1A1815]">
        {/* Masthead */}
        <div>
          <div className="flex items-center justify-between border-y border-[#1A1815] py-1 text-[8px] font-bold uppercase tracking-[0.18em]" style={{ fontFamily: `'Courier Prime', monospace` }}>
            <span>{layout.editionLabel || 'SPECIAL EDITION'}</span>
            <span>{issueDate}</span>
            <span>FREE COPY</span>
          </div>
          <h2 className="mt-2 border-b-[3px] border-double border-[#1A1815] pb-1.5 text-center font-serif text-[27px] font-bold leading-none tracking-[0.04em]" style={{ color: typography.heading.color }}>
            {labels.headingText || 'THE WEDDING TIMES'}
          </h2>
          {visibility.showIntro && ctx.introMessage && (
            <p className="mt-2 text-center text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: accent, fontFamily: `'Oswald', sans-serif` }}>
              {ctx.introMessage}
            </p>
          )}
        </div>

        {/* Center Headline + Photo/Emblem Box */}
        <div className="my-2 flex flex-1 flex-col items-center justify-center gap-2.5 border-y border-[#1A1815]/40 py-3">
          <div className="text-center" data-testid="std-couple-names">
            <p style={{ ...textCss(typography.coupleNames), lineHeight: 1.02 }}>
              {groomDisplay} <span style={{ color: couple.separatorColor, fontStyle: 'italic' }}>{sep}</span> {brideDisplay}
            </p>
            <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.22em]" style={{ fontFamily: `'Oswald', sans-serif`, color: typography.message.color ?? '#2E2B26' }}>
              ARE OFFICIALLY TYING THE KNOT
            </p>
          </div>

          {photo?.visible && photo.imageUrl ? (
            <PhotoFrame photo={photo} accent="#1A1815" width={290} height={150} />
          ) : (
            <div className="flex w-full items-center justify-center border border-[#1A1815]/35 bg-black/[0.04] px-4 py-7">
              <div className="text-center">
                <p className="font-serif text-[42px] font-bold leading-none" style={{ color: typography.date.color }}>
                  {dateParts ? `${dateParts.dayNumber}.${dateParts.monthShort.toUpperCase()}.${dateParts.year}` : 'SAVE THE DATE'}
                </p>
                {dateParts && visibility.showDayOfWeek && (
                  <p className="mt-1 text-[10px] uppercase tracking-[0.28em]" style={{ fontFamily: `'Courier Prime', monospace` }}>
                    {dateParts.dayOfWeek}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 2-Column Editorial Copy */}
          <div className="grid w-full grid-cols-2 gap-3 pt-1 text-[9.5px] leading-[1.45]" style={{ fontFamily: `'Libre Baskerville', serif`, color: typography.message.color }}>
            <p className="border-r border-[#1A1815]/25 pr-2">
              {visibility.showMessage && ctx.message ? ctx.message : 'Mark your calendar for a joyful celebration of love, family, and timeless memories.'}
            </p>
            <div className="space-y-1">
              <p className="text-[8px] font-bold uppercase tracking-[0.16em]" style={{ fontFamily: `'Oswald', sans-serif` }}>
                EVENT BRIEF
              </p>
              {ctx.shouldShowVenue && <p className="font-bold">{ctx.venueName}</p>}
              {ctx.shouldShowAddress && <p className="opacity-85">{fullAddress}</p>}
              {ctx.shouldShowTime && <p className="opacity-85">{ctx.weddingTime}</p>}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between text-[9px]" style={{ fontFamily: `'Courier Prime', monospace`, color: typography.footer.color }}>
          <span className="truncate">{visibility.showFamilyNames && ctx.familyNames ? ctx.familyNames : 'Official Announcement'}</span>
          <span className="shrink-0 font-bold uppercase">{labels.footerNote || 'Invite to follow'}</span>
        </div>
      </div>
    );
  }

  // ---------------- PASSPORT ----------------
  if (comp === 'passport') {
    return (
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-between px-9 py-10 text-center">
        <div className="space-y-1">
          <p className="text-[9px] uppercase tracking-[0.34em]" style={{ color: accent, fontFamily: `'Space Mono', monospace` }}>
            {layout.editionLabel || 'REPUBLIC OF LOVE'}
          </p>
          <p style={textCss(typography.heading)} data-testid="std-heading">
            {labels.headingText || 'WEDDING PASSPORT'}
          </p>
        </div>

        <div className="flex flex-col items-center gap-4">
          <PassportEmblemSvg color={accent} />
          <div className="space-y-1" data-testid="std-couple-names">
            <p style={{ ...textCss(typography.coupleNames), letterSpacing: '0.12em' }}>
              {groomDisplay}
            </p>
            <p style={{ color: accent, fontFamily: `'Cormorant Garamond', serif`, fontSize: '20px', fontStyle: 'italic' }}>
              {sep}
            </p>
            <p style={{ ...textCss(typography.coupleNames), letterSpacing: '0.12em' }}>
              {brideDisplay}
            </p>
          </div>
          {photo?.visible && photo.imageUrl && (
            <PhotoFrame photo={photo} accent={accent} width={112} height={112} />
          )}
          <div className="mt-1 grid w-full max-w-[270px] grid-cols-2 gap-3 border-y py-3 text-left" style={{ borderColor: `${accent}55` }}>
            <div>
              <p className="text-[7.5px] uppercase tracking-[0.2em] opacity-70" style={{ color: accent, fontFamily: `'Space Mono', monospace` }}>
                DEPARTURE DATE
              </p>
              <p className="mt-0.5 text-[11px] font-bold" style={{ color: typography.coupleNames.color, fontFamily: `'Space Mono', monospace` }}>
                {dateParts ? `${dateParts.dayNumber} ${dateParts.monthShort.toUpperCase()} ${dateParts.year}` : 'TBD'}
              </p>
            </div>
            <div>
              <p className="text-[7.5px] uppercase tracking-[0.2em] opacity-70" style={{ color: accent, fontFamily: `'Space Mono', monospace` }}>
                DESTINATION
              </p>
              <p className="mt-0.5 truncate text-[11px] font-bold" style={{ color: typography.coupleNames.color, fontFamily: `'Space Mono', monospace` }}>
                {(ctx.venueName || cityCode).toUpperCase()}
              </p>
            </div>
          </div>
          {visibility.showMessage && ctx.message && (
            <p className="max-w-[260px] text-[10.5px] leading-relaxed opacity-85" style={{ color: typography.message.color, fontFamily: `'Space Mono', monospace` }}>
              {ctx.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          {ctx.shouldShowAddress && (
            <p className="text-[9px] uppercase tracking-[0.18em] opacity-80" style={{ color: typography.venue.color, fontFamily: `'Space Mono', monospace` }}>
              {fullAddress}
            </p>
          )}
          <p className="text-[8.5px] tracking-[0.22em] opacity-65" style={{ color: accent, fontFamily: `'Space Mono', monospace` }}>
            {`P<LOVE${initials.replace(/[^A-Z]/g, '')}<<${dateParts?.year || '2027'}<<<<<<<<`}
          </p>
        </div>
      </div>
    );
  }

  // ---------------- BOARDING PASS ----------------
  if (comp === 'boarding-pass') {
    return (
      <div className="relative z-10 flex h-full w-full items-center justify-center p-5">
        <div className="flex h-full w-full flex-col overflow-hidden rounded-2xl border shadow-lg" style={{ backgroundColor: surface, borderColor: `${accent}30` }}>
          {/* Airline Header Bar */}
          <div className="flex items-center justify-between px-5 py-3.5 text-white" style={{ backgroundColor: accent }}>
            <div className="flex items-center gap-2">
              <Plane className="h-4 w-4" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ fontFamily: `'Space Mono', monospace` }}>
                {labels.headingText || 'LOVE AIRLINES'}
              </span>
            </div>
            <span className="text-[9px] opacity-85" style={{ fontFamily: `'Space Mono', monospace` }}>
              {layout.editionLabel || 'FLIGHT 2027'}
            </span>
          </div>

          {/* Route Strip */}
          <div className="flex items-center justify-between border-b border-dashed px-6 py-5" style={{ borderColor: `${accent}45` }}>
            <div>
              <p className="text-[8px] uppercase tracking-[0.2em] text-slate-400" style={{ fontFamily: `'Space Mono', monospace` }}>FROM</p>
              <p className="font-bold leading-none" style={{ fontSize: '30px', color: typography.coupleNames.color, fontFamily: `'Oswald', sans-serif` }}>
                {ctx.groomCode}
              </p>
              <p className="mt-1 text-[9px] text-slate-500">Single Life</p>
            </div>
            <div className="flex flex-1 flex-col items-center px-3">
              <Plane className="h-5 w-5" style={{ color: decorations.wreathAccentColor }} />
              <div className="mt-1 h-px w-full border-t border-dashed border-slate-300" />
              <p className="mt-1 text-[8px] uppercase tracking-[0.16em]" style={{ color: decorations.wreathAccentColor, fontFamily: `'Space Mono', monospace` }}>
                NON-STOP
              </p>
            </div>
            <div className="text-right">
              <p className="text-[8px] uppercase tracking-[0.2em] text-slate-400" style={{ fontFamily: `'Space Mono', monospace` }}>TO</p>
              <p className="font-bold leading-none" style={{ fontSize: '30px', color: typography.coupleNames.color, fontFamily: `'Oswald', sans-serif` }}>
                {cityCode}
              </p>
              <p className="mt-1 text-[9px] text-slate-500">Forever</p>
            </div>
          </div>

          {/* Passenger & Flight Info */}
          <div className="flex flex-1 flex-col justify-between px-6 py-5">
            <div className="space-y-4">
              <div data-testid="std-couple-names">
                <p className="text-[8px] uppercase tracking-[0.22em] text-slate-400" style={{ fontFamily: `'Space Mono', monospace` }}>
                  PASSENGERS OF HONOR
                </p>
                <p style={{ ...textCss(typography.coupleNames), textAlign: 'left', marginTop: '4px' }}>
                  {groomDisplay} {sep} {brideDisplay}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-3.5">
                <div>
                  <p className="text-[8px] uppercase tracking-[0.2em] text-slate-400" style={{ fontFamily: `'Space Mono', monospace` }}>BOARDING DATE</p>
                  <p className="mt-0.5 text-[13px] font-bold" style={{ color: accent, fontFamily: `'Space Mono', monospace` }}>
                    {dateParts ? `${dateParts.dayNumber} ${dateParts.monthShort.toUpperCase()} ${dateParts.year}` : 'TBD'}
                  </p>
                </div>
                <div>
                  <p className="text-[8px] uppercase tracking-[0.2em] text-slate-400" style={{ fontFamily: `'Space Mono', monospace` }}>TIME / GATE</p>
                  <p className="mt-0.5 text-[12px] font-bold text-slate-700" style={{ fontFamily: `'Space Mono', monospace` }}>
                    {ctx.shouldShowTime ? ctx.weddingTime : 'SAVE DATE'}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-[8px] uppercase tracking-[0.2em] text-slate-400" style={{ fontFamily: `'Space Mono', monospace` }}>TERMINAL / VENUE</p>
                  <p className="mt-0.5 text-[12px] font-semibold text-slate-800">
                    {[ctx.venueName, fullAddress].filter(Boolean).join(' · ') || 'Details coming soon'}
                  </p>
                </div>
              </div>

              {visibility.showMessage && ctx.message && (
                <p className="text-[11px] leading-relaxed" style={{ color: typography.message.color }}>
                  {ctx.message}
                </p>
              )}
            </div>

            {/* Ticket Stub Footer with Barcode */}
            <div className="mt-4 flex items-center justify-between border-t border-dashed pt-4" style={{ borderColor: `${accent}40` }}>
              <Barcode color={accent} height={28} />
              <div className="text-right">
                <p className="text-[8px] font-bold uppercase tracking-[0.18em]" style={{ color: accent, fontFamily: `'Space Mono', monospace` }}>
                  SEAT: ALWAYS
                </p>
                <p className="text-[8.5px] text-slate-500">{labels.footerNote || 'Invite follows'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- CALENDAR GRID ----------------
  if (comp === 'calendar-grid') {
    const cal = buildSaveTheDateMonthCalendar(dateParts?.isoDate);
    const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    return (
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-between px-9 py-10 text-center">
        <div className="space-y-1">
          {visibility.showHeading && (
            <p style={textCss(typography.heading)} data-testid="std-heading">
              {labels.headingText || 'Circle the Date'}
            </p>
          )}
          {visibility.showIntro && ctx.introMessage && (
            <p className="text-[11px] italic opacity-80" style={{ color: typography.message.color, fontFamily: `'Cormorant Garamond', serif` }}>
              {ctx.introMessage}
            </p>
          )}
        </div>

        <div className="space-y-1" data-testid="std-couple-names">
          <p style={{ ...textCss(typography.coupleNames), lineHeight: 1.05 }}>
            {groomDisplay} <span style={{ color: accent, fontStyle: 'italic' }}>{sep}</span> {brideDisplay}
          </p>
        </div>

        {/* Live Month Calendar Widget */}
        <div className="w-full max-w-[300px] rounded-2xl border bg-white/80 p-4 shadow-sm" style={{ borderColor: `${accent}35` }} data-testid="std-date">
          <div className="mb-3 flex items-baseline justify-between border-b pb-2" style={{ borderColor: `${accent}25` }}>
            <span className="font-serif text-[20px] font-semibold tracking-[0.04em]" style={{ color: typography.coupleNames.color }}>
              {cal.monthLong}
            </span>
            <span className="text-[12px] font-semibold tracking-[0.2em]" style={{ color: accent, fontFamily: `'Montserrat', sans-serif` }}>
              {cal.year}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-y-1.5 text-center">
            {weekdays.map((w, i) => (
              <span key={i} className="text-[9px] font-bold uppercase tracking-wider opacity-50" style={{ color: typography.venue.color }}>
                {w}
              </span>
            ))}
            {cal.cells.map((day, idx) => {
              const isWeddingDay = day === cal.selectedDay;
              return (
                <div key={idx} className="relative flex h-7 items-center justify-center">
                  {day ? (
                    <span
                      className="relative z-10 text-[11px]"
                      style={{
                        fontWeight: isWeddingDay ? 700 : 400,
                        color: isWeddingDay ? '#FFFFFF' : typography.coupleNames.color,
                        fontFamily: `'Plus Jakarta Sans', sans-serif`,
                      }}
                    >
                      {day}
                    </span>
                  ) : null}
                  {isWeddingDay && (
                    <Heart
                      className="absolute h-7 w-7"
                      style={{ color: accent, fill: accent }}
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-1">
          {ctx.shouldShowTime && <p style={textCss(typography.venue)}>{ctx.weddingTime}</p>}
          {ctx.shouldShowVenue && <p style={{ ...textCss(typography.venue), fontWeight: 700 }}>{ctx.venueName}</p>}
          {ctx.shouldShowAddress && <p className="text-[10px] opacity-80" style={{ color: typography.venue.color }}>{fullAddress}</p>}
          {visibility.showFamilyNames && ctx.familyNames && <p className="pt-1" style={textCss(typography.footer)}>{ctx.familyNames}</p>}
        </div>
      </div>
    );
  }

  // ---------------- POLAROID SNAPSHOT ----------------
  if (comp === 'polaroid') {
    return (
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center p-7">
        <p className="mb-3 text-[9.5px] uppercase tracking-[0.28em]" style={{ color: typography.heading.color, fontFamily: `'Courier Prime', monospace` }} data-testid="std-heading">
          {labels.headingText || 'SNAPSHOT OF FOREVER'}
        </p>

        {/* Taped Polaroid Frame */}
        <div className="relative w-full max-w-[304px] -rotate-[1.5deg] rounded-sm bg-white p-3.5 pb-7 shadow-xl ring-1 ring-black/5">
          {/* Washi tape top */}
          <div className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 rotate-[2deg] bg-[#E8DEC8]/85 shadow-sm" aria-hidden="true" />

          {photo?.visible && photo.imageUrl ? (
            <PhotoFrame photo={{ ...photo, frameShape: 'rect' }} accent={accent} width={276} height={252} />
          ) : (
            <div className="flex h-[240px] w-full flex-col items-center justify-center rounded-[2px]" style={{ background: `linear-gradient(155deg, ${config.background.color}, ${accent}38)` }}>
              <span className="font-serif text-[52px] tracking-[0.1em] opacity-30" style={{ color: accent }}>
                {initials}
              </span>
              <p className="mt-1 text-[10px] uppercase tracking-[0.24em] opacity-75" style={{ color: typography.coupleNames.color, fontFamily: `'Courier Prime', monospace` }}>
                {dateParts ? `${dateParts.dayNumber} · ${dateParts.monthShort.toUpperCase()} · ${dateParts.year}` : 'COMING SOON'}
              </p>
            </div>
          )}

          <div className="mt-4 text-center" data-testid="std-couple-names">
            <p style={{ ...textCss(typography.coupleNames), lineHeight: 1.05 }}>
              {groomDisplay} {sep} {brideDisplay}
            </p>
            {visibility.showIntro && ctx.introMessage && (
              <p className="mt-1 text-[10px] opacity-75" style={{ color: typography.message.color, fontFamily: `'Courier Prime', monospace` }}>
                {ctx.introMessage}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 space-y-1 text-center">
          <p className="text-[12px] font-bold tracking-[0.16em]" style={{ color: typography.date.color, fontFamily: `'Courier Prime', monospace` }} data-testid="std-date">
            {dateParts ? dateParts.fullDisplay.toUpperCase() : 'SAVE THE DATE'}
          </p>
          {ctx.shouldShowVenue && (
            <p className="text-[10.5px]" style={{ color: typography.venue.color, fontFamily: `'Courier Prime', monospace` }}>
              {ctx.venueName}{fullAddress ? ` — ${fullAddress}` : ''}
            </p>
          )}
          <p className="text-[9.5px] opacity-70" style={{ color: typography.footer.color, fontFamily: `'Courier Prime', monospace` }}>
            {labels.footerNote || 'Formal invitation to follow'}
          </p>
        </div>
      </div>
    );
  }

  // ---------------- MAGAZINE COVER ----------------
  if (comp === 'magazine-cover') {
    return (
      <div className="relative z-10 flex h-full w-full flex-col justify-between p-6 text-white">
        {photo?.visible && photo.imageUrl && (
          <img
            src={photo.imageUrl}
            alt="Magazine cover"
            className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover opacity-65"
            style={{ objectPosition: `${photo.posX}% ${photo.posY}%` }}
            draggable={false}
          />
        )}
        <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/15 to-black/75" />

        {/* Masthead */}
        <div className="text-center">
          <p className="text-[8.5px] uppercase tracking-[0.34em] text-white/80" style={{ fontFamily: `'Montserrat', sans-serif` }}>
            {layout.editionLabel || 'THE WEDDING ISSUE · 2027'}
          </p>
          <h2 className="mt-0.5 font-serif text-[74px] font-bold leading-[0.82] tracking-[0.06em]" style={{ fontFamily: `'Bodoni Moda', serif`, color: typography.heading.color }} data-testid="std-heading">
            {labels.headingText || 'VOWS'}
          </h2>
        </div>

        {/* Cover Lines */}
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-3">
            <div>
              <p className="text-[8px] font-semibold uppercase tracking-[0.26em]" style={{ color: decorations.wreathAccentColor }}>
                COVER STORY
              </p>
              <p style={{ ...textCss(typography.coupleNames), textAlign: 'left', lineHeight: 1.0 }} data-testid="std-couple-names">
                {groomDisplay}
                <br />
                <span style={{ fontStyle: 'italic', fontWeight: 400, color: decorations.wreathAccentColor }}>{sep}</span> {brideDisplay}
              </p>
            </div>
            {visibility.showMessage && ctx.message && (
              <p className="max-w-[230px] text-[10.5px] leading-snug text-white/85" style={{ fontFamily: `'Montserrat', sans-serif` }}>
                {ctx.message}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="text-[9px] font-bold uppercase tracking-[0.24em]" style={{ color: decorations.wreathAccentColor }}>
              SAVE THE DATE
            </p>
            <p style={{ ...textCss(typography.date), textAlign: 'right', lineHeight: 1.05 }} data-testid="std-date">
              {dateParts ? `${dateParts.dayNumber}.${dateParts.monthShort.toUpperCase()}` : 'TBD'}
            </p>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-white/80">
              {dateParts?.year || '2027'}
            </p>
          </div>
        </div>

        {/* Bottom strip with Barcode */}
        <div className="flex items-end justify-between border-t border-white/25 pt-3">
          <div className="space-y-0.5 text-[9.5px] uppercase tracking-[0.16em] text-white/85" style={{ fontFamily: `'Montserrat', sans-serif` }}>
            {ctx.shouldShowVenue && <p className="font-bold">{ctx.venueName}</p>}
            {ctx.shouldShowAddress && <p className="opacity-80">{fullAddress}</p>}
          </div>
          <div className="rounded bg-white p-1">
            <Barcode color="#111111" height={18} />
          </div>
        </div>
      </div>
    );
  }

  // ---------------- CINEMATIC POSTER ----------------
  if (comp === 'cinematic-poster') {
    return (
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-between px-8 py-9 text-center">
        <div className="space-y-2">
          <p className="text-[9px] font-bold uppercase tracking-[0.38em]" style={{ color: accent, fontFamily: `'Oswald', sans-serif` }} data-testid="std-heading">
            {labels.headingText || 'COMING SOON'}
          </p>
          <div className="flex items-center justify-center gap-3">
            <LaurelSvg color={accent} side="left" />
            <div className="text-center">
              <p className="text-[8px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
                {layout.editionLabel || 'OFFICIAL SELECTION'}
              </p>
              <p className="text-[9px] uppercase tracking-[0.18em] text-white/80">
                {dateParts ? dateParts.year : '2027'}
              </p>
            </div>
            <LaurelSvg color={accent} side="right" />
          </div>
        </div>

        <div className="flex flex-col items-center gap-3">
          {photo?.visible && photo.imageUrl && (
            <PhotoFrame photo={photo} accent={accent} width={190} height={175} />
          )}
          {visibility.showIntro && ctx.introMessage && (
            <p className="text-[9.5px] uppercase tracking-[0.32em] opacity-80" style={{ color: accent, fontFamily: `'Oswald', sans-serif` }}>
              {ctx.introMessage}
            </p>
          )}
          <div data-testid="std-couple-names">
            <p style={{ ...textCss(typography.coupleNames), lineHeight: 0.98, letterSpacing: '0.08em' }}>
              {groomDisplay}
            </p>
            <p className="my-1 text-[16px] italic" style={{ color: accent, fontFamily: `'Cormorant Garamond', serif` }}>
              {sep}
            </p>
            <p style={{ ...textCss(typography.coupleNames), lineHeight: 0.98, letterSpacing: '0.08em' }}>
              {brideDisplay}
            </p>
          </div>
          {visibility.showMessage && ctx.message && (
            <p className="max-w-[260px] text-[10.5px] tracking-[0.06em] opacity-85" style={{ color: typography.message.color, fontFamily: `'Montserrat', sans-serif` }}>
              {ctx.message}
            </p>
          )}
        </div>

        {/* Movie billing block */}
        <div className="w-full space-y-2 border-t pt-3" style={{ borderColor: `${accent}45` }}>
          <p style={textCss(typography.date)} data-testid="std-date">
            {dateParts ? `${dateParts.monthLong.toUpperCase()} ${dateParts.dayNumber}, ${dateParts.year}` : 'PREMIERING 2027'}
          </p>
          <p className="text-[8px] uppercase leading-[1.6] tracking-[0.2em] opacity-70" style={{ color: typography.venue.color, fontFamily: `'Oswald', sans-serif` }}>
            {ctx.shouldShowVenue ? `LIVE AT ${ctx.venueName.toUpperCase()}` : ''}
            {fullAddress ? ` · ${fullAddress.toUpperCase()}` : ''}
          </p>
          <p className="text-[8px] uppercase tracking-[0.28em]" style={{ color: accent }}>
            {visibility.showFamilyNames && ctx.familyNames ? ctx.familyNames : labels.footerNote || 'A Lifetime Production'}
          </p>
        </div>
      </div>
    );
  }

  // ---------------- VINTAGE POSTCARD ----------------
  if (comp === 'vintage-postcard') {
    return (
      <div className="relative z-10 flex h-full w-full flex-col justify-between p-5">
        <div className="std-airmail-stripe h-2.5 w-full rounded-t" aria-hidden="true" />
        <div className="flex flex-1 flex-col justify-between border-x border-b bg-[#FBF4E4]/95 p-5" style={{ borderColor: `${accent}55` }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.24em]" style={{ color: decorations.wreathAccentColor, fontFamily: `'Space Mono', monospace` }} data-testid="std-heading">
                {labels.headingText || 'PAR AVION · AIR MAIL'}
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.2em] opacity-75" style={{ color: accent, fontFamily: `'Courier Prime', monospace` }}>
                {layout.editionLabel || 'GREETINGS FROM'} {cityCode}
              </p>
            </div>
            {/* Postage Stamp */}
            <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center border-2 border-dashed bg-white/80 text-center" style={{ borderColor: accent }}>
              <span className="font-serif text-[16px] font-bold" style={{ color: accent }}>{initials}</span>
              <span className="text-[7px] font-bold uppercase tracking-wider" style={{ color: decorations.wreathAccentColor }}>
                {dateParts?.year || '2027'}
              </span>
            </div>
          </div>

          <div className="my-4 text-center" data-testid="std-couple-names">
            <p style={{ ...textCss(typography.coupleNames), lineHeight: 1.05 }}>
              {groomDisplay} <span style={{ color: decorations.wreathAccentColor }}>{sep}</span> {brideDisplay}
            </p>
            <p className="mt-2 text-[11px] leading-relaxed" style={{ color: typography.message.color, fontFamily: `'Courier Prime', monospace` }}>
              {visibility.showMessage && ctx.message ? ctx.message : 'Save the date and join our celebration!'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t pt-3 text-left" style={{ borderColor: `${accent}45` }}>
            <div className="border-r pr-3" style={{ borderColor: `${accent}35` }}>
              <p className="text-[8px] font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>WHEN</p>
              <p className="mt-0.5 text-[11px] font-bold" style={{ color: typography.date.color, fontFamily: `'Courier Prime', monospace` }} data-testid="std-date">
                {dateParts ? `${dateParts.dayNumber} ${dateParts.monthShort} ${dateParts.year}` : 'TBD'}
              </p>
              {ctx.shouldShowTime && <p className="text-[9.5px] opacity-80">{ctx.weddingTime}</p>}
            </div>
            <div className="space-y-1">
              <p className="text-[8px] font-bold uppercase tracking-[0.18em]" style={{ color: decorations.wreathAccentColor }}>WHERE</p>
              {ctx.shouldShowVenue && <p className="border-b border-dotted border-black/25 pb-0.5 text-[10.5px] font-bold">{ctx.venueName}</p>}
              {ctx.shouldShowAddress && <p className="border-b border-dotted border-black/25 pb-0.5 text-[9.5px] opacity-80">{fullAddress}</p>}
            </div>
          </div>
        </div>
        <div className="std-airmail-stripe h-2.5 w-full rounded-b" aria-hidden="true" />
      </div>
    );
  }

  // ---------------- MODERN COLLAGE ----------------
  if (comp === 'modern-collage') {
    const c2 = decorations.wreathAccentColor;
    return (
      <div className="relative z-10 grid h-full w-full grid-cols-12 grid-rows-12 gap-2.5 p-5">
        <div className="col-span-7 row-span-5 flex flex-col justify-between rounded-t-[90px] rounded-b-lg p-5 text-white shadow-sm" style={{ backgroundColor: accent }}>
          <p className="text-center text-[8.5px] font-bold uppercase tracking-[0.28em] opacity-90" data-testid="std-heading">
            {labels.headingText || 'SAVE · THE · DATE'}
          </p>
          <p className="text-center font-serif text-[32px] leading-none">
            {initials}
          </p>
          <p className="text-center text-[9px] opacity-85">{dateParts?.year || '2027'}</p>
        </div>

        <div className="col-span-5 row-span-5 flex flex-col items-center justify-center rounded-2xl p-4 text-center text-white shadow-sm" style={{ backgroundColor: c2 }} data-testid="std-date">
          <p className="text-[10px] uppercase tracking-[0.24em] opacity-85">{dateParts?.monthShort || 'FEB'}</p>
          <p className="font-serif text-[46px] leading-none">{dateParts?.dayNumber || '14'}</p>
          <p className="mt-1 text-[9px] uppercase tracking-[0.2em] opacity-85">{dateParts?.dayOfWeekShort || 'SUN'}</p>
        </div>

        <div className="col-span-12 row-span-4 flex flex-col items-center justify-center rounded-2xl border bg-white/95 px-5 text-center shadow-sm" style={{ borderColor: `${accent}28` }} data-testid="std-couple-names">
          {visibility.showIntro && ctx.introMessage && (
            <p className="text-[9px] uppercase tracking-[0.24em]" style={{ color: accent }}>{ctx.introMessage}</p>
          )}
          <p style={{ ...textCss(typography.coupleNames), marginTop: '4px', lineHeight: 1.05 }}>
            {groomDisplay} <span style={{ color: accent, fontStyle: 'italic' }}>{sep}</span> {brideDisplay}
          </p>
          {visibility.showMessage && ctx.message && (
            <p className="mt-1.5 max-w-[300px] text-[10.5px] leading-snug opacity-80" style={{ color: typography.message.color }}>
              {ctx.message}
            </p>
          )}
        </div>

        <div className="col-span-12 row-span-3 flex flex-col items-center justify-center rounded-2xl px-4 text-center" style={{ backgroundColor: `${accent}18` }}>
          {ctx.shouldShowVenue && <p style={{ ...textCss(typography.venue), fontWeight: 700 }}>{ctx.venueName}</p>}
          {ctx.shouldShowAddress && <p className="text-[10px] opacity-80" style={{ color: typography.venue.color }}>{fullAddress}</p>}
          {ctx.shouldShowTime && <p className="mt-0.5 text-[9.5px] font-semibold" style={{ color: c2 }}>{ctx.weddingTime}</p>}
        </div>
      </div>
    );
  }

  // ---------------- EDITORIAL SPLIT (Asymmetric left) ----------------
  if (comp === 'editorial-split') {
    return (
      <div className="relative z-10 flex h-full w-full flex-col justify-between px-10 py-11 text-left">
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: `${accent}45` }}>
          <p style={textCss(typography.heading)} data-testid="std-heading">
            {labels.headingText || 'Save the Date'}
          </p>
          <span className="text-[8.5px] uppercase tracking-[0.24em] opacity-70" style={{ color: typography.heading.color }}>
            {layout.editionLabel || dateParts?.year || '2027'}
          </span>
        </div>

        <div className="my-auto flex flex-col gap-5 border-l-2 pl-6" style={{ borderColor: accent }}>
          {visibility.showIntro && ctx.introMessage && (
            <p className="text-[11px] uppercase tracking-[0.2em] opacity-75" style={{ color: typography.message.color }}>
              {ctx.introMessage}
            </p>
          )}
          <div data-testid="std-couple-names">
            <p style={{ ...textCss(typography.coupleNames), textAlign: 'left', lineHeight: 1.0 }}>
              {groomDisplay}
            </p>
            <p className="my-1 text-[18px] italic" style={{ color: couple.separatorColor, fontFamily: `'Cormorant Garamond', serif` }}>
              {sep}
            </p>
            <p style={{ ...textCss(typography.coupleNames), textAlign: 'left', lineHeight: 1.0 }}>
              {brideDisplay}
            </p>
          </div>
          {visibility.showMessage && ctx.message && (
            <p className="max-w-[270px]" style={{ ...textCss(typography.message), textAlign: 'left' }}>
              {ctx.message}
            </p>
          )}
          <div className="pt-2" data-testid="std-date">
            <p style={{ ...textCss(typography.date), textAlign: 'left' }}>
              {dateParts ? `${dateParts.dayNumber} · ${dateParts.monthLong.toUpperCase()} · ${dateParts.year}` : 'Select Date'}
            </p>
            {dateParts && visibility.showDayOfWeek && (
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.26em] opacity-75" style={{ color: typography.heading.color }}>
                {dateParts.dayOfWeek}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1 border-t pt-3" style={{ borderColor: `${accent}35` }}>
          {ctx.shouldShowTime && <p style={{ ...textCss(typography.venue), textAlign: 'left' }}>{ctx.weddingTime}</p>}
          {ctx.shouldShowVenue && <p style={{ ...textCss(typography.venue), textAlign: 'left', fontWeight: 700 }}>{ctx.venueName}</p>}
          {ctx.shouldShowAddress && <p className="text-[10px] opacity-80" style={{ color: typography.venue.color }}>{fullAddress}</p>}
          {visibility.showFamilyNames && ctx.familyNames && <p className="pt-1" style={{ ...textCss(typography.footer), textAlign: 'left' }}>{ctx.familyNames}</p>}
        </div>
      </div>
    );
  }

  // ---------------- TEMPLE GOPURAM ----------------
  if (comp === 'temple-gopuram') {
    return (
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-between px-8 py-8 text-center">
        <div className="w-full space-y-1">
          <TempleGopuramSvg color={accent} accentColor={decorations.wreathAccentColor} />
          <p className="pt-1" style={textCss(typography.heading)} data-testid="std-heading">
            {labels.headingText || 'Mangal Vivah'}
          </p>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          {visibility.showIntro && ctx.introMessage && (
            <p className="text-[11px] italic" style={{ color: typography.message.color, fontFamily: `'Cormorant Garamond', serif` }}>
              {ctx.introMessage}
            </p>
          )}
          <div data-testid="std-couple-names">
            <p style={{ ...textCss(typography.coupleNames), lineHeight: 1.05 }}>{groomDisplay}</p>
            <p className="my-0.5 text-[20px] italic" style={{ color: decorations.wreathAccentColor, fontFamily: `'Cormorant Garamond', serif` }}>{sep}</p>
            <p style={{ ...textCss(typography.coupleNames), lineHeight: 1.05 }}>{brideDisplay}</p>
          </div>
          {visibility.showMessage && ctx.message && (
            <p className="max-w-[270px]" style={textCss(typography.message)}>{ctx.message}</p>
          )}
        </div>

        <div className="w-full space-y-2 border-t pt-3" style={{ borderColor: `${decorations.wreathAccentColor}65` }}>
          <p style={textCss(typography.date)} data-testid="std-date">
            {dateParts ? `${dateParts.dayNumber} ${dateParts.monthLong} ${dateParts.year}` : 'Select Date'}
          </p>
          {ctx.shouldShowTime && <p style={textCss(typography.venue)}>{labels.timePrefix ? `${labels.timePrefix}: ` : ''}{ctx.weddingTime}</p>}
          {ctx.shouldShowVenue && <p style={{ ...textCss(typography.venue), fontWeight: 700 }}>{ctx.venueName}</p>}
          {ctx.shouldShowAddress && <p className="text-[10px] opacity-85" style={{ color: typography.venue.color }}>{fullAddress}</p>}
          {visibility.showFamilyNames && ctx.familyNames && <p className="pt-1" style={textCss(typography.footer)}>{ctx.familyNames}</p>}
        </div>
      </div>
    );
  }

  // ---------------- PALACE WINDOW ----------------
  if (comp === 'palace-window') {
    return (
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-between px-9 pt-10 pb-0 text-center">
        <div className="space-y-1">
          <p style={textCss(typography.heading)} data-testid="std-heading">{labels.headingText || 'Save the Date'}</p>
          {visibility.showIntro && ctx.introMessage && (
            <p className="text-[11px] italic opacity-90" style={{ color: typography.message.color, fontFamily: `'Cormorant Garamond', serif` }}>{ctx.introMessage}</p>
          )}
        </div>

        <div className="relative flex w-full flex-1 flex-col items-center justify-center">
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-85">
            <div className="h-[290px] w-[290px]">
              <WreathArtwork styleKind={decorations.wreathStyle} color={decorations.wreathColor} accentColor={decorations.wreathAccentColor} />
            </div>
          </div>
          <div className="relative z-10 space-y-1" data-testid="std-couple-names">
            <p style={textCss(typography.coupleNames)}>{groomDisplay}</p>
            <p className="text-[22px] italic" style={{ color: accent, fontFamily: `'Cormorant Garamond', serif` }}>{sep}</p>
            <p style={textCss(typography.coupleNames)}>{brideDisplay}</p>
          </div>
        </div>

        <div className="w-full space-y-1.5 pb-1">
          <p style={textCss(typography.date)} data-testid="std-date">
            {dateParts ? `${dateParts.dayNumber} · ${dateParts.monthShort.toUpperCase()} · ${dateParts.year}` : 'Select Date'}
          </p>
          {ctx.shouldShowVenue && <p style={{ ...textCss(typography.venue), fontWeight: 700 }}>{ctx.venueName}</p>}
          {ctx.shouldShowAddress && <p className="text-[9.5px] opacity-85" style={{ color: typography.venue.color }}>{fullAddress}</p>}
        </div>
        <div className="-mx-9 w-[calc(100%+72px)]">
          <PalaceSkylineSvg color={accent} accentColor={accent} />
        </div>
      </div>
    );
  }

  // ---------------- COUPLE SILHOUETTE ----------------
  if (comp === 'couple-silhouette') {
    return (
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-between px-8 py-10 text-center">
        <div className="space-y-1">
          <p style={textCss(typography.heading)} data-testid="std-heading">{labels.headingText || 'Save the Date'}</p>
          {visibility.showIntro && ctx.introMessage && (
            <p className="text-[11px] italic opacity-90" style={{ color: typography.message.color }}>{ctx.introMessage}</p>
          )}
        </div>

        <div className="h-[175px] w-[220px]">
          {photo?.visible && photo.imageUrl ? (
            <PhotoFrame photo={{ ...photo, frameShape: 'arch' }} accent={accent} width={220} height={175} />
          ) : (
            <CoupleSilhouetteSvg color={accent} accentColor={decorations.wreathAccentColor} />
          )}
        </div>

        <div className="space-y-2" data-testid="std-couple-names">
          <p style={{ ...textCss(typography.coupleNames), lineHeight: 1.05 }}>
            {groomDisplay} <span style={{ color: accent, fontStyle: 'italic' }}>{sep}</span> {brideDisplay}
          </p>
          {visibility.showMessage && ctx.message && (
            <p className="mx-auto max-w-[270px]" style={textCss(typography.message)}>{ctx.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <p style={textCss(typography.date)} data-testid="std-date">
            {dateParts ? `${dateParts.dayNumber} ${dateParts.monthLong} ${dateParts.year}` : 'Select Date'}
          </p>
          {ctx.shouldShowVenue && <p style={{ ...textCss(typography.venue), fontWeight: 700 }}>{ctx.venueName}</p>}
          {ctx.shouldShowAddress && <p className="text-[10px] opacity-85" style={{ color: typography.venue.color }}>{fullAddress}</p>}
        </div>
      </div>
    );
  }

  // ---------------- SUNSET HORIZON ----------------
  if (comp === 'sunset-horizon') {
    return (
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-between pt-12 text-center">
        <div className="space-y-2 px-8">
          <p style={textCss(typography.heading)} data-testid="std-heading">{labels.headingText || 'Save the Date'}</p>
          <div data-testid="std-couple-names">
            <p style={{ ...textCss(typography.coupleNames), lineHeight: 1.05 }}>{groomDisplay}</p>
            <p className="text-[20px] italic" style={{ color: accent, fontFamily: `'Cormorant Garamond', serif` }}>{sep}</p>
            <p style={{ ...textCss(typography.coupleNames), lineHeight: 1.05 }}>{brideDisplay}</p>
          </div>
          {visibility.showMessage && ctx.message && (
            <p className="mx-auto max-w-[270px] pt-2" style={textCss(typography.message)}>{ctx.message}</p>
          )}
        </div>

        <div className="w-full space-y-1.5 px-8 pt-2">
          <p style={textCss(typography.date)} data-testid="std-date">
            {dateParts ? `${dateParts.dayNumber} · ${dateParts.monthShort.toUpperCase()} · ${dateParts.year}` : 'Select Date'}
          </p>
          {ctx.shouldShowVenue && <p style={{ ...textCss(typography.venue), fontWeight: 700 }}>{ctx.venueName}</p>}
          {ctx.shouldShowAddress && <p className="text-[10px] opacity-85" style={{ color: typography.venue.color }}>{fullAddress}</p>}
        </div>

        <div className="w-full">
          <SunsetHorizonSvg color={accent} accentColor={decorations.wreathAccentColor} />
        </div>
      </div>
    );
  }

  // ---------------- STORYBOOK COVER ----------------
  if (comp === 'storybook-cover') {
    return (
      <div className="relative z-10 flex h-full w-full">
        {/* Book spine strip */}
        <div className="h-full w-5 shrink-0 border-r" style={{ backgroundColor: `${accent}35`, borderColor: `${accent}65` }} aria-hidden="true" />
        <div className="flex flex-1 flex-col items-center justify-between px-8 py-11 text-center">
          <div className="space-y-1">
            <p className="text-[8.5px] uppercase tracking-[0.3em] opacity-80" style={{ color: accent }}>
              {layout.editionLabel || 'VOLUME I'}
            </p>
            <p style={textCss(typography.heading)} data-testid="std-heading">
              {labels.headingText || 'Once Upon a Time'}
            </p>
          </div>

          <div className="space-y-3" data-testid="std-couple-names">
            <div className="mx-auto h-px w-16" style={{ backgroundColor: accent }} />
            <p style={{ ...textCss(typography.coupleNames), lineHeight: 1.08 }}>
              {groomDisplay}
              <br />
              <span style={{ color: accent, fontSize: '24px', fontStyle: 'italic' }}>{sep}</span>
              <br />
              {brideDisplay}
            </p>
            <div className="mx-auto h-px w-16" style={{ backgroundColor: accent }} />
            {visibility.showMessage && ctx.message && (
              <p className="mx-auto max-w-[235px]" style={textCss(typography.message)}>{ctx.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <p style={textCss(typography.date)} data-testid="std-date">
              {dateParts ? `${dateParts.monthLong} ${dateParts.dayNumber}, ${dateParts.year}` : 'Coming Soon'}
            </p>
            {ctx.shouldShowVenue && <p style={{ ...textCss(typography.venue), fontWeight: 700 }}>{ctx.venueName}</p>}
            {ctx.shouldShowAddress && <p className="text-[9.5px] opacity-80" style={{ color: typography.venue.color }}>{fullAddress}</p>}
            {visibility.showFamilyNames && ctx.familyNames && <p className="pt-1" style={textCss(typography.footer)}>{ctx.familyNames}</p>}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- LUXURY MARBLE BEVEL CARD ----------------
  if (comp === 'luxury-marble') {
    return (
      <div className="relative z-10 flex h-full w-full items-center justify-center p-9">
        <div
          className="flex h-full w-full flex-col items-center justify-between border-2 px-7 py-10 text-center shadow-lg"
          style={{ backgroundColor: `${surface}F2`, borderColor: accent }}
        >
          <p style={textCss(typography.heading)} data-testid="std-heading">{labels.headingText || 'Save the Date'}</p>
          <div className="space-y-2" data-testid="std-couple-names">
            <p style={textCss(typography.coupleNames)}>{groomDisplay}</p>
            <p className="text-[20px] italic" style={{ color: accent, fontFamily: `'Cormorant Garamond', serif` }}>{sep}</p>
            <p style={textCss(typography.coupleNames)}>{brideDisplay}</p>
            {visibility.showMessage && ctx.message && (
              <p className="mx-auto max-w-[240px] pt-2" style={textCss(typography.message)}>{ctx.message}</p>
            )}
          </div>
          <div className="w-full space-y-1.5 border-t pt-4" style={{ borderColor: `${accent}55` }}>
            <p style={textCss(typography.date)} data-testid="std-date">
              {dateParts ? `${dateParts.dayNumber} · ${dateParts.monthShort.toUpperCase()} · ${dateParts.year}` : 'TBD'}
            </p>
            {ctx.shouldShowVenue && <p style={{ ...textCss(typography.venue), fontWeight: 700 }}>{ctx.venueName}</p>}
            {ctx.shouldShowAddress && <p className="text-[9.5px] opacity-80" style={{ color: typography.venue.color }}>{fullAddress}</p>}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- MINIMAL MONOGRAM (Oversized watermark initials) ----------------
  if (comp === 'minimal-monogram') {
    return (
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-between px-10 py-12 text-center">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="font-serif text-[190px] leading-none opacity-[0.06]" style={{ color: typography.coupleNames.color, fontFamily: `'Italiana', serif` }}>
            {initials.replace(/\s+/g, '')}
          </span>
        </div>

        <p style={textCss(typography.heading)} data-testid="std-heading">{labels.headingText || 'Save the Date'}</p>

        <div className="relative z-10 space-y-2" data-testid="std-couple-names">
          {visibility.showIntro && ctx.introMessage && (
            <p className="text-[10.5px] uppercase tracking-[0.26em] opacity-70" style={{ color: typography.message.color }}>{ctx.introMessage}</p>
          )}
          <p style={textCss(typography.coupleNames)}>{groomDisplay}</p>
          <p className="text-[18px] italic" style={{ color: accent, fontFamily: `'Cormorant Garamond', serif` }}>{sep}</p>
          <p style={textCss(typography.coupleNames)}>{brideDisplay}</p>
        </div>

        <div className="relative z-10 space-y-2">
          <p style={textCss(typography.date)} data-testid="std-date">
            {dateParts ? `${dateParts.dayNumber} . ${dateParts.monthShort.toUpperCase()} . ${dateParts.year}` : 'TBD'}
          </p>
          {ctx.shouldShowVenue && <p style={{ ...textCss(typography.venue), fontWeight: 700 }}>{ctx.venueName}</p>}
          {ctx.shouldShowAddress && <p className="text-[9.5px] opacity-80" style={{ color: typography.venue.color }}>{fullAddress}</p>}
          {visibility.showFamilyNames && ctx.familyNames && <p className="pt-1" style={textCss(typography.footer)}>{ctx.familyNames}</p>}
        </div>
      </div>
    );
  }

  return null;
}

export const SPECIAL_COMPOSITIONS = new Set<string>([
  'newspaper',
  'passport',
  'boarding-pass',
  'calendar-grid',
  'polaroid',
  'magazine-cover',
  'cinematic-poster',
  'vintage-postcard',
  'modern-collage',
  'editorial-split',
  'temple-gopuram',
  'palace-window',
  'couple-silhouette',
  'sunset-horizon',
  'storybook-cover',
  'luxury-marble',
  'minimal-monogram',
]);
