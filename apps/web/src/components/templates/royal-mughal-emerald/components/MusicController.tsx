'use client';

import React from 'react';
import { Music, Volume2, VolumeX } from 'lucide-react';
import { ROYAL_MUGHAL_EMERALD_PALETTE } from '../config/royalMughalEmeraldConfig';

export function MusicController({
  isPlaying,
  onToggle,
}: {
  isPlaying: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={isPlaying}
        aria-label={
          isPlaying
            ? 'Music On • Mute ambient celebration music'
            : 'Play Music — ambient celebration music'
        }
        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
        style={{
          backgroundColor: ROYAL_MUGHAL_EMERALD_PALETTE.emerald,
          borderColor: ROYAL_MUGHAL_EMERALD_PALETTE.goldBright,
          color: '#fffdf8',
        }}
      >
        {isPlaying ? (
          <>
            <Volume2 className="h-4 w-4" style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldBright }} aria-hidden="true" />
            <span>Music On • Mute</span>
          </>
        ) : (
          <>
            <VolumeX className="h-4 w-4" style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldBright }} aria-hidden="true" />
            <span className="inline-flex items-center gap-1">
              <Music className="h-3.5 w-3.5" aria-hidden="true" /> Play Music
            </span>
          </>
        )}
      </button>
    </div>
  );
}
