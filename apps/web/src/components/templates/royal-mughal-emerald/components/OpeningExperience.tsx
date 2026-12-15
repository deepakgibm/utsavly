'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useInvitationMusic } from '@/components/guest/BackgroundMusicProvider';
import { PetalBurst } from './MughalOrnaments';

export function OpeningExperience({
  coupleFirst,
  coupleSecond,
  displayCoupleNames,
  monogram,
  householdName,
  eventDateLabel,
  cityLabel,
  headline,
  showHouseholdWelcome = true,
  enablePetals = true,
  compact = false,
  onOpen,
}: {
  coupleFirst: string;
  coupleSecond?: string | null;
  displayCoupleNames?: string;
  monogram: string;
  householdName?: string;
  eventDateLabel: string;
  cityLabel?: string | null;
  headline: string;
  showHouseholdWelcome?: boolean;
  enablePetals?: boolean;
  compact?: boolean;
  onOpen: () => void;
}) {
  const [opening, setOpening] = useState(false);
  const [burstCount, setBurstCount] = useState(0);
  const timerRef = useRef<number | null>(null);
  const { triggerStartFromInteraction } = useInvitationMusic();

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerOpen = () => {
    if (opening) return;
    triggerStartFromInteraction();
    setOpening(true);
    setBurstCount((c) => c + 1);
    const delay =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        ? 120
        : 680;
    timerRef.current = window.setTimeout(() => {
      onOpen();
    }, delay);
  };

  const fullCoupleTitle =
    displayCoupleNames || (coupleSecond ? `${coupleFirst} & ${coupleSecond}` : coupleFirst);

  return (
    <section
      aria-label="Royal Invitation Box Opening"
      className={`rme-opening-stage ${compact ? 'rme-opening-stage--compact' : ''}`}
    >
      <PetalBurst triggerKey={burstCount} enabled={enablePetals} />

      {showHouseholdWelcome && householdName && (
        <div
          className="mb-5 rounded-full border px-4 py-1.5 text-center text-xs font-medium tracking-wider"
          style={{
            borderColor: 'rgba(244, 218, 147, 0.5)',
            backgroundColor: 'rgba(4, 44, 36, 0.78)',
            color: '#f4da93',
          }}
        >
          Warmly reserved for <span className="font-semibold text-white">{householdName}</span>
        </div>
      )}

      <p
        className="mb-5 text-center text-xs font-semibold uppercase tracking-[0.28em]"
        style={{ color: '#f3d999' }}
      >
        Shubh Aamantran
      </p>

      <button
        type="button"
        onClick={triggerOpen}
        data-opened={opening ? 'true' : 'false'}
        data-testid="royal-emerald-box-open-btn"
        className="rme-box-btn"
      >
        <div className="rme-box-inner-frame">
          <div className="rme-wax-seal" aria-hidden="true">
            <span className="rme-serif text-xl font-bold tracking-wider">{monogram}</span>
          </div>

          <h2 className="rme-serif text-2xl font-semibold tracking-wide text-white sm:text-3xl">
            {fullCoupleTitle}
          </h2>

          <p className="max-w-xs text-xs leading-relaxed text-emerald-50/90">{headline}</p>

          <div
            className="mt-1 inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide"
            style={{
              borderColor: 'rgba(243, 217, 153, 0.65)',
              backgroundColor: 'rgba(255, 253, 248, 0.1)',
              color: '#f3d999',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{opening ? 'Opening invitation…' : 'Tap the box to open'}</span>
          </div>
        </div>
      </button>

      <div className="mt-5 flex flex-col items-center gap-2 text-center">
        <p className="text-xs tracking-wide text-emerald-100/85">
          {eventDateLabel}
          {cityLabel ? ` • ${cityLabel}` : ''}
        </p>

        <button
          type="button"
          onClick={onOpen}
          className="mt-1 min-h-[40px] rounded-full px-4 py-1.5 text-xs font-medium text-emerald-100 underline decoration-amber-300/60 underline-offset-4 transition-colors hover:text-white"
        >
          Skip intro
        </button>
      </div>
    </section>
  );
}
