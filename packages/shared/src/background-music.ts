export type BackgroundMusicSource = 'library' | 'upload' | 'external';

export const MUSIC_LIBRARY_CATEGORIES = [
  'Royal Wedding',
  'Romantic',
  'Traditional Indian',
  'Divine and Spiritual',
  'Rajasthani Heritage',
  'Cinematic Wedding',
  'Modern Celebration',
  'Soft Instrumental',
] as const;

export type MusicLibraryCategory = (typeof MUSIC_LIBRARY_CATEGORIES)[number];

export interface MusicLibraryTrack {
  id: string;
  title: string;
  category: MusicLibraryCategory;
  audioUrl: string;
  durationSeconds: number;
  artistOrSource: string;
  license: string;
  description: string;
  isActive: boolean;
}

export interface BackgroundMusicConfig {
  musicEnabled: boolean;
  musicSource: BackgroundMusicSource;
  musicTrackId: string | null;
  musicUrl: string | null;
  musicTitle: string | null;
  musicVolume: number;
  musicLoop: boolean;
  musicFadeIn: boolean;
  musicAssetId: string | null;
  musicMimeType: string | null;
  musicDurationSeconds: number | null;
  musicRightsConfirmed: boolean;
}

export const DEFAULT_BACKGROUND_MUSIC_CONFIG: BackgroundMusicConfig = {
  musicEnabled: false,
  musicSource: 'library',
  musicTrackId: null,
  musicUrl: null,
  musicTitle: null,
  musicVolume: 65,
  musicLoop: true,
  musicFadeIn: true,
  musicAssetId: null,
  musicMimeType: null,
  musicDurationSeconds: null,
  musicRightsConfirmed: false,
};

export const MUSIC_LIBRARY_TRACKS: MusicLibraryTrack[] = [
  {
    id: 'royal-palace-darbar',
    title: 'Royal Palace Darbar',
    category: 'Royal Wedding',
    audioUrl: '/audio/library/royal-palace-darbar.wav',
    durationSeconds: 16,
    artistOrSource: 'Hamara Utsav Original Instrumental',
    license: 'Royalty-Free Platform Original (CC0)',
    description: 'Regal santoor and warm tanpura resonance suited for grand palace celebrations.',
    isActive: true,
  },
  {
    id: 'yaman-twilight-romance',
    title: 'Yaman Twilight',
    category: 'Romantic',
    audioUrl: '/audio/library/yaman-twilight-romance.wav',
    durationSeconds: 16,
    artistOrSource: 'Hamara Utsav Original Instrumental',
    license: 'Royalty-Free Platform Original (CC0)',
    description: 'Gentle evening flute melody inspired by Raga Yaman for intimate invitations.',
    isActive: true,
  },
  {
    id: 'mangal-shehnai-chimes',
    title: 'Mangal Celebration Chimes',
    category: 'Traditional Indian',
    audioUrl: '/audio/library/mangal-shehnai-chimes.wav',
    durationSeconds: 16,
    artistOrSource: 'Hamara Utsav Original Instrumental',
    license: 'Royalty-Free Platform Original (CC0)',
    description: 'Auspicious Indian festive chimes over an ambient Sa-Pa drone.',
    isActive: true,
  },
  {
    id: 'vedic-temple-serenity',
    title: 'Vedic Temple Serenity',
    category: 'Divine and Spiritual',
    audioUrl: '/audio/library/vedic-temple-serenity.wav',
    durationSeconds: 16,
    artistOrSource: 'Hamara Utsav Original Instrumental',
    license: 'Royalty-Free Platform Original (CC0)',
    description: 'Meditative temple singing bowls and calm resonance for Ganesh blessings.',
    isActive: true,
  },
  {
    id: 'padharo-marwar-sand',
    title: 'Marwar Courtyard Echoes',
    category: 'Rajasthani Heritage',
    audioUrl: '/audio/library/padharo-marwar-sand.wav',
    durationSeconds: 16,
    artistOrSource: 'Hamara Utsav Original Instrumental',
    license: 'Royalty-Free Platform Original (CC0)',
    description: 'Warm folk-inspired desert strings arranged for heritage haveli weddings.',
    isActive: true,
  },
  {
    id: 'anantara-cinematic-pad',
    title: 'Anantara Cinematic Dawn',
    category: 'Cinematic Wedding',
    audioUrl: '/audio/library/anantara-cinematic-pad.wav',
    durationSeconds: 16,
    artistOrSource: 'Hamara Utsav Original Instrumental',
    license: 'Royalty-Free Platform Original (CC0)',
    description: 'Broad, warm harmonic shimmer tailored for slow cinematic hero reveals.',
    isActive: true,
  },
  {
    id: 'utsav-evening-groove',
    title: 'Utsav Sangeet Prelude',
    category: 'Modern Celebration',
    audioUrl: '/audio/library/utsav-evening-groove.wav',
    durationSeconds: 16,
    artistOrSource: 'Hamara Utsav Original Instrumental',
    license: 'Royalty-Free Platform Original (CC0)',
    description: 'Upbeat soft marimba arpeggios for sangeet, cocktail, and milestone parties.',
    isActive: true,
  },
  {
    id: 'champagne-bamboo-flute',
    title: 'Champagne Bansuri Breeze',
    category: 'Soft Instrumental',
    audioUrl: '/audio/library/champagne-bamboo-flute.wav',
    durationSeconds: 16,
    artistOrSource: 'Hamara Utsav Original Instrumental',
    license: 'Royalty-Free Platform Original (CC0)',
    description: 'Minimal soft flute motif designed to stay unobtrusive while reading.',
    isActive: true,
  },
];

const BLOCKED_STREAMING_HOST_RE =
  /(?:^|\.)(?:youtube\.com|youtu\.be|youtube-nocookie\.com|spotify\.com|instagram\.com|instagr\.am|soundcloud\.com|music\.apple\.com|gaana\.com|jiosaavn\.com|saavn\.com|wynk\.in|tidal\.com|deezer\.com|pandora\.com|vimeo\.com|tiktok\.com)$/i;

export function getActiveMusicLibraryTracks(category?: MusicLibraryCategory | 'ALL'): MusicLibraryTrack[] {
  return MUSIC_LIBRARY_TRACKS.filter(
    (track) => track.isActive && (!category || category === 'ALL' || track.category === category),
  );
}

export function findMusicLibraryTrack(trackId?: string | null): MusicLibraryTrack | null {
  if (!trackId) return null;
  return MUSIC_LIBRARY_TRACKS.find((t) => t.id === trackId && t.isActive) || null;
}

export function validateExternalAudioUrlFormat(rawUrl?: string | null): {
  valid: boolean;
  normalizedUrl: string | null;
  error?: string;
} {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, normalizedUrl: null, error: 'Please enter a direct audio file URL.' };
  }
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('blob:') || lower.startsWith('data:') || lower.startsWith('javascript:')) {
    return {
      valid: false,
      normalizedUrl: null,
      error: 'Temporary or inline URLs are not supported. Use a hosted HTTPS audio file URL.',
    };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, normalizedUrl: null, error: 'Enter a valid HTTPS URL (e.g. https://cdn.example.com/song.mp3).' };
  }
  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      normalizedUrl: null,
      error: 'External audio URLs must use HTTPS for secure playback across all browsers.',
    };
  }
  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_STREAMING_HOST_RE.test(host)) {
    return {
      valid: false,
      normalizedUrl: null,
      error:
        'YouTube, Spotify, Instagram, and streaming page links cannot be used as background music. Provide a direct HTTPS .mp3, .m4a, .ogg, or .wav file URL or upload your own file.',
    };
  }
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[0-1])\.|^169\.254\./.test(host)
  ) {
    return { valid: false, normalizedUrl: null, error: 'Private or local network audio URLs are not permitted.' };
  }
  return { valid: true, normalizedUrl: parsed.toString() };
}

export function isValidUploadedAudioUrl(rawUrl?: string | null): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/uploads/events/')) return true;
  if (trimmed.startsWith('/audio/library/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeBackgroundMusicConfig(
  raw?: Partial<BackgroundMusicConfig> | Record<string, unknown> | null,
): BackgroundMusicConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_BACKGROUND_MUSIC_CONFIG };
  }
  const obj = raw as Record<string, unknown>;
  const srcRaw = typeof obj.musicSource === 'string' ? obj.musicSource : 'library';
  const musicSource: BackgroundMusicSource =
    srcRaw === 'upload' || srcRaw === 'external' || srcRaw === 'library' ? srcRaw : 'library';

  const musicVolume =
    typeof obj.musicVolume === 'number' && Number.isFinite(obj.musicVolume)
      ? Math.min(100, Math.max(0, Math.round(obj.musicVolume)))
      : DEFAULT_BACKGROUND_MUSIC_CONFIG.musicVolume;

  const musicLoop =
    typeof obj.musicLoop === 'boolean' ? obj.musicLoop : DEFAULT_BACKGROUND_MUSIC_CONFIG.musicLoop;
  const musicFadeIn =
    typeof obj.musicFadeIn === 'boolean' ? obj.musicFadeIn : DEFAULT_BACKGROUND_MUSIC_CONFIG.musicFadeIn;
  const musicRightsConfirmed = Boolean(obj.musicRightsConfirmed);

  let musicTrackId =
    typeof obj.musicTrackId === 'string' && obj.musicTrackId.trim()
      ? obj.musicTrackId.trim().slice(0, 100)
      : null;
  let musicUrl =
    typeof obj.musicUrl === 'string' && obj.musicUrl.trim()
      ? obj.musicUrl.trim().slice(0, 600)
      : null;
  let musicTitle =
    typeof obj.musicTitle === 'string' && obj.musicTitle.trim()
      ? obj.musicTitle.trim().slice(0, 140)
      : null;
  const musicAssetId =
    typeof obj.musicAssetId === 'string' && obj.musicAssetId.trim()
      ? obj.musicAssetId.trim().slice(0, 80)
      : null;
  const musicMimeType =
    typeof obj.musicMimeType === 'string' && obj.musicMimeType.trim()
      ? obj.musicMimeType.trim().slice(0, 80)
      : null;
  const musicDurationSeconds =
    typeof obj.musicDurationSeconds === 'number' && Number.isFinite(obj.musicDurationSeconds) && obj.musicDurationSeconds > 0
      ? Math.round(obj.musicDurationSeconds)
      : null;

  let hasPlayableSource = false;

  if (musicSource === 'library') {
    const track = findMusicLibraryTrack(musicTrackId);
    if (track) {
      musicTrackId = track.id;
      musicUrl = track.audioUrl;
      musicTitle = musicTitle || track.title;
      hasPlayableSource = true;
    } else {
      musicTrackId = null;
      musicUrl = null;
    }
  } else if (musicSource === 'upload') {
    musicTrackId = null;
    if (musicUrl && isValidUploadedAudioUrl(musicUrl)) {
      hasPlayableSource = true;
    } else {
      musicUrl = null;
    }
  } else if (musicSource === 'external') {
    musicTrackId = null;
    const ext = validateExternalAudioUrlFormat(musicUrl);
    if (ext.valid && ext.normalizedUrl) {
      musicUrl = ext.normalizedUrl;
      hasPlayableSource = true;
    } else {
      musicUrl = null;
    }
  }

  const musicEnabled = Boolean(obj.musicEnabled) && hasPlayableSource;

  return {
    musicEnabled,
    musicSource,
    musicTrackId,
    musicUrl,
    musicTitle,
    musicVolume,
    musicLoop,
    musicFadeIn,
    musicAssetId,
    musicMimeType,
    musicDurationSeconds,
    musicRightsConfirmed,
  };
}

export function resolveBackgroundMusicPlaybackUrl(
  config?: BackgroundMusicConfig | null,
): string | null {
  if (!config || !config.musicEnabled) return null;
  const normalized = normalizeBackgroundMusicConfig(config);
  if (!normalized.musicEnabled || !normalized.musicUrl) return null;
  return normalized.musicUrl;
}
