'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import {
  BackgroundMusicConfig,
  DEFAULT_BACKGROUND_MUSIC_CONFIG,
  normalizeBackgroundMusicConfig,
  resolveBackgroundMusicPlaybackUrl,
} from '@utsavly/shared';

interface InvitationMusicContextValue {
  enabled: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  isBlocked: boolean;
  hasError: boolean;
  trackTitle: string | null;
  triggerStartFromInteraction: () => void;
  togglePlay: () => void;
  toggleMute: () => void;
  stop: () => void;
}

const NOOP_CONTEXT: InvitationMusicContextValue = {
  enabled: false,
  isPlaying: false,
  isMuted: false,
  isBlocked: false,
  hasError: false,
  trackTitle: null,
  triggerStartFromInteraction: () => {},
  togglePlay: () => {},
  toggleMute: () => {},
  stop: () => {},
};

const InvitationMusicContext = createContext<InvitationMusicContextValue>(NOOP_CONTEXT);

export function useInvitationMusic(): InvitationMusicContextValue {
  return useContext(InvitationMusicContext);
}

export function BackgroundMusicProvider({
  eventKey,
  musicConfig,
  primaryColor = '#5C1124',
  accentColor = '#C99846',
  surfaceColor = '#FFFDF8',
  hideControl = false,
  autoAttemptStart = false,
  children,
}: {
  eventKey: string;
  musicConfig?: Partial<BackgroundMusicConfig> | Record<string, unknown> | null;
  primaryColor?: string;
  accentColor?: string;
  surfaceColor?: string;
  hideControl?: boolean;
  autoAttemptStart?: boolean;
  children: React.ReactNode;
}) {
  const normalized = useMemo(
    () => normalizeBackgroundMusicConfig(musicConfig || DEFAULT_BACKGROUND_MUSIC_CONFIG),
    [musicConfig],
  );
  const resolvedUrl = useMemo(
    () => resolveBackgroundMusicPlaybackUrl(normalized),
    [normalized],
  );
  const isEnabled = Boolean(normalized.musicEnabled && resolvedUrl);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [hasError, setHasError] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const userPausedRef = useRef(false);
  const isMutedRef = useRef(false);
  const targetVolumeFraction = Math.min(1, Math.max(0, normalized.musicVolume / 100));

  const sessionPrefKey = `hamara_utsav_music_pref_${eventKey}`;

  const cancelFade = useCallback(() => {
    if (fadeRafRef.current !== null) {
      window.cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
  }, []);

  const persistSessionPref = useCallback(
    (paused: boolean, muted: boolean) => {
      try {
        window.sessionStorage.setItem(
          sessionPrefKey,
          JSON.stringify({ paused, muted }),
        );
      } catch {
        // Ignore storage restrictions
      }
    },
    [sessionPrefKey],
  );

  // Restore pause/mute preference for current invitation session without leaking across events
  useEffect(() => {
    userPausedRef.current = false;
    isMutedRef.current = false;
    setIsMuted(false);
    setIsBlocked(false);
    setHasError(false);
    try {
      const raw = window.sessionStorage.getItem(sessionPrefKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { paused?: boolean; muted?: boolean };
        userPausedRef.current = Boolean(parsed.paused);
        isMutedRef.current = Boolean(parsed.muted);
        setIsMuted(Boolean(parsed.muted));
      }
    } catch {
      // Ignore storage access errors
    }
  }, [sessionPrefKey]);

  // Manage persistent HTMLAudioElement lifecycle strictly keyed to eventKey + resolvedUrl
  useEffect(() => {
    cancelFade();
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      } catch {
        // Ignore teardown issues
      }
      audioRef.current = null;
    }
    setIsPlaying(false);
    setHasError(false);
    setIsBlocked(false);

    if (typeof window === 'undefined' || !isEnabled || !resolvedUrl) {
      return;
    }

    const audio = new Audio();
    audio.preload = 'none';
    audio.loop = normalized.musicLoop;
    audio.muted = isMutedRef.current;
    audio.volume = isMutedRef.current ? 0 : targetVolumeFraction;
    audio.src = resolvedUrl;

    const handleEnded = () => {
      cancelFade();
      setIsPlaying(false);
    };
    const handlePause = () => {
      setIsPlaying(false);
    };
    const handlePlay = () => {
      setIsPlaying(true);
      setIsBlocked(false);
      setHasError(false);
    };
    const handleError = () => {
      cancelFade();
      setIsPlaying(false);
      setHasError(true);
    };

    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('error', handleError);
    audioRef.current = audio;

    return () => {
      cancelFade();
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('error', handleError);
      try {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      } catch {
        // Ignore cleanup errors
      }
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
    };
  }, [eventKey, isEnabled, resolvedUrl, normalized.musicLoop, cancelFade]);

  // Keep live loop & volume synced smoothly without restarting playback
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.loop = normalized.musicLoop;
    audio.muted = isMuted;
    if (fadeRafRef.current === null) {
      try {
        audio.volume = isMuted ? 0 : targetVolumeFraction;
      } catch {
        // Ignore read-only volume environments (e.g. mobile iOS Safari)
      }
    }
  }, [normalized.musicLoop, isMuted, targetVolumeFraction]);

  const startFadeIn = useCallback(
    (audio: HTMLAudioElement, destVolume: number) => {
      cancelFade();
      if (!normalized.musicFadeIn || isMutedRef.current || destVolume <= 0.02) {
        try {
          audio.volume = isMutedRef.current ? 0 : destVolume;
        } catch {
          // Ignore mobile hardware volume restriction
        }
        return;
      }
      try {
        audio.volume = 0.02;
      } catch {
        return;
      }
      const startTime = performance.now();
      const durationMs = 1800;
      const step = (now: number) => {
        if (audioRef.current !== audio || audio.paused) {
          fadeRafRef.current = null;
          return;
        }
        const progress = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 2);
        const nextVol = isMutedRef.current ? 0 : Math.min(1, Math.max(0.02, destVolume * eased));
        try {
          audio.volume = nextVol;
        } catch {
          fadeRafRef.current = null;
          return;
        }
        if (progress < 1) {
          fadeRafRef.current = window.requestAnimationFrame(step);
        } else {
          fadeRafRef.current = null;
        }
      };
      fadeRafRef.current = window.requestAnimationFrame(step);
    },
    [cancelFade, normalized.musicFadeIn],
  );

  const playSynchronously = useCallback(
    (fromManualToggle: boolean) => {
      const audio = audioRef.current;
      if (!audio || !isEnabled || hasError) return;
      if (!fromManualToggle && userPausedRef.current) return;
      if (!audio.paused) return;

      if (fromManualToggle) {
        userPausedRef.current = false;
        persistSessionPref(false, isMutedRef.current);
      }

      audio.loop = normalized.musicLoop;
      audio.muted = isMutedRef.current;
      if (normalized.musicFadeIn && !isMutedRef.current) {
        try {
          audio.volume = 0.02;
        } catch {}
      } else {
        try {
          audio.volume = isMutedRef.current ? 0 : targetVolumeFraction;
        } catch {}
      }

      try {
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              setIsPlaying(true);
              setIsBlocked(false);
              if (normalized.musicFadeIn) {
                startFadeIn(audio, targetVolumeFraction);
              }
            })
            .catch(() => {
              setIsPlaying(false);
              setIsBlocked(true);
            });
        } else {
          setIsPlaying(true);
          if (normalized.musicFadeIn) {
            startFadeIn(audio, targetVolumeFraction);
          }
        }
      } catch {
        setIsPlaying(false);
        setIsBlocked(true);
      }
    },
    [
      hasError,
      isEnabled,
      normalized.musicFadeIn,
      normalized.musicLoop,
      persistSessionPref,
      startFadeIn,
      targetVolumeFraction,
    ],
  );

  // If the invitation has no envelope gate (already open on arrival), mark blocked if autoplay disallowed
  useEffect(() => {
    if (!autoAttemptStart || !isEnabled || hideControl) return;
    if (userPausedRef.current) return;
    const audio = audioRef.current;
    if (!audio || !audio.paused) return;
    // Do NOT force noisy autoplay; only attempt gently if user already interacted or show Play button cleanly.
    setIsBlocked(true);
  }, [autoAttemptStart, isEnabled, hideControl]);

  const triggerStartFromInteraction = useCallback(() => {
    playSynchronously(false);
  }, [playSynchronously]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !isEnabled) return;
    if (!audio.paused) {
      cancelFade();
      audio.pause();
      userPausedRef.current = true;
      persistSessionPref(true, isMutedRef.current);
      setIsPlaying(false);
    } else {
      playSynchronously(true);
    }
  }, [cancelFade, isEnabled, persistSessionPref, playSynchronously]);

  const toggleMute = useCallback(() => {
    const nextMuted = !isMutedRef.current;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    persistSessionPref(userPausedRef.current, nextMuted);
    const audio = audioRef.current;
    if (audio) {
      audio.muted = nextMuted;
      try {
        audio.volume = nextMuted ? 0 : targetVolumeFraction;
      } catch {}
    }
  }, [persistSessionPref, targetVolumeFraction]);

  const stop = useCallback(() => {
    cancelFade();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch {}
    }
    setIsPlaying(false);
  }, [cancelFade]);

  const value = useMemo<InvitationMusicContextValue>(
    () => ({
      enabled: isEnabled,
      isPlaying,
      isMuted,
      isBlocked,
      hasError,
      trackTitle: normalized.musicTitle,
      triggerStartFromInteraction,
      togglePlay,
      toggleMute,
      stop,
    }),
    [
      hasError,
      isBlocked,
      isEnabled,
      isMuted,
      isPlaying,
      normalized.musicTitle,
      stop,
      toggleMute,
      togglePlay,
      triggerStartFromInteraction,
    ],
  );

  const showFloatingControl = isEnabled && !hideControl && !hasError;

  return (
    <InvitationMusicContext.Provider value={value}>
      {children}

      {showFloatingControl && (
        <div
          data-testid="guest-floating-music-control"
          className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-[calc(1rem+env(safe-area-inset-right))] z-40 flex items-center gap-2 sm:bottom-6 sm:right-6"
        >
          {(isPlaying || isMuted) && (
            <button
              type="button"
              onClick={toggleMute}
              aria-pressed={isMuted}
              aria-label={isMuted ? 'Unmute background music' : 'Mute background music'}
              title={isMuted ? 'Unmute music' : 'Mute music'}
              className="flex h-10 w-10 items-center justify-center rounded-full border shadow-md backdrop-blur-md transition-all duration-200 hover:scale-105 active:scale-95"
              style={{
                backgroundColor: surfaceColor,
                borderColor: accentColor,
                color: primaryColor,
              }}
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={togglePlay}
            data-testid="guest-music-toggle-btn"
            data-playing={isPlaying ? 'true' : 'false'}
            aria-pressed={isPlaying}
            aria-label={
              isPlaying
                ? `Pause background music${normalized.musicTitle ? `: ${normalized.musicTitle}` : ''}`
                : `Play background music${normalized.musicTitle ? `: ${normalized.musicTitle}` : ''}`
            }
            title={
              isPlaying
                ? `Pause${normalized.musicTitle ? ` (${normalized.musicTitle})` : ''}`
                : isBlocked
                  ? 'Tap to play invitation music'
                  : `Play${normalized.musicTitle ? ` (${normalized.musicTitle})` : ''}`
            }
            className="relative flex h-11 w-11 items-center justify-center rounded-full border shadow-lg transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              backgroundColor: primaryColor,
              borderColor: accentColor,
              color: '#FFFDF8',
            }}
          >
            {isPlaying && !isMuted && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 animate-ping rounded-full opacity-25"
                style={{ backgroundColor: accentColor }}
              />
            )}
            {isPlaying ? (
              <Pause className="relative h-4 w-4" aria-hidden="true" />
            ) : isBlocked ? (
              <Play className="relative h-4 w-4 translate-x-0.5" aria-hidden="true" />
            ) : (
              <Music className="relative h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </InvitationMusicContext.Provider>
  );
}
