'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  buildSaveTheDateCalendarLinks,
  DEFAULT_SAVE_THE_DATE_RSVP_CONFIG,
  resolveOrderedCoupleNames,
  resolveSaveTheDateDimensions,
  type SaveTheDateRsvpStatus,
} from '@utsavly/shared';
import {
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  HelpCircle,
  XCircle,
} from 'lucide-react';
import { saveTheDateApi } from '../services/saveTheDateApi';
import type { PublicSaveTheDatePayload } from '../types';
import { SaveTheDateRenderer } from './SaveTheDateRenderer';

export interface SaveTheDateGuestPresentationProps {
  card: PublicSaveTheDatePayload;
  token?: string;
  guestSlug?: string;
  /**
   * True when rendered inside Organizer "Preview as Guest".
   * Prevents live view tracking and avoids mutating database RSVPs.
   */
  previewMode?: boolean;
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function SaveTheDateGuestPresentation({
  card,
  token,
  guestSlug,
  previewMode = false,
}: SaveTheDateGuestPresentationProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const rsvpRef = useRef<HTMLElement | null>(null);
  const respondentNameRef = useRef<HTMLInputElement | null>(null);
  const [viewport, setViewport] = useState<{ stageWidth: number; height: number } | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const rsvpConfig = card.rsvpConfig || DEFAULT_SAVE_THE_DATE_RSVP_CONFIG;
  const [rsvpStatus, setRsvpStatus] = useState<SaveTheDateRsvpStatus>(
    card.earlyRsvp?.responseStatus || 'PLANNING_TO_ATTEND',
  );
  const [respondentName, setRespondentName] = useState(card.household?.householdName || '');
  const [respondentPhone, setRespondentPhone] = useState('');
  const [respondentEmail, setRespondentEmail] = useState('');
  const [adultsCount, setAdultsCount] = useState<number>(
    Math.max(1, card.earlyRsvp?.adultsCount || 2),
  );
  const [childrenCount, setChildrenCount] = useState<number>(card.earlyRsvp?.childrenCount ?? 0);
  const [expectedArrivalDate, setExpectedArrivalDate] = useState(
    card.earlyRsvp?.expectedArrivalDate ? card.earlyRsvp.expectedArrivalDate.slice(0, 10) : '',
  );
  const [guestMessage, setGuestMessage] = useState(card.earlyRsvp?.guestMessage || '');
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const a of card.earlyRsvp?.customAnswers || []) {
      map[a.questionId] = a.answer;
    }
    return map;
  });
  const [submittingRsvp, setSubmittingRsvp] = useState(false);
  const [rsvpResult, setRsvpResult] = useState<{
    message: string;
    responseStatus: SaveTheDateRsvpStatus;
    adultsCount: number;
    childrenCount: number;
  } | null>(
    card.earlyRsvp
      ? {
          message:
            card.earlyRsvp.responseStatus === 'UNABLE_TO_ATTEND'
              ? rsvpConfig.confirmDeclineMessage
              : card.earlyRsvp.responseStatus === 'TENTATIVE'
                ? rsvpConfig.confirmTentativeMessage
                : rsvpConfig.confirmAttendingMessage,
          responseStatus: card.earlyRsvp.responseStatus,
          adultsCount: card.earlyRsvp.adultsCount,
          childrenCount: card.earlyRsvp.childrenCount,
        }
      : null,
  );
  const [editingRsvp, setEditingRsvp] = useState(!card.earlyRsvp);
  const [rsvpError, setRsvpError] = useState<string | null>(null);

  useEffect(() => {
    if (previewMode || !card.slug) return;
    saveTheDateApi.trackPublicMetric(card.slug, 'view').catch(() => undefined);
  }, [card.slug, previewMode]);

  useIsomorphicLayoutEffect(() => {
    const measure = () => {
      const stageWidth =
        stageRef.current?.clientWidth ||
        (typeof window !== 'undefined' ? window.innerWidth : 420);
      const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
      const parentH = previewMode ? stageRef.current?.parentElement?.clientHeight || winH : winH;
      setViewport({ stageWidth, height: Math.min(winH, parentH) });
    };
    measure();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && stageRef.current) {
      ro = new ResizeObserver(measure);
      ro.observe(stageRef.current);
      if (previewMode && stageRef.current.parentElement) {
        ro.observe(stageRef.current.parentElement);
      }
    }
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
  }, [previewMode]);

  const ordered =
    card.orderedCoupleNames ||
    resolveOrderedCoupleNames({
      brideName: card.brideName,
      groomName: card.groomName,
      hostSide: card.hostSide,
      coupleNameOrder: card.coupleNameOrder,
    });
  const coupleTitle =
    card.groomName || card.brideName ? ordered.combined : 'Save the Date';

  const dims = resolveSaveTheDateDimensions(card.customizationConfig.layout);
  const showCalendar =
    card.customizationConfig.visibility.showAddToCalendar === true && Boolean(card.weddingDate);
  const showFormalInvite =
    Boolean(card.showFormalInviteLink) && Boolean(card.formalInvitation?.available);
  const hasSecondaryActions = showCalendar || showFormalInvite;
  const hasBelowHeroContent = Boolean(card.rsvpEnabled) || hasSecondaryActions;

  // Single responsive scale computation across mobile (<640px), tablet, and desktop
  const isMobile = (viewport?.stageWidth ?? 1024) < 640;
  const effectiveScale = useMemo(() => {
    if (!viewport) return 1;
    if (viewport.stageWidth < 640) {
      // Fill full available mobile width seamlessly without horizontal overflow or cropping
      const rawFit = viewport.stageWidth / dims.canvasWidth;
      return Math.max(0.25, Math.floor(rawFit * 10000) / 10000);
    }
    const reservedVertical =
      (card.household ? 48 : 0) + (hasBelowHeroContent ? 64 : 48) + 56;
    const maxW = Math.max(320, viewport.stageWidth - 64);
    const maxH = Math.max(380, viewport.height - reservedVertical);
    const fitScale = Math.min(maxW / dims.canvasWidth, maxH / dims.canvasHeight);
    return Number(Math.min(1.45, Math.max(0.4, fitScale)).toFixed(4));
  }, [viewport, dims.canvasWidth, dims.canvasHeight, card.household, hasBelowHeroContent]);

  const shareUrl =
    card.publishedUrl ||
    (typeof window !== 'undefined' ? window.location.href : '');

  const calendarLinks = useMemo(
    () =>
      buildSaveTheDateCalendarLinks({
        title: `Save the Date: ${coupleTitle}`,
        weddingDate: card.weddingDate,
        weddingTime: card.weddingTime,
        showTime: card.showTime,
        timezone: card.timezone,
        venueName: card.venueName,
        venueAddress: card.venueAddress,
        city: card.city,
        description: card.message,
        url: shareUrl,
      }),
    [
      coupleTitle,
      card.weddingDate,
      card.weddingTime,
      card.showTime,
      card.timezone,
      card.venueName,
      card.venueAddress,
      card.city,
      card.message,
      shareUrl,
    ],
  );

  const handleDownloadIcs = () => {
    if (!calendarLinks) return;
    const blob = new Blob([calendarLinks.icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = calendarLinks.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleScrollToRsvp = () => {
    rsvpRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleEarlyRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRsvpError(null);
    if (!card.household && !respondentName.trim()) {
      setRsvpError('Please enter your name or family name.');
      respondentNameRef.current?.focus();
      return;
    }

    if (
      !card.household &&
      rsvpStatus !== 'UNABLE_TO_ATTEND' &&
      respondentEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(respondentEmail.trim())
    ) {
      setRsvpError('Please enter a valid email address.');
      return;
    }

    const effAdults =
      rsvpStatus === 'UNABLE_TO_ATTEND'
        ? 0
        : rsvpConfig.mode === 'QUICK'
          ? 1
          : adultsCount;
    const effChildren =
      rsvpStatus === 'UNABLE_TO_ATTEND'
        ? 0
        : rsvpConfig.mode === 'QUICK'
          ? 0
          : childrenCount;

    if (previewMode || !card.slug) {
      const msg =
        rsvpStatus === 'UNABLE_TO_ATTEND'
          ? rsvpConfig.confirmDeclineMessage
          : rsvpStatus === 'TENTATIVE'
            ? rsvpConfig.confirmTentativeMessage
            : rsvpConfig.confirmAttendingMessage;
      setRsvpResult({
        message: `${msg} (Guest Preview — not saved)`,
        responseStatus: rsvpStatus,
        adultsCount: effAdults,
        childrenCount: effChildren,
      });
      setEditingRsvp(false);
      return;
    }

    setSubmittingRsvp(true);
    try {
      const res = await saveTheDateApi.submitPublicRsvp(card.slug, {
        token,
        guestSlug,
        respondentName: card.household ? undefined : respondentName.trim(),
        respondentPhone:
          rsvpStatus === 'UNABLE_TO_ATTEND' ? undefined : respondentPhone.trim() || undefined,
        respondentEmail:
          rsvpStatus === 'UNABLE_TO_ATTEND' ? undefined : respondentEmail.trim() || undefined,
        responseStatus: rsvpStatus,
        adultsCount: effAdults,
        childrenCount: effChildren,
        expectedArrivalDate:
          rsvpStatus === 'UNABLE_TO_ATTEND' ? undefined : expectedArrivalDate || undefined,
        guestMessage: guestMessage.trim() || undefined,
        customAnswers:
          rsvpStatus === 'UNABLE_TO_ATTEND'
            ? []
            : (rsvpConfig.customQuestions || []).map((q) => ({
                questionId: q.id,
                answer: customAnswers[q.id] || '',
              })),
      });
      setRsvpResult({
        message: res.confirmationMessage,
        responseStatus: res.responseStatus,
        adultsCount: res.adultsCount,
        childrenCount: res.childrenCount,
      });
      setEditingRsvp(false);
    } catch (err) {
      setRsvpError(err instanceof Error ? err.message : 'Unable to save your response.');
    } finally {
      setSubmittingRsvp(false);
    }
  };

  // Complementary backdrop harmonized with the selected invitation palette
  const cardBgPrimary = card.customizationConfig.background.color || '#F4EFE8';
  const cardBgSecondary = card.customizationConfig.background.gradientTo || '#EDE4D7';
  const accentColor = card.customizationConfig.decorations.borderColor || '#C69749';
  const headingFontFamily = `'${card.customizationConfig.typography.coupleNames.fontFamily}', Georgia, serif`;

  return (
    <div
      ref={stageRef}
      data-testid="std-guest-presentation"
      className={`flex w-full flex-col overflow-x-hidden ${
        previewMode ? 'min-h-full' : 'min-h-[100dvh]'
      }`}
      style={{
        backgroundImage: `linear-gradient(160deg, ${cardBgPrimary}1F 0%, #F4EFE8 48%, ${cardBgSecondary}24 100%)`,
        backgroundColor: '#F4EFE8',
      }}
    >
      {/* Full-Screen Invitation Viewport Section (renders the card exactly once) */}
      <section
        aria-label="Save the Date Invitation"
        className={`relative flex w-full flex-col items-center p-0 sm:px-6 sm:py-6 ${
          hasBelowHeroContent
            ? previewMode
              ? 'justify-start sm:min-h-full sm:justify-center'
              : 'justify-start sm:min-h-[100dvh] sm:justify-center'
            : 'flex-1 justify-start sm:justify-center'
        }`}
      >
        {card.household && (
          <div
            className={`z-10 text-center ${
              isMobile
                ? 'w-full border-b bg-white/90 px-4 py-2 backdrop-blur-sm'
                : 'mb-3 rounded-full border bg-white/95 px-5 py-1.5 shadow-sm'
            }`}
            style={{ borderColor: `${accentColor}55` }}
          >
            <p className="text-xs font-medium text-maroon-900">
              Warmly welcoming <span className="font-semibold">{card.household.householdName}</span>
            </p>
          </div>
        )}

        {/* Single Responsive Save the Date Card */}
        <div
          className={`std-fade-in flex max-w-full justify-center overflow-hidden ${
            isMobile
              ? 'w-full'
              : 'rounded-xl shadow-2xl ring-1 ring-black/10'
          }`}
        >
          <SaveTheDateRenderer
            data={card}
            config={card.customizationConfig}
            scale={effectiveScale}
            frameless={isMobile}
            interactiveAudio
          />
        </div>

        {/* Subtle Scroll Indicator when RSVP or guest actions follow below */}
        {hasBelowHeroContent && (
          <button
            type="button"
            onClick={handleScrollToRsvp}
            className="mt-3 mb-1 inline-flex items-center gap-1.5 rounded-full border bg-white/90 px-4 py-1.5 text-[11px] font-semibold text-maroon-900 shadow-sm transition hover:bg-white sm:mt-4 sm:mb-0"
            style={{ borderColor: `${accentColor}66` }}
          >
            <span>{card.rsvpEnabled ? 'Scroll to RSVP' : 'More Details'}</span>
            <ChevronDown className="h-3.5 w-3.5 animate-bounce text-gold-700" />
          </button>
        )}
      </section>

      {/* Secondary Guest Section directly below the full-screen invitation */}
      {hasBelowHeroContent && (
        <section
          ref={rsvpRef}
          id="std-rsvp-section"
          className="mx-auto flex w-full max-w-lg flex-col items-center gap-5 px-4 pt-3 pb-8 sm:px-6 sm:pt-6"
        >
          {hasSecondaryActions && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              {showCalendar && calendarLinks && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setCalendarOpen((v) => !v)}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full border bg-white px-5 py-2 text-xs font-semibold text-maroon-900 shadow-sm transition hover:bg-ivory-50"
                    style={{ borderColor: `${accentColor}88` }}
                  >
                    <CalendarPlus className="h-4 w-4 text-gold-700" /> Add to Calendar
                  </button>
                  {calendarOpen && (
                    <div className="absolute left-1/2 z-30 mt-2 w-52 -translate-x-1/2 rounded-xl border border-ivory-300 bg-white p-1.5 shadow-xl">
                      <a
                        href={calendarLinks.googleCalendarUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-lg px-3 py-2 text-xs font-medium text-maroon-900 hover:bg-ivory-100"
                      >
                        Google Calendar
                      </a>
                      <a
                        href={calendarLinks.outlookCalendarUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-lg px-3 py-2 text-xs font-medium text-maroon-900 hover:bg-ivory-100"
                      >
                        Outlook Web Calendar
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          handleDownloadIcs();
                          setCalendarOpen(false);
                        }}
                        className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-maroon-900 hover:bg-ivory-100"
                      >
                        Apple / Outlook (.ics)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {showFormalInvite && card.formalInvitation?.url && (
                <Link
                  href={
                    token
                      ? `${card.formalInvitation.url}?t=${encodeURIComponent(token)}`
                      : card.formalInvitation.url
                  }
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-maroon-800 px-6 py-2 text-xs font-semibold text-white shadow-md transition hover:bg-maroon-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> View Formal Wedding Invitation
                </Link>
              )}
            </div>
          )}

          {card.rsvpEnabled && (
            <div
              aria-label="Save the Date RSVP"
              className="w-full rounded-2xl border bg-[#FCF9F4] p-5 shadow-lg sm:p-6"
              style={{ borderColor: `${accentColor}77` }}
            >
              <div className="text-center">
                <div
                  aria-hidden="true"
                  className="mx-auto mb-2.5 h-px w-14 opacity-70"
                  style={{ backgroundColor: accentColor }}
                />
                <h2
                  className="text-2xl font-semibold text-maroon-900"
                  style={{ fontFamily: headingFontFamily }}
                >
                  Will you be celebrating with us?
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-600">
                  We would love to know if you are planning to join us. Please share your response
                  below. Our formal invitation will follow soon.
                </p>
              </div>

              {!card.household && !rsvpConfig.allowPublicSubmissions && !previewMode ? (
                <p className="mt-4 rounded-xl bg-ivory-100 p-3 text-center text-xs text-ink-700">
                  Responses are open through your personal family invitation link.
                </p>
              ) : rsvpResult && !editingRsvp ? (
                <div className="mt-4 space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
                  <p className="text-sm font-semibold text-emerald-900">{rsvpResult.message}</p>
                  <p className="text-xs text-emerald-800">
                    Recorded:{' '}
                    <strong>
                      {rsvpResult.responseStatus === 'PLANNING_TO_ATTEND'
                        ? 'Planning to Attend'
                        : rsvpResult.responseStatus === 'TENTATIVE'
                          ? 'Tentative'
                          : 'Unable to Attend'}
                    </strong>
                    {rsvpConfig.mode !== 'QUICK' &&
                      rsvpResult.responseStatus !== 'UNABLE_TO_ATTEND' &&
                      ` (${rsvpResult.adultsCount} Adults, ${rsvpResult.childrenCount} Children)`}
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditingRsvp(true)}
                    className="text-xs font-semibold text-maroon-800 hover:underline"
                  >
                    Update Response
                  </button>
                </div>
              ) : (
                <form onSubmit={handleEarlyRsvpSubmit} noValidate className="mt-4 space-y-3.5 text-xs">
                  {rsvpError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700"
                    >
                      {rsvpError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRsvpStatus('PLANNING_TO_ATTEND');
                        setAdultsCount((prev) => Math.max(1, prev));
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 font-semibold transition ${
                        rsvpStatus === 'PLANNING_TO_ATTEND'
                          ? 'border-maroon-800 bg-maroon-800 text-white'
                          : 'border-ivory-300 bg-white text-ink-700 hover:border-maroon-400'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" /> Planning to Attend
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRsvpStatus('TENTATIVE');
                        setAdultsCount((prev) => Math.max(1, prev));
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 font-semibold transition ${
                        rsvpStatus === 'TENTATIVE'
                          ? 'border-amber-700 bg-amber-700 text-white'
                          : 'border-ivory-300 bg-white text-ink-700 hover:border-amber-400'
                      }`}
                    >
                      <HelpCircle className="h-4 w-4 shrink-0" /> Tentative
                    </button>
                    {!rsvpConfig.hideDeclineOption && (
                      <button
                        type="button"
                        onClick={() => setRsvpStatus('UNABLE_TO_ATTEND')}
                        className={`col-span-2 flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 font-semibold transition ${
                          rsvpStatus === 'UNABLE_TO_ATTEND'
                            ? 'border-rose-700 bg-rose-700 text-white'
                            : 'border-ivory-300 bg-white text-ink-700 hover:border-rose-400'
                        }`}
                      >
                        <XCircle className="h-4 w-4 shrink-0" /> Unable to Attend
                      </button>
                    )}
                  </div>

                  {!card.household && (
                    <div className="space-y-2 rounded-xl border border-ivory-200 bg-white p-3">
                      <label className="block space-y-1">
                        <span className="font-medium text-ink-700">Your Name / Family Name *</span>
                        <input
                          ref={respondentNameRef}
                          type="text"
                          required
                          aria-required="true"
                          value={respondentName}
                          onChange={(e) => setRespondentName(e.target.value)}
                          placeholder="e.g., Verma Family"
                          className="h-9 w-full rounded-lg border border-ivory-300 bg-ivory-50/40 px-3 text-xs"
                        />
                      </label>
                      {rsvpStatus !== 'UNABLE_TO_ATTEND' && (
                        <div className="grid grid-cols-2 gap-2">
                          <label className="block space-y-1">
                            <span className="font-medium text-ink-700">Phone (optional)</span>
                            <input
                              type="tel"
                              value={respondentPhone}
                              onChange={(e) => setRespondentPhone(e.target.value)}
                              placeholder="+91 98..."
                              className="h-9 w-full rounded-lg border border-ivory-300 bg-ivory-50/40 px-2.5 text-xs"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="font-medium text-ink-700">Email (optional)</span>
                            <input
                              type="email"
                              value={respondentEmail}
                              onChange={(e) => setRespondentEmail(e.target.value)}
                              placeholder="name@example.com"
                              className="h-9 w-full rounded-lg border border-ivory-300 bg-ivory-50/40 px-2.5 text-xs"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  )}

                  {rsvpConfig.mode !== 'QUICK' && rsvpStatus !== 'UNABLE_TO_ATTEND' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="space-y-1">
                        <span className="font-medium text-ink-700">Adults</span>
                        <input
                          type="number"
                          min={1}
                          value={adultsCount}
                          onChange={(e) =>
                            setAdultsCount(Math.max(1, Number(e.target.value) || 1))
                          }
                          className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-3 text-xs"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-ink-700">Children</span>
                        <input
                          type="number"
                          min={0}
                          value={childrenCount}
                          onChange={(e) =>
                            setChildrenCount(Math.max(0, Number(e.target.value) || 0))
                          }
                          className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-3 text-xs"
                        />
                      </label>
                    </div>
                  )}

                  {rsvpConfig.collectArrivalDate && rsvpStatus !== 'UNABLE_TO_ATTEND' && (
                    <label className="block space-y-1">
                      <span className="font-medium text-ink-700">Expected Arrival Date</span>
                      <input
                        type="date"
                        value={expectedArrivalDate}
                        onChange={(e) => setExpectedArrivalDate(e.target.value)}
                        className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-3 text-xs"
                      />
                    </label>
                  )}

                  {rsvpStatus !== 'UNABLE_TO_ATTEND' &&
                    rsvpConfig.mode === 'CUSTOM' &&
                    (rsvpConfig.customQuestions || []).map((q) => (
                      <label key={q.id} className="block space-y-1">
                        <span className="font-medium text-ink-700">{q.label}</span>
                        {q.type === 'yes_no' ? (
                          <select
                            value={customAnswers[q.id] || ''}
                            onChange={(e) =>
                              setCustomAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                            }
                            className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-2.5 text-xs"
                          >
                            <option value="">Select...</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={customAnswers[q.id] || ''}
                            onChange={(e) =>
                              setCustomAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                            }
                            className="h-9 w-full rounded-lg border border-ivory-300 bg-white px-3 text-xs"
                          />
                        )}
                      </label>
                    ))}

                  {(rsvpConfig.collectMessage || rsvpStatus === 'UNABLE_TO_ATTEND') && (
                    <label className="block space-y-1">
                      <span className="font-medium text-ink-700">
                        Blessings or Personal Message (optional)
                      </span>
                      <textarea
                        rows={2}
                        value={guestMessage}
                        onChange={(e) => setGuestMessage(e.target.value)}
                        placeholder="Share your blessings or warm wishes for the couple..."
                        className="w-full rounded-lg border border-ivory-300 bg-white p-2.5 text-xs"
                      />
                    </label>
                  )}

                  <button
                    type="submit"
                    disabled={submittingRsvp}
                    className="w-full rounded-xl bg-maroon-800 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-maroon-700 disabled:opacity-60"
                  >
                    {submittingRsvp ? 'Submitting...' : 'Submit RSVP'}
                  </button>
                </form>
              )}
            </div>
          )}
        </section>
      )}

      <footer className="py-4 text-center">
        <p className="text-[11px] text-ink-500">
          Powered by{' '}
          <Link href="/" className="font-semibold text-maroon-800 hover:underline">
            Hamara Utsav
          </Link>
        </p>
      </footer>
    </div>
  );
}
