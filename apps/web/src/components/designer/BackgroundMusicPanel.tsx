'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  Library,
  Music,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  BackgroundMusicConfig,
  BackgroundMusicSource,
  DEFAULT_BACKGROUND_MUSIC_CONFIG,
  findMusicLibraryTrack,
  getActiveMusicLibraryTracks,
  MUSIC_LIBRARY_CATEGORIES,
  MusicLibraryCategory,
  normalizeBackgroundMusicConfig,
  validateExternalAudioUrlFormat,
} from '@utsavly/shared';
import { Button, Card, Input } from '@/components/ui';
import { apiFetch, getStoredTokens } from '@/lib/api';

const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
]);
const ALLOWED_AUDIO_EXT_RE = /\.(mp3|m4a|aac|ogg|wav)$/i;
const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB

function resolveApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
  if (
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1' &&
    configured.includes('localhost')
  ) {
    return '/api/v1';
  }
  return configured;
}

function formatDuration(sec?: number | null): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.round(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function uploadAudioWithProgress(
  url: string,
  formData: FormData,
  accessToken: string | null,
  onProgress: (pct: number) => void,
): Promise<{ id: string; publicUrl: string; mimeType: string; sizeBytes: number }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    if (accessToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    }
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          reject(new Error('Unexpected upload response format'));
        }
      } else {
        try {
          const parsed = JSON.parse(xhr.responseText);
          reject(new Error(parsed.message || 'Audio upload failed'));
        } catch {
          reject(new Error(`Audio upload failed (${xhr.status})`));
        }
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading audio'));
    xhr.send(formData);
  });
}

async function probeAudioDuration(audioUrl: string): Promise<number | null> {
  if (typeof window === 'undefined') return null;
  return new Promise((resolve) => {
    const el = new Audio();
    el.preload = 'metadata';
    const cleanup = () => {
      el.removeAttribute('src');
      el.load();
    };
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(null);
    }, 5000);
    el.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(el.duration) && el.duration > 0 ? Math.round(el.duration) : null;
      cleanup();
      resolve(dur);
    };
    el.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(null);
    };
    el.src = audioUrl;
  });
}

export function BackgroundMusicPanel({
  eventId,
  value,
  onChange,
  compact = false,
}: {
  eventId: string;
  value: BackgroundMusicConfig;
  onChange: (next: BackgroundMusicConfig) => void;
  compact?: boolean;
}) {
  const cfg = normalizeBackgroundMusicConfig(value);

  const [selectedSourceTab, setSelectedSourceTab] = useState<BackgroundMusicSource>(cfg.musicSource);
  const [selectedCategory, setSelectedCategory] = useState<MusicLibraryCategory | 'ALL'>('ALL');
  const [externalUrlInput, setExternalUrlInput] = useState(
    cfg.musicSource === 'external' ? cfg.musicUrl || '' : '',
  );
  const [rightsConfirmed, setRightsConfirmed] = useState(Boolean(cfg.musicRightsConfirmed));

  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [validatingExternal, setValidatingExternal] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localStatus, setLocalStatus] = useState<string | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [previewCurrentTime, setPreviewCurrentTime] = useState(0);
  const [previewDuration, setPreviewDuration] = useState(0);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSelectedSourceTab(cfg.musicSource);
    if (cfg.musicSource === 'external' && cfg.musicUrl) {
      setExternalUrlInput(cfg.musicUrl);
    }
    setRightsConfirmed(Boolean(cfg.musicRightsConfirmed));
  }, [cfg.musicSource, cfg.musicUrl, cfg.musicRightsConfirmed]);

  const stopPreview = () => {
    if (previewAudioRef.current) {
      try {
        previewAudioRef.current.pause();
        previewAudioRef.current.removeAttribute('src');
        previewAudioRef.current.load();
      } catch {}
      previewAudioRef.current = null;
    }
    setPreviewUrl(null);
    setPreviewPlaying(false);
    setPreviewCurrentTime(0);
    setPreviewDuration(0);
  };

  // Automatically stop preview audio when leaving/unmounting Designer
  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        try {
          previewAudioRef.current.pause();
          previewAudioRef.current.removeAttribute('src');
          previewAudioRef.current.load();
        } catch {}
        previewAudioRef.current = null;
      }
    };
  }, []);

  // Sync live volume slider to active preview audio
  useEffect(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.volume = Math.min(1, Math.max(0, cfg.musicVolume / 100));
    }
  }, [cfg.musicVolume]);

  const togglePreview = (url: string | null) => {
    if (!url) return;
    setLocalError(null);
    if (previewUrl === url && previewAudioRef.current) {
      if (previewPlaying) {
        previewAudioRef.current.pause();
        setPreviewPlaying(false);
      } else {
        previewAudioRef.current.volume = Math.min(1, Math.max(0, cfg.musicVolume / 100));
        void previewAudioRef.current
          .play()
          .then(() => setPreviewPlaying(true))
          .catch(() => setLocalError('Preview playback failed. Check audio file compatibility.'));
      }
      return;
    }

    stopPreview();
    const audio = new Audio();
    audio.volume = Math.min(1, Math.max(0, cfg.musicVolume / 100));
    audio.loop = false;
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration)) setPreviewDuration(audio.duration);
    };
    audio.ontimeupdate = () => {
      setPreviewCurrentTime(audio.currentTime || 0);
    };
    audio.onended = () => {
      setPreviewPlaying(false);
      setPreviewCurrentTime(0);
    };
    audio.onerror = () => {
      setPreviewPlaying(false);
      setLocalError('Unable to load audio preview. Ensure the file format is MP3, M4A, OGG, or WAV.');
    };
    audio.src = url;
    previewAudioRef.current = audio;
    setPreviewUrl(url);
    void audio
      .play()
      .then(() => setPreviewPlaying(true))
      .catch(() => {
        setPreviewPlaying(false);
        setLocalError('Browser blocked preview audio. Click Play again to preview.');
      });
  };

  const tracks = getActiveMusicLibraryTracks(selectedCategory);
  const selectedLibraryTrack = findMusicLibraryTrack(cfg.musicTrackId);
  const hasConfiguredTrack = Boolean(cfg.musicUrl);

  const handleToggleEnabled = (enabled: boolean) => {
    setLocalError(null);
    if (enabled && !hasConfiguredTrack) {
      setLocalStatus('Select a library track, upload an audio file, or validate an HTTPS audio URL below to activate music.');
      onChange({ ...cfg, musicEnabled: false });
      return;
    }
    if (!enabled) {
      stopPreview();
    }
    onChange({ ...cfg, musicEnabled: enabled && hasConfiguredTrack });
  };

  const handleSelectLibraryTrack = (trackId: string) => {
    const track = findMusicLibraryTrack(trackId);
    if (!track) return;
    setLocalError(null);
    setLocalStatus(`Selected "${track.title}" (${track.category}).`);
    stopPreview();
    onChange({
      ...cfg,
      musicEnabled: true,
      musicSource: 'library',
      musicTrackId: track.id,
      musicUrl: track.audioUrl,
      musicTitle: track.title,
      musicAssetId: null,
      musicMimeType: 'audio/wav',
      musicDurationSeconds: track.durationSeconds,
      musicRightsConfirmed: true,
    });
  };

  const handleCustomAudioUpload = async (file: File) => {
    setLocalError(null);
    setLocalStatus(null);

    if (!rightsConfirmed) {
      setLocalError('Please confirm below that you own or have permission to use this audio file before uploading.');
      return;
    }

    const validMime = ALLOWED_AUDIO_MIME_TYPES.has(file.type);
    const validExt = ALLOWED_AUDIO_EXT_RE.test(file.name);
    if (!validMime && !validExt) {
      setLocalError('Unsupported file format. Please upload an MP3 (recommended), M4A, OGG, or WAV audio file.');
      return;
    }
    if (file.size > MAX_AUDIO_BYTES) {
      setLocalError('Audio file exceeds the 10 MB upload limit. Please compress to MP3 (128–192 kbps) and retry.');
      return;
    }

    stopPreview();
    setUploadProgress(0);
    const previousAssetId = cfg.musicSource === 'upload' ? cfg.musicAssetId : null;

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('eventId', eventId);
      formData.append('purpose', 'invitation-music');
      const { accessToken } = getStoredTokens();
      const asset = await uploadAudioWithProgress(
        `${resolveApiBase()}/media/upload`,
        formData,
        accessToken,
        (pct) => setUploadProgress(pct),
      );
      const probedDuration = await probeAudioDuration(asset.publicUrl);

      if (previousAssetId && previousAssetId !== asset.id) {
        void apiFetch(`/media/${previousAssetId}`, { method: 'DELETE' }).catch(() => {});
      }

      const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 100);
      onChange({
        ...cfg,
        musicEnabled: true,
        musicSource: 'upload',
        musicTrackId: null,
        musicUrl: asset.publicUrl,
        musicTitle: cleanTitle || 'Custom Wedding Track',
        musicAssetId: asset.id,
        musicMimeType: asset.mimeType,
        musicDurationSeconds: probedDuration,
        musicRightsConfirmed: true,
      });
      setLocalStatus('Custom audio uploaded safely. Save Draft or Publish to update your live invitation.');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to upload custom audio');
    } finally {
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleValidateExternalUrl = async () => {
    setLocalError(null);
    setLocalStatus(null);
    if (!rightsConfirmed) {
      setLocalError('Please confirm that you have permission to use this external audio track.');
      return;
    }
    const formatCheck = validateExternalAudioUrlFormat(externalUrlInput);
    if (!formatCheck.valid || !formatCheck.normalizedUrl) {
      setLocalError(formatCheck.error || 'Invalid audio URL.');
      return;
    }

    stopPreview();
    setValidatingExternal(true);
    try {
      const serverRes = await apiFetch<{
        valid: boolean;
        normalizedUrl: string;
        contentType: string;
      }>(`/events/${eventId}/invitation/validate-music-url`, {
        method: 'POST',
        body: JSON.stringify({ url: formatCheck.normalizedUrl }),
      });

      const probedDuration = await probeAudioDuration(serverRes.normalizedUrl);
      if (cfg.musicSource === 'upload' && cfg.musicAssetId) {
        void apiFetch(`/media/${cfg.musicAssetId}`, { method: 'DELETE' }).catch(() => {});
      }

      const filenameFromUrl = decodeURIComponent(
        new URL(serverRes.normalizedUrl).pathname.split('/').pop() || 'External Celebration Track',
      )
        .replace(/\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim();

      onChange({
        ...cfg,
        musicEnabled: true,
        musicSource: 'external',
        musicTrackId: null,
        musicUrl: serverRes.normalizedUrl,
        musicTitle: cfg.musicTitle && cfg.musicSource === 'external' ? cfg.musicTitle : filenameFromUrl || 'External Audio Track',
        musicAssetId: null,
        musicMimeType: serverRes.contentType,
        musicDurationSeconds: probedDuration,
        musicRightsConfirmed: true,
      });
      setLocalStatus('External HTTPS audio verified and linked.');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'External audio URL validation failed');
    } finally {
      setValidatingExternal(false);
    }
  };

  const handleRemoveMusic = async () => {
    setLocalError(null);
    setLocalStatus(null);
    stopPreview();
    const assetToDelete = cfg.musicSource === 'upload' ? cfg.musicAssetId : null;
    onChange({
      ...DEFAULT_BACKGROUND_MUSIC_CONFIG,
      musicVolume: cfg.musicVolume,
      musicLoop: cfg.musicLoop,
      musicFadeIn: cfg.musicFadeIn,
    });
    if (assetToDelete) {
      void apiFetch(`/media/${assetToDelete}`, { method: 'DELETE' }).catch(() => {});
    }
    setLocalStatus('Background music removed from this invitation.');
  };

  return (
    <Card className={compact ? 'space-y-4 p-4' : 'space-y-6 p-6'}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ivory-200 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-maroon-800/10 text-maroon-800">
            <Music className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-serif text-xl font-semibold text-maroon-900">
              Background Music
            </h2>
            <p className="text-xs text-ink-600">
              Starts automatically when guests tap the envelope to open the invitation, loops gently across sections, and stays hidden if disabled.
            </p>
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-ivory-300 bg-ivory-50 px-3.5 py-2 text-xs font-semibold text-ink-900">
          <input
            type="checkbox"
            checked={cfg.musicEnabled}
            onChange={(e) => handleToggleEnabled(e.target.checked)}
            className="h-4 w-4 accent-maroon-800"
          />
          <span>{cfg.musicEnabled ? 'Music Enabled' : 'Music Disabled'}</span>
        </label>
      </div>

      {localError && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{localError}</span>
        </div>
      )}

      {localStatus && (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{localStatus}</span>
        </div>
      )}

      {/* Selected Track Summary & Preview */}
      {hasConfiguredTrack && (
        <div className="rounded-2xl border border-gold-300/70 bg-ivory-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-maroon-800 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                  {cfg.musicSource === 'library'
                    ? 'Built-in Library'
                    : cfg.musicSource === 'upload'
                      ? 'Custom Upload'
                      : 'External HTTPS'}
                </span>
                {cfg.musicDurationSeconds ? (
                  <span className="text-xs font-medium text-ink-600">
                    Duration: {formatDuration(cfg.musicDurationSeconds)}
                  </span>
                ) : null}
              </div>
              <p className="mt-1.5 truncate font-serif text-lg font-semibold text-maroon-900">
                {cfg.musicTitle || selectedLibraryTrack?.title || 'Selected Track'}
              </p>
              {selectedLibraryTrack && (
                <p className="text-xs text-ink-600">
                  {selectedLibraryTrack.category} • {selectedLibraryTrack.license}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={previewUrl === cfg.musicUrl && previewPlaying ? 'secondary' : 'primary'}
                onClick={() => togglePreview(cfg.musicUrl)}
              >
                {previewUrl === cfg.musicUrl && previewPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" /> Pause Preview
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" /> Preview Track
                  </>
                )}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  if (cfg.musicSource === 'upload') {
                    fileInputRef.current?.click();
                  } else {
                    setLocalStatus('Choose any track or upload/link a replacement below.');
                  }
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" /> Replace
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleRemoveMusic}
                className="text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </Button>
            </div>
          </div>

          {previewUrl === cfg.musicUrl && (previewPlaying || previewCurrentTime > 0) && (
            <div className="mt-3 flex items-center gap-3 text-xs text-ink-600">
              <span>{formatDuration(previewCurrentTime)}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ivory-200">
                <div
                  className="h-full bg-maroon-800 transition-all"
                  style={{
                    width: `${
                      previewDuration > 0
                        ? Math.min(100, (previewCurrentTime / previewDuration) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
              <span>{formatDuration(previewDuration || cfg.musicDurationSeconds)}</span>
            </div>
          )}

          <div className="mt-4 grid gap-4 border-t border-ivory-200 pt-4 sm:grid-cols-2">
            <Input
              label="Track Display Title"
              value={cfg.musicTitle || ''}
              onChange={(e) => onChange({ ...cfg, musicTitle: e.target.value })}
              placeholder="e.g., Royal Palace Shehnai"
            />
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-ink-800">
                <span className="inline-flex items-center gap-1.5">
                  <Volume2 className="h-3.5 w-3.5 text-maroon-800" /> Default Volume
                </span>
                <span className="font-semibold text-maroon-900">{cfg.musicVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={cfg.musicVolume}
                onChange={(e) => onChange({ ...cfg, musicVolume: Number(e.target.value) })}
                aria-label="Default playback volume"
                className="mt-3 h-2 w-full cursor-pointer accent-maroon-800"
              />
            </div>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            <label className="flex min-h-[40px] cursor-pointer items-center justify-between rounded-xl border border-ivory-200 bg-white px-3 py-2 text-xs font-medium text-ink-900">
              <span>Loop continuously across invitation</span>
              <input
                type="checkbox"
                checked={cfg.musicLoop}
                onChange={(e) => onChange({ ...cfg, musicLoop: e.target.checked })}
                className="h-4 w-4 accent-maroon-800"
              />
            </label>
            <label className="flex min-h-[40px] cursor-pointer items-center justify-between rounded-xl border border-ivory-200 bg-white px-3 py-2 text-xs font-medium text-ink-900">
              <span>Smooth volume fade-in on envelope open</span>
              <input
                type="checkbox"
                checked={cfg.musicFadeIn}
                onChange={(e) => onChange({ ...cfg, musicFadeIn: e.target.checked })}
                className="h-4 w-4 accent-maroon-800"
              />
            </label>
          </div>
        </div>
      )}

      {/* Source Tabs */}
      <div className="space-y-4">
        <div className="inline-flex flex-wrap rounded-xl border border-ivory-300 bg-ivory-50 p-1">
          {(
            [
              { id: 'library', label: 'Built-in Library', icon: Library },
              { id: 'upload', label: 'Upload Custom Audio', icon: Upload },
              { id: 'external', label: 'External Audio URL', icon: Globe },
            ] as Array<{ id: BackgroundMusicSource; label: string; icon: React.ComponentType<{ className?: string }> }>
          ).map((tab) => {
            const Icon = tab.icon;
            const active = selectedSourceTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setLocalError(null);
                  setSelectedSourceTab(tab.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  active ? 'bg-maroon-800 text-white shadow-xs' : 'text-ink-700 hover:bg-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* Source 1: Built-in Library */}
        {selectedSourceTab === 'library' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  selectedCategory === 'ALL'
                    ? 'border-maroon-800 bg-maroon-800 text-white'
                    : 'border-ivory-300 bg-white text-ink-700 hover:bg-ivory-100'
                }`}
              >
                All Categories
              </button>
              {MUSIC_LIBRARY_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    selectedCategory === category
                      ? 'border-maroon-800 bg-maroon-800 text-white'
                      : 'border-ivory-300 bg-white text-ink-700 hover:bg-ivory-100'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {tracks.map((track) => {
                const isSelected = cfg.musicSource === 'library' && cfg.musicTrackId === track.id;
                const isTrackPreviewing = previewUrl === track.audioUrl && previewPlaying;
                return (
                  <div
                    key={track.id}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                      isSelected
                        ? 'border-maroon-800 bg-maroon-50/40 ring-1 ring-maroon-800/30'
                        : 'border-ivory-300 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink-900">{track.title}</p>
                          <p className="text-[11px] font-medium text-maroon-800">{track.category}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-ivory-100 px-2 py-0.5 text-[11px] font-medium text-ink-700">
                          {formatDuration(track.durationSeconds)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-ink-600">{track.description}</p>
                      <p className="mt-1 text-[10px] text-ink-500">
                        {track.artistOrSource} • {track.license}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => togglePreview(track.audioUrl)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-ivory-300 bg-ivory-50 px-2.5 py-1 text-xs font-medium text-ink-800 hover:bg-ivory-100"
                      >
                        {isTrackPreviewing ? (
                          <>
                            <Pause className="h-3.5 w-3.5" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" /> Preview
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectLibraryTrack(track.id)}
                        className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                          isSelected
                            ? 'bg-maroon-800 text-white'
                            : 'border border-maroon-800/30 bg-white text-maroon-800 hover:bg-maroon-50'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Use Track'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Source 2: Custom Audio Upload */}
        {selectedSourceTab === 'upload' && (
          <div className="space-y-3 rounded-2xl border border-ivory-300 bg-ivory-50/70 p-4">
            <p className="text-xs leading-relaxed text-ink-700">
              Upload your own wedding soundtrack (<strong>MP3 recommended</strong> for widest browser &amp; mobile support; also supports M4A, OGG, and WAV up to <strong>10 MB</strong>).
            </p>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-ivory-300 bg-white p-3 text-xs text-ink-800">
              <input
                type="checkbox"
                checked={rightsConfirmed}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setRightsConfirmed(checked);
                  if (cfg.musicUrl) {
                    onChange({ ...cfg, musicRightsConfirmed: checked });
                  }
                }}
                className="mt-0.5 h-4 w-4 shrink-0 accent-maroon-800"
              />
              <span>
                <span className="inline-flex items-center gap-1 font-semibold text-ink-900">
                  <ShieldCheck className="h-3.5 w-3.5 text-maroon-800" /> Rights &amp; Permission Confirmation:
                </span>{' '}
                I confirm that I own or hold valid permission/license to use this audio track for this event invitation.
              </span>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept=".mp3,.m4a,.ogg,.wav,audio/mpeg,audio/mp4,audio/ogg,audio/wav"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleCustomAudioUpload(file);
              }}
            />

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={uploadProgress !== null}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                {cfg.musicSource === 'upload' && cfg.musicUrl ? 'Replace Uploaded Audio' : 'Choose Audio File'}
              </Button>
              {uploadProgress !== null && (
                <div className="flex min-w-[180px] flex-1 items-center gap-2 text-xs font-medium text-maroon-900">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-ivory-200">
                    <div
                      className="h-full bg-maroon-800 transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <span>{uploadProgress}%</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Source 3: External Direct Audio URL */}
        {selectedSourceTab === 'external' && (
          <div className="space-y-3 rounded-2xl border border-ivory-300 bg-ivory-50/70 p-4">
            <p className="text-xs leading-relaxed text-ink-700">
              Enter a direct HTTPS audio file URL (ending in <code>.mp3</code>, <code>.m4a</code>, <code>.ogg</code>, or <code>.wav</code>). Streaming platform pages such as YouTube, Spotify, and Instagram are not supported.
            </p>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-ivory-300 bg-white p-3 text-xs text-ink-800">
              <input
                type="checkbox"
                checked={rightsConfirmed}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setRightsConfirmed(checked);
                  if (cfg.musicUrl) {
                    onChange({ ...cfg, musicRightsConfirmed: checked });
                  }
                }}
                className="mt-0.5 h-4 w-4 shrink-0 accent-maroon-800"
              />
              <span>
                <span className="inline-flex items-center gap-1 font-semibold text-ink-900">
                  <ShieldCheck className="h-3.5 w-3.5 text-maroon-800" /> Rights &amp; Permission Confirmation:
                </span>{' '}
                I confirm that I hold permission to stream this hosted audio file.
              </span>
            </label>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="w-full sm:flex-1">
                <Input
                  label="Direct HTTPS Audio URL"
                  type="url"
                  value={externalUrlInput}
                  onChange={(e) => setExternalUrlInput(e.target.value)}
                  placeholder="https://cdn.example.com/wedding-shehnai.mp3"
                />
              </div>
              <Button
                type="button"
                variant="primary"
                disabled={validatingExternal}
                onClick={handleValidateExternalUrl}
              >
                {validatingExternal ? 'Validating...' : 'Validate & Apply URL'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
