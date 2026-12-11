'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Music, Volume2, VolumeX } from 'lucide-react';

// Warm D-major pentatonic celebratory chime sequence (frequencies in Hz)
const MELODY_NOTES = [293.66, 369.99, 440.0, 587.33, 440.0, 369.99, 329.63, 440.0];

export function useAmbientCelebrationAudio() {
  const [isPlaying, setIsPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const noteIdxRef = useRef(0);

  const stop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (ctxRef.current && ctxRef.current.state !== 'closed') {
      void ctxRef.current.suspend().catch(() => {});
    }
    setIsPlaying(false);
  }, []);

  const playNote = useCallback((ctx: AudioContext, freq: number) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 1.5, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

    osc.connect(filter);
    harmonic.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 2.0);
    harmonic.stop(now + 2.0);
  }, []);

  const start = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
    }

    noteIdxRef.current = 0;
    playNote(ctx, MELODY_NOTES[0]);
    noteIdxRef.current = 1;

    timerRef.current = window.setInterval(() => {
      if (!ctxRef.current || ctxRef.current.state !== 'running') return;
      const freq = MELODY_NOTES[noteIdxRef.current % MELODY_NOTES.length];
      noteIdxRef.current += 1;
      playNote(ctxRef.current, freq);
    }, 1450);

    setIsPlaying(true);
  }, [playNote]);

  const toggle = useCallback(() => {
    if (isPlaying) {
      stop();
    } else {
      void start();
    }
  }, [isPlaying, start, stop]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      if (ctxRef.current && ctxRef.current.state !== 'closed') {
        void ctxRef.current.close().catch(() => {});
      }
    };
  }, []);

  return { isPlaying, start, stop, toggle };
}

export function AmbientMusicControl({
  isPlaying,
  onToggle,
  primaryColor,
  accentColor,
}: {
  isPlaying: boolean;
  onToggle: () => void;
  primaryColor: string;
  accentColor: string;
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
          backgroundColor: primaryColor,
          borderColor: accentColor,
          color: '#FFFDF8',
        }}
      >
        {isPlaying ? (
          <>
            <Volume2 className="h-4 w-4 animate-pulse" style={{ color: accentColor }} />
            <span>Music On • Mute</span>
          </>
        ) : (
          <>
            <VolumeX className="h-4 w-4" style={{ color: accentColor }} />
            <span className="inline-flex items-center gap-1">
              <Music className="h-3.5 w-3.5" /> Play Music
            </span>
          </>
        )}
      </button>
    </div>
  );
}
