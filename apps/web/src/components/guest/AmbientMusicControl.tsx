'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';

// Serene temple-bell pentatonic notes (D, F#, A, B, D5, A, F#, E)
const TEMPLE_CHIME_NOTES = [293.66, 369.99, 440.0, 493.88, 587.33, 440.0, 369.99, 329.63];
// Celebratory wedding shehnai-inspired D-major motif
const SHEHNAI_NOTES = [329.63, 369.99, 440.0, 493.88, 587.33, 493.88, 440.0, 369.99];

export interface AmbientAudioOptions {
  preset?: 'temple-chime' | 'shehnai-chime' | 'custom';
  trackUrl?: string;
  volume?: number;
}

export function useAmbientCelebrationAudio(options: AmbientAudioOptions = {}) {
  const { preset = 'temple-chime', trackUrl = '', volume = 70 } = options;
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentVolume, setCurrentVolume] = useState<number>(() =>
    Math.min(100, Math.max(0, volume)),
  );

  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const noteIdxRef = useRef(0);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const effectiveGain = isMuted ? 0 : Math.min(1, Math.max(0, currentVolume / 100));

  useEffect(() => {
    setCurrentVolume(Math.min(100, Math.max(0, volume)));
  }, [volume]);

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.volume = effectiveGain;
      audioElRef.current.muted = isMuted;
    }
  }, [effectiveGain, isMuted]);

  const stopSynth = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (ctxRef.current && ctxRef.current.state !== 'closed') {
      void ctxRef.current.suspend().catch(() => {});
    }
  }, []);

  const stop = useCallback(() => {
    stopSynth();
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    setIsPlaying(false);
  }, [stopSynth]);

  const playNote = useCallback(
    (ctx: AudioContext, freq: number, volFraction: number, motif: 'temple-chime' | 'shehnai-chime') => {
      if (volFraction <= 0) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      harmonic.type = motif === 'shehnai-chime' ? 'triangle' : 'sine';
      harmonic.frequency.setValueAtTime(motif === 'shehnai-chime' ? freq * 1.5 : freq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(motif === 'shehnai-chime' ? 1200 : 1400, now);

      const peakGain = 0.045 * volFraction;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peakGain), now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);

      osc.connect(filter);
      harmonic.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 2.2);
      harmonic.stop(now + 2.2);
    },
    [],
  );

  const startSynth = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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

    const motif = preset === 'shehnai-chime' ? 'shehnai-chime' : 'temple-chime';
    const notes = motif === 'shehnai-chime' ? SHEHNAI_NOTES : TEMPLE_CHIME_NOTES;

    noteIdxRef.current = 0;
    playNote(ctx, notes[0], effectiveGain, motif);
    noteIdxRef.current = 1;

    timerRef.current = window.setInterval(() => {
      if (!ctxRef.current || ctxRef.current.state !== 'running') return;
      const freq = notes[noteIdxRef.current % notes.length];
      noteIdxRef.current += 1;
      const vol = isMuted ? 0 : Math.min(1, Math.max(0, currentVolume / 100));
      playNote(ctxRef.current, freq, vol, motif);
    }, 1550);
  }, [currentVolume, effectiveGain, isMuted, playNote, preset]);

  const start = useCallback(async () => {
    if (typeof window === 'undefined') return;

    const cleanUrl = trackUrl.trim();
    if (cleanUrl && (preset === 'custom' || cleanUrl.length > 0)) {
      try {
        stopSynth();
        if (!audioElRef.current || audioElRef.current.src !== new URL(cleanUrl, window.location.origin).href) {
          if (audioElRef.current) {
            audioElRef.current.pause();
          }
          const el = new Audio(cleanUrl);
          el.loop = true;
          el.volume = effectiveGain;
          el.muted = isMuted;
          audioElRef.current = el;
        }
        await audioElRef.current.play();
        setIsPlaying(true);
        return;
      } catch {
        // Fallback smoothly to gentle built-in chimes if custom audio fails or is blocked
      }
    }

    await startSynth();
    setIsPlaying(true);
  }, [effectiveGain, isMuted, preset, startSynth, stopSynth, trackUrl]);

  const toggle = useCallback(() => {
    if (isPlaying) {
      stop();
    } else {
      void start();
    }
  }, [isPlaying, start, stop]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      if (ctxRef.current && ctxRef.current.state !== 'closed') {
        void ctxRef.current.close().catch(() => {});
      }
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
    };
  }, []);

  return {
    isPlaying,
    isMuted,
    volume: currentVolume,
    setVolume: setCurrentVolume,
    toggleMute,
    start,
    stop,
    toggle,
  };
}

export function AmbientMusicControl({
  isPlaying,
  isMuted = false,
  volume,
  onToggle,
  onToggleMute,
  onVolumeChange,
  trackTitle,
  primaryColor,
  accentColor,
  showExtendedControls = false,
}: {
  isPlaying: boolean;
  isMuted?: boolean;
  volume?: number;
  onToggle: () => void;
  onToggleMute?: () => void;
  onVolumeChange?: (next: number) => void;
  trackTitle?: string;
  primaryColor: string;
  accentColor: string;
  showExtendedControls?: boolean;
}) {
  return (
    <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2 sm:bottom-6 sm:right-6">
      {showExtendedControls && isPlaying && onToggleMute && (
        <div
          className="hidden items-center gap-2 rounded-full border px-3 py-1.5 shadow-lg sm:inline-flex"
          style={{
            backgroundColor: '#FFFDF8',
            borderColor: accentColor,
            color: primaryColor,
          }}
        >
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute background music' : 'Mute background music'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/5"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          {typeof volume === 'number' && onVolumeChange && (
            <input
              type="range"
              min={0}
              max={100}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Music volume"
              className="h-1.5 w-16 cursor-pointer accent-amber-700"
            />
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onToggle}
        aria-pressed={isPlaying}
        aria-label={
          isPlaying
            ? showExtendedControls
              ? `Pause Music${trackTitle ? ` — ${trackTitle}` : ''}`
              : 'Music On • Mute ambient celebration music'
            : `Play Music${trackTitle ? ` — ${trackTitle}` : ''}`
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
            {showExtendedControls ? (
              <Pause className="h-4 w-4" style={{ color: accentColor }} />
            ) : (
              <Volume2 className="h-4 w-4 animate-pulse" style={{ color: accentColor }} />
            )}
            <span>{showExtendedControls ? 'Pause Music' : 'Music On • Mute'}</span>
          </>
        ) : (
          <>
            {showExtendedControls ? (
              <Play className="h-4 w-4" style={{ color: accentColor }} />
            ) : (
              <VolumeX className="h-4 w-4" style={{ color: accentColor }} />
            )}
            <span className="inline-flex items-center gap-1">
              <Music className="h-3.5 w-3.5" /> Play Music
            </span>
          </>
        )}
      </button>
    </div>
  );
}
