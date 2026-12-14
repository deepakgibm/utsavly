'use client';

import React from 'react';
import { EnvelopeDesignConfig } from '@utsavly/shared';
import {
  EnvelopeSelectablePart,
  LuxuryObjectPresentation,
  LuxuryOpeningExperience,
} from './LuxuryPresentationStage';

export type { EnvelopeSelectablePart };

export function EnvelopeVisualSurface({
  envelope,
  coupleNames,
  mainEventDate,
  timezone = 'Asia/Kolkata',
  side = 'front',
  flapOpen = false,
  selectedPart,
  onSelectPart,
  onClickOpen,
  interactiveOpen = false,
}: {
  envelope: EnvelopeDesignConfig;
  coupleNames: string;
  mainEventDate?: string | null;
  timezone?: string;
  side?: 'front' | 'back';
  flapOpen?: boolean;
  selectedPart?: EnvelopeSelectablePart | null;
  onSelectPart?: (part: EnvelopeSelectablePart) => void;
  onClickOpen?: () => void;
  interactiveOpen?: boolean;
}) {
  return (
    <LuxuryObjectPresentation
      envelope={envelope}
      coupleNames={coupleNames}
      mainEventDate={mainEventDate}
      timezone={timezone}
      side={side}
      isOpen={flapOpen}
      selectedPart={selectedPart}
      onSelectPart={onSelectPart}
      onClickOpen={onClickOpen}
      interactiveOpen={interactiveOpen}
    />
  );
}

export function EnvelopeOpeningExperience(props: {
  introKey: string;
  envelope: EnvelopeDesignConfig;
  coupleNames: string;
  mainEventDate?: string | null;
  timezone?: string;
  householdName?: string;
  forceOpened?: boolean;
  onOpened: () => void;
}) {
  return <LuxuryOpeningExperience {...props} />;
}
