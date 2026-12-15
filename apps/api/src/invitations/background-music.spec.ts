import {
  DEFAULT_BACKGROUND_MUSIC_CONFIG,
  findMusicLibraryTrack,
  getActiveMusicLibraryTracks,
  MUSIC_LIBRARY_CATEGORIES,
  normalizeBackgroundMusicConfig,
  resolveBackgroundMusicPlaybackUrl,
  validateExternalAudioUrlFormat,
} from '@utsavly/shared';

describe('Background Music Config, Library & Validation', () => {
  it('defaults to disabled when no music config exists (backward compatibility)', () => {
    const normalized = normalizeBackgroundMusicConfig(null);
    expect(normalized.musicEnabled).toBe(false);
    expect(normalized.musicVolume).toBe(DEFAULT_BACKGROUND_MUSIC_CONFIG.musicVolume);
    expect(normalized.musicLoop).toBe(true);
    expect(normalized.musicFadeIn).toBe(true);
    expect(resolveBackgroundMusicPlaybackUrl(normalized)).toBeNull();
  });

  it('provides active royalty-free tracks across all 8 required categories', () => {
    expect(MUSIC_LIBRARY_CATEGORIES).toHaveLength(8);
    for (const category of MUSIC_LIBRARY_CATEGORIES) {
      const tracks = getActiveMusicLibraryTracks(category);
      expect(tracks.length).toBeGreaterThanOrEqual(1);
      for (const track of tracks) {
        expect(track.isActive).toBe(true);
        expect(track.audioUrl.startsWith('/audio/library/')).toBe(true);
        expect(track.license.length).toBeGreaterThan(5);
        expect(track.artistOrSource.length).toBeGreaterThan(3);
      }
    }
  });

  it('normalizes library track selections and clamps volume', () => {
    const sampleTrack = findMusicLibraryTrack('royal-palace-darbar');
    expect(sampleTrack).not.toBeNull();
    const cfg = normalizeBackgroundMusicConfig({
      musicEnabled: true,
      musicSource: 'library',
      musicTrackId: 'royal-palace-darbar',
      musicVolume: 140,
      musicLoop: false,
      musicFadeIn: true,
    });
    expect(cfg.musicEnabled).toBe(true);
    expect(cfg.musicUrl).toBe(sampleTrack!.audioUrl);
    expect(cfg.musicVolume).toBe(100);
    expect(cfg.musicLoop).toBe(false);
    expect(resolveBackgroundMusicPlaybackUrl(cfg)).toBe(sampleTrack!.audioUrl);
  });

  it('requires a valid audio source before musicEnabled can stay true', () => {
    const cfg = normalizeBackgroundMusicConfig({
      musicEnabled: true,
      musicSource: 'upload',
      musicUrl: '',
    });
    expect(cfg.musicEnabled).toBe(false);
    expect(resolveBackgroundMusicPlaybackUrl(cfg)).toBeNull();
  });

  it('accepts uploaded /uploads/events/ audio URLs and rejects blob/data URLs', () => {
    const validUpload = normalizeBackgroundMusicConfig({
      musicEnabled: true,
      musicSource: 'upload',
      musicUrl: '/uploads/events/11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.mp3',
      musicTitle: 'Baraat Entrance',
      musicRightsConfirmed: true,
    });
    expect(validUpload.musicEnabled).toBe(true);
    expect(resolveBackgroundMusicPlaybackUrl(validUpload)).toContain('/uploads/events/');

    const blobRejected = normalizeBackgroundMusicConfig({
      musicEnabled: true,
      musicSource: 'upload',
      musicUrl: 'blob:https://hamarautsav.com/fake-id',
    });
    expect(blobRejected.musicEnabled).toBe(false);
  });

  it('rejects streaming platform URLs, insecure HTTP, and private IPs for external audio', () => {
    expect(validateExternalAudioUrlFormat('https://www.youtube.com/watch?v=dQw4w9WgXcQ').valid).toBe(false);
    expect(validateExternalAudioUrlFormat('https://youtu.be/dQw4w9WgXcQ').valid).toBe(false);
    expect(validateExternalAudioUrlFormat('https://open.spotify.com/track/123').valid).toBe(false);
    expect(validateExternalAudioUrlFormat('https://www.instagram.com/reel/abc').valid).toBe(false);
    expect(validateExternalAudioUrlFormat('http://cdn.example.com/song.mp3').valid).toBe(false);
    expect(validateExternalAudioUrlFormat('https://127.0.0.1/song.mp3').valid).toBe(false);

    const ok = validateExternalAudioUrlFormat('https://cdn.example.com/music/wedding-theme.mp3');
    expect(ok.valid).toBe(true);
    expect(ok.normalizedUrl).toBe('https://cdn.example.com/music/wedding-theme.mp3');
  });
});
