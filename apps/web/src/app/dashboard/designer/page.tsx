'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BackgroundMusicConfig,
  CardBackgroundConfig,
  CelebrationsBgStyle,
  CinematicHeroConfig,
  COUPLE_NAME_ORDERS,
  CoupleHandsMediaType,
  CoupleNameFormat,
  CoupleNameOrder,
  CoverImageLayout,
  CoverImageSettings,
  DEFAULT_BACKGROUND_MUSIC_CONFIG,
  DEFAULT_COVER_IMAGE_SETTINGS,
  EnvelopeDesignConfig,
  EventGuestExperienceConfig,
  formatEnvelopeCoupleNames,
  getDefaultCardBackgroundConfig,
  getDefaultCinematicHeroConfig,
  getDefaultEnvelopeDesignConfig,
  getDefaultGuestExperienceConfig,
  getDefaultHinduWeddingCardConfig,
  getDefaultRamMandirConfig,
  getRamMandirThemePalette,
  getStandardThemePalette,
  HinduWeddingCardConfig,
  HostDisplayType,
  INVITATION_HOST_SIDE_LABELS,
  INVITATION_HOST_SIDES,
  InvitationHostSide,
  InvitationVariantSummary,
  normalizeBackgroundMusicConfig,
  normalizeCardBackgroundConfig,
  normalizeCinematicHeroConfig,
  normalizeCoupleNameOrder,
  normalizeCoverImageSettings,
  normalizeEnvelopeDesignConfig,
  normalizeGuestExperienceConfig,
  normalizeHinduWeddingCardConfig,
  normalizeInvitationHostSide,
  normalizeTemplateCustomConfig,
  RAM_MANDIR_THEME_SLUG,
  resolveEffectiveCoupleNameOrder,
  resolveOrderedCoupleNames,
  SacredCrestType,
  STANDARD_THEME_SLUG,
  TemplateCustomConfig,
  toggleCoupleNameOrder,
} from '@utsavly/shared';
import {
  AlertTriangle,
  ArrowLeftRight,
  Crop,
  Download,
  Globe,
  Image as ImageIcon,
  MailOpen,
  Monitor,
  Music,
  Plus,
  Redo2,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { BackgroundMusicPanel } from '@/components/designer/BackgroundMusicPanel';
import { CardBackgroundEditor } from '@/components/designer/CardBackgroundEditor';
import { CinematicHeroStudio } from '@/components/designer/CinematicHeroStudio';
import { EnvelopeDesignerStudio } from '@/components/designer/EnvelopeDesignerStudio';
import { HinduCardDesignerStudio } from '@/components/designer/HinduCardDesignerStudio';
import { PhotoCropEditorModal } from '@/components/designer/PhotoCropEditorModal';
import { VisualSectionEditor } from '@/components/designer/VisualSectionEditor';
import { CoverPhotoFrame } from '@/components/themes/CoverPhotoFrame';
import {
  InvitationRenderData,
  InvitationRenderer,
} from '@/components/themes/InvitationRenderer';
import { Badge, Button, Card, Input, Textarea } from '@/components/ui';
import { apiFetch, getStoredTokens } from '@/lib/api';
import { generateStandaloneInvitationHtml } from '@/lib/export-invitation-html';
import { detectLocalFaceFocus, readImageDimensions } from '@/lib/face-focus';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const LAYOUT_PRESETS: Array<{ id: CoverImageLayout; label: string }> = [
  { id: 'framed', label: 'Elegant Framed' },
  { id: 'full-hero', label: 'Full-Width Hero' },
  { id: 'portrait-hero', label: 'Portrait Hero' },
  { id: 'background', label: 'Background Photo' },
];

interface DesignResponse {
  id: string;
  themeId: string;
  isPublished: boolean;
  headline: string;
  subheadline?: string | null;
  invitationMessage: string;
  coupleOrHostNames: string;
  hostSide?: string | null;
  coupleNameOrder?: string | null;
  familyBlessings?: string | null;
  coverImageUrl?: string | null;
  coverImageSettings?: Partial<CoverImageSettings> | null;
  galleryImageUrls?: string[];
  customPalette?: Record<string, string>;
  visibleSections?: Record<string, boolean>;
  draftPayload?: {
    templateConfig?: Partial<TemplateCustomConfig> | null;
    cardBackground?: Partial<CardBackgroundConfig> | null;
    cardBackgroundByTheme?: Record<string, Partial<CardBackgroundConfig>> | null;
    hinduWeddingEnvelope?: Partial<EnvelopeDesignConfig> | null;
    hinduWeddingCard?: Partial<HinduWeddingCardConfig> | null;
    cinematicHero?: Partial<CinematicHeroConfig> | null;
    backgroundMusic?: Partial<BackgroundMusicConfig> | null;
  } | null;
  envelopeConfig?: EnvelopeDesignConfig | null;
  cardConfig?: HinduWeddingCardConfig | null;
  heroConfig?: CinematicHeroConfig | null;
  backgroundMusic?: BackgroundMusicConfig | null;
  theme: { id: string; slug: string; name: string; defaultPalette: Record<string, string> };
  event: {
    eventType: string;
    title: string;
    subtitle?: string | null;
    hostNames: string;
    honoreePrimaryName?: string | null;
    honoreeSecondaryName?: string | null;
    familyNames?: string | null;
    guestExperienceConfig?: Partial<EventGuestExperienceConfig> | null;
    startDate: string;
    mainEventDate?: string | null;
    mainWeddingTime?: string | null;
    endDate: string;
    timezone: string;
    city?: string | null;
    primaryVenueName?: string | null;
    venueAddress?: string | null;
    directionsUrl?: string | null;
    directionsLabel?: string | null;
    directionsNotes?: string | null;
    parkingNotes?: string | null;
    travelNotes?: string | null;
    guestContactPhone?: string | null;
    guestContactEmail?: string | null;
    defaultHostSide?: string | null;
    defaultCoupleNameOrder?: string | null;
    invitationVariants?: InvitationVariantSummary[];
    functions: InvitationRenderData['functions'];
    venues: InvitationRenderData['venues'];
    announcements: InvitationRenderData['announcements'];
    giftItems: Array<{
      id: string;
      title: string;
      description?: string | null;
      category: string;
      targetAmount?: number | null;
      currency: string;
      quantity: number;
      allowMultiplePledges: boolean;
    }>;
  };
}

export default function InvitationDesignerPage() {
  const { activeEventId, refetchEvents } = useDashboardEvent();
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [previewStage, setPreviewStage] = useState<'envelope' | 'invitation'>('envelope');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [headline, setHeadline] = useState('');
  const [subheadline, setSubheadline] = useState('');
  const [coupleOrHostNames, setCoupleOrHostNames] = useState('');
  const [hostSide, setHostSide] = useState<InvitationHostSide | null>(null);
  const [coupleNameOrder, setCoupleNameOrder] = useState<CoupleNameOrder | null>(null);
  const [variants, setVariants] = useState<InvitationVariantSummary[]>([]);
  const [activeVariantId, setActiveVariantId] = useState<string | null>(null);
  const [variantBusy, setVariantBusy] = useState(false);
  const [familyBlessings, setFamilyBlessings] = useState('');
  const [invitationMessage, setInvitationMessage] = useState('');
  const [guestConfig, setGuestConfig] = useState<EventGuestExperienceConfig>(() =>
    getDefaultGuestExperienceConfig('WEDDING'),
  );
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [coverImageSettings, setCoverImageSettings] = useState<CoverImageSettings>(
    DEFAULT_COVER_IMAGE_SETTINGS,
  );
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadWarning, setUploadWarning] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedThemeId, setSelectedThemeId] = useState('');
  const [selectedThemeSlug, setSelectedThemeSlug] = useState<string>(RAM_MANDIR_THEME_SLUG);
  const [palette, setPalette] = useState<Record<string, string>>(() => getRamMandirThemePalette());
  const [templateConfig, setTemplateConfig] = useState<TemplateCustomConfig>(() =>
    getDefaultRamMandirConfig(),
  );
  const [cardBackgroundByTheme, setCardBackgroundByTheme] = useState<
    Record<string, Partial<CardBackgroundConfig>>
  >({});
  const [textContrastColor, setTextContrastColor] = useState<string | undefined>(undefined);
  const [visibleSections, setVisibleSections] = useState<Record<string, boolean>>({
    hero: true,
    story: true,
    functions: true,
    venue: true,
    travel: true,
    rsvp: true,
    wishlist: true,
    announcements: true,
    contacts: true,
  });
  const [cardBackground, setCardBackground] = useState<CardBackgroundConfig>(() =>
    getDefaultCardBackgroundConfig(),
  );
  const [galleryImageUrls, setGalleryImageUrls] = useState<string[]>([]);
  const [weddingStudioTab, setWeddingStudioTab] = useState<
    'card' | 'hero' | 'envelope' | 'music' | 'preview'
  >('card');
  const [backgroundMusic, setBackgroundMusic] = useState<BackgroundMusicConfig>(() => ({
    ...DEFAULT_BACKGROUND_MUSIC_CONFIG,
  }));
  const [envelopeConfig, setEnvelopeConfig] = useState<EnvelopeDesignConfig>(() =>
    getDefaultEnvelopeDesignConfig(),
  );
  const [cardConfig, setCardConfig] = useState<HinduWeddingCardConfig>(() =>
    getDefaultHinduWeddingCardConfig(),
  );
  const [heroConfig, setHeroConfig] = useState<CinematicHeroConfig>(() =>
    getDefaultCinematicHeroConfig(),
  );
  const [undoStack, setUndoStack] = useState<
    Array<{
      cardBackground: CardBackgroundConfig;
      textContrastColor?: string;
      visibleSections: Record<string, boolean>;
      envelopeConfig: EnvelopeDesignConfig;
      cardConfig: HinduWeddingCardConfig;
      heroConfig: CinematicHeroConfig;
      templateConfig: TemplateCustomConfig;
      palette: Record<string, string>;
    }>
  >([]);
  const [redoStack, setRedoStack] = useState<
    Array<{
      cardBackground: CardBackgroundConfig;
      textContrastColor?: string;
      visibleSections: Record<string, boolean>;
      envelopeConfig: EnvelopeDesignConfig;
      cardConfig: HinduWeddingCardConfig;
      heroConfig: CinematicHeroConfig;
      templateConfig: TemplateCustomConfig;
      palette: Record<string, string>;
    }>
  >([]);

  const pushHistory = (
    nextVis: Record<string, boolean>,
    nextCardBg: CardBackgroundConfig = cardBackground,
    nextTextContrast: string | undefined = textContrastColor,
    nextEnv: EnvelopeDesignConfig = envelopeConfig,
    nextCard: HinduWeddingCardConfig = cardConfig,
    nextHero: CinematicHeroConfig = heroConfig,
    nextTemplateCfg: TemplateCustomConfig = templateConfig,
    nextPal: Record<string, string> = palette,
  ) => {
    setUndoStack((prev) => [
      ...prev.slice(-24),
      {
        cardBackground,
        textContrastColor,
        visibleSections,
        envelopeConfig,
        cardConfig,
        heroConfig,
        templateConfig,
        palette,
      },
    ]);
    setRedoStack([]);
    setCardBackground(nextCardBg);
    setTextContrastColor(nextTextContrast);
    setVisibleSections(nextVis);
    setEnvelopeConfig(nextEnv);
    setCardConfig(nextCard);
    setHeroConfig(nextHero);
    setTemplateConfig(nextTemplateCfg);
    setPalette(nextPal);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    setRedoStack((r) => [
      ...r,
      {
        cardBackground,
        textContrastColor,
        visibleSections,
        envelopeConfig,
        cardConfig,
        heroConfig,
        templateConfig,
        palette,
      },
    ]);
    setUndoStack((u) => u.slice(0, -1));
    setCardBackground(prevSnapshot.cardBackground);
    setTextContrastColor(prevSnapshot.textContrastColor);
    setVisibleSections(prevSnapshot.visibleSections);
    setEnvelopeConfig(prevSnapshot.envelopeConfig);
    setCardConfig(prevSnapshot.cardConfig);
    setHeroConfig(prevSnapshot.heroConfig);
    setTemplateConfig(prevSnapshot.templateConfig);
    setPalette(prevSnapshot.palette);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    setUndoStack((u) => [
      ...u,
      {
        cardBackground,
        textContrastColor,
        visibleSections,
        envelopeConfig,
        cardConfig,
        heroConfig,
        templateConfig,
        palette,
      },
    ]);
    setRedoStack((r) => r.slice(0, -1));
    setCardBackground(nextSnapshot.cardBackground);
    setTextContrastColor(nextSnapshot.textContrastColor);
    setVisibleSections(nextSnapshot.visibleSections);
    setEnvelopeConfig(nextSnapshot.envelopeConfig);
    setCardConfig(nextSnapshot.cardConfig);
    setHeroConfig(nextSnapshot.heroConfig);
    setTemplateConfig(nextSnapshot.templateConfig);
    setPalette(nextSnapshot.palette);
  };

  const { data: themes = [] } = useQuery({
    queryKey: ['designer-invitation-themes'],
    queryFn: () =>
      apiFetch<
        Array<{
          id: string;
          slug: string;
          name: string;
          defaultPalette: Record<string, string>;
        }>
      >('/templates/themes'),
  });

  const { data: design, refetch } = useQuery({
    queryKey: ['event-invitation-design', activeEventId],
    queryFn: () => apiFetch<DesignResponse>(`/events/${activeEventId}/invitation`),
    enabled: Boolean(activeEventId),
  });

  useEffect(() => {
    if (!design) return;
    const slug = design.theme?.slug || STANDARD_THEME_SLUG;
    setSelectedThemeId(design.themeId || design.theme?.id || '');
    setSelectedThemeSlug(slug);
    setPalette(
      design.customPalette && Object.keys(design.customPalette).length > 0
        ? design.customPalette
        : slug === STANDARD_THEME_SLUG
          ? getStandardThemePalette()
          : getRamMandirThemePalette(),
    );
    setTemplateConfig(normalizeTemplateCustomConfig(design.draftPayload?.templateConfig));
    const savedByTheme = design.draftPayload?.cardBackgroundByTheme || {};
    setCardBackgroundByTheme(savedByTheme);
    setHeadline(design.headline);
    setSubheadline(design.subheadline || '');
    setCoupleOrHostNames(design.coupleOrHostNames);
    setHostSide(
      normalizeInvitationHostSide(design.hostSide ?? design.event?.defaultHostSide ?? null),
    );
    setCoupleNameOrder(
      normalizeCoupleNameOrder(
        design.coupleNameOrder ?? design.event?.defaultCoupleNameOrder ?? null,
      ),
    );
    setVariants(design.event?.invitationVariants || []);
    setFamilyBlessings(design.familyBlessings || '');
    setInvitationMessage(design.invitationMessage);
    setCoverImageUrl(design.coverImageUrl || '');
    const restoredSettings = normalizeCoverImageSettings(
      design.coverImageSettings,
      design.coverImageUrl || null,
    );
    setCoverImageSettings(restoredSettings);
    if (
      restoredSettings.naturalWidth &&
      restoredSettings.naturalHeight &&
      (restoredSettings.naturalWidth < 600 || restoredSettings.naturalHeight < 450)
    ) {
      setUploadWarning(
        `Low-resolution photo (${restoredSettings.naturalWidth}×${restoredSettings.naturalHeight}px). We recommend at least 800×600px for crisp invitation cards.`,
      );
    } else {
      setUploadWarning(null);
    }
    setTextContrastColor(undefined);
    if (design.visibleSections) {
      setVisibleSections(design.visibleSections);
    }
    const restoredCardBg = normalizeCardBackgroundConfig(
      savedByTheme[slug] ?? design.draftPayload?.cardBackground,
    );
    setCardBackground(restoredCardBg);
    setGalleryImageUrls(design.galleryImageUrls || []);
    const seed = {
      eventType: design.event?.eventType,
      title: design.event?.title,
      hostNames: design.event?.hostNames,
      honoreePrimaryName: design.event?.honoreePrimaryName,
      honoreeSecondaryName: design.event?.honoreeSecondaryName,
      familyNames: design.event?.familyNames,
      mainEventDate: design.event?.mainEventDate || design.event?.startDate,
      primaryVenueName: design.event?.primaryVenueName,
      city: design.event?.city,
      directionsUrl: design.event?.directionsUrl,
      guestContactPhone: design.event?.guestContactPhone,
      venueAddress: design.event?.venueAddress || design.event?.venues?.[0]?.addressLine || null,
      mainWeddingTime: design.event?.mainWeddingTime || null,
      functions: (design.event?.functions || []).map((f) => ({ id: f.id, title: f.title })),
    };
    setEnvelopeConfig(
      normalizeEnvelopeDesignConfig(
        design.envelopeConfig || design.draftPayload?.hinduWeddingEnvelope || null,
        seed,
      ),
    );
    setCardConfig(
      normalizeHinduWeddingCardConfig(
        design.cardConfig || design.draftPayload?.hinduWeddingCard || null,
        seed,
      ),
    );
    setHeroConfig(
      normalizeCinematicHeroConfig(
        design.heroConfig || design.draftPayload?.cinematicHero || null,
        seed,
      ),
    );
    setBackgroundMusic(
      normalizeBackgroundMusicConfig(
        design.backgroundMusic || design.draftPayload?.backgroundMusic || null,
      ),
    );
    setUndoStack([]);
    setRedoStack([]);
    setGuestConfig(
      normalizeGuestExperienceConfig(
        design.event?.guestExperienceConfig as Partial<EventGuestExperienceConfig> | undefined,
        design.event?.eventType,
      ),
    );
  }, [design]);

  if (!activeEventId) {
    return (
      <Card className="p-8 text-center">
        <p className="font-serif text-2xl text-maroon-900">Select or create an event first</p>
      </Card>
    );
  }

  const persistDesign = async (
    overrideCoverUrl?: string | null,
    overrideCoverSettings?: CoverImageSettings | null,
    successMessage = 'Invitation draft saved.',
  ) => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    const effectiveCoverUrl =
      overrideCoverUrl !== undefined ? overrideCoverUrl : coverImageUrl || null;
    const effectiveSettings =
      effectiveCoverUrl === null
        ? null
        : normalizeCoverImageSettings(
            overrideCoverSettings ?? coverImageSettings,
            (overrideCoverSettings ?? coverImageSettings).originalImageUrl || effectiveCoverUrl,
          );
    try {
      if (
        effectiveCoverUrl &&
        (effectiveCoverUrl.trim().toLowerCase().startsWith('blob:') ||
          effectiveCoverUrl.trim().toLowerCase().startsWith('data:'))
      ) {
        throw new Error('Temporary browser object URLs cannot be saved. Please upload an image file.');
      }
      await apiFetch(`/events/${activeEventId}/invitation`, {
        method: 'PATCH',
        body: JSON.stringify({
          themeId: selectedThemeId || design?.themeId || undefined,
          headline,
          subheadline,
          coupleOrHostNames,
          ...(hostSide !== null ? { hostSide } : {}),
          ...(coupleNameOrder !== null ? { coupleNameOrder } : {}),
          familyBlessings,
          invitationMessage,
          customPalette: effectivePalette,
          coverImageUrl: effectiveCoverUrl,
          coverImageSettings: effectiveSettings,
          visibleSections,
          galleryImageUrls,
          templateConfig,
          cardBackground,
          backgroundMusic,
          guestExperienceConfig: guestConfig,
          ...(design?.event?.eventType === 'WEDDING'
            ? {
                envelopeConfig,
                cardConfig: { ...cardConfig, enabled: true },
                heroConfig,
              }
            : {}),
        }),
      });
      await refetch();
      refetchEvents();
      setStatusMsg(successMessage);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save design');
      throw err;
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    await persistDesign().catch(() => {});
  };

  const handlePublishToggle = async (publish: boolean) => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await persistDesign();
      await apiFetch(`/events/${activeEventId}/invitation/${publish ? 'publish' : 'unpublish'}`, {
        method: 'POST',
      });
      await refetch();
      refetchEvents();
      setStatusMsg(publish ? 'Invitation is now LIVE for guests!' : 'Invitation unpublished back to Draft.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update publish state');
    } finally {
      setBusy(false);
    }
  };

  const uploadWithProgress = (
    url: string,
    formData: FormData,
    accessToken?: string | null,
  ): Promise<{ publicUrl: string }> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);
      if (accessToken) {
        xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
      }
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          setUploadProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText));
          } catch {
            reject(new Error('Unexpected response from upload server'));
          }
        } else {
          try {
            const parsed = JSON.parse(xhr.responseText);
            reject(new Error(parsed.message || `Upload failed (${xhr.status})`));
          } catch {
            reject(new Error(`Upload failed (${xhr.status})`));
          }
        }
      };
      xhr.onerror = () => reject(new Error('Network error while uploading image'));
      xhr.send(formData);
    });

  const handleUploadCover = async (file: File) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setUploadWarning(null);

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setErrorMsg('Unsupported file format. Please upload a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMsg(
        `Photo size (${(file.size / 1024 / 1024).toFixed(1)} MB) exceeds the 5 MB upload limit.`,
      );
      return;
    }

    setUploadProgress(5);
    try {
      const [dims, faceFocus] = await Promise.all([
        readImageDimensions(file),
        detectLocalFaceFocus(file),
      ]);

      if (dims.isLowResolution) {
        setUploadWarning(
          `Low-resolution photo (${dims.width}×${dims.height}px). For sharp invitation cards, we recommend at least 800×600px.`,
        );
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('eventId', activeEventId);
      formData.append('purpose', 'invitation_cover');

      const configured = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
      const apiBase =
        typeof window !== 'undefined' &&
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1' &&
        configured.includes('localhost')
          ? '/api/v1'
          : configured;
      const { accessToken } = getStoredTokens();
      const asset = await uploadWithProgress(`${apiBase}/media/upload`, formData, accessToken);
      setUploadProgress(100);

      const nextSettings = normalizeCoverImageSettings(
        {
          ...coverImageSettings,
          originalImageUrl: asset.publicUrl,
          focalX: faceFocus.focalX,
          focalY: faceFocus.focalY,
          zoom: 1,
          rotation: 0,
          fitMode: 'fill',
          naturalWidth: dims.width,
          naturalHeight: dims.height,
          autoDetectedFocal: faceFocus.autoDetectedFocal,
          detectedFaceCount: faceFocus.detectedFaceCount,
        },
        asset.publicUrl,
      );

      setCoverImageUrl(asset.publicUrl);
      setCoverImageSettings(nextSettings);
      if (previewStage === 'envelope') setPreviewStage('invitation');
      await persistDesign(
        asset.publicUrl,
        nextSettings,
        faceFocus.autoDetectedFocal
          ? 'Cover photo uploaded and automatically centered on faces. Click Adjust Photo to fine-tune.'
          : 'Cover photo uploaded with portrait-safe framing. Click Adjust Photo to fine-tune.',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not upload cover image');
    } finally {
      setTimeout(() => setUploadProgress(null), 400);
    }
  };

  const handleSaveCropSettings = async (nextSettings: CoverImageSettings) => {
    const clean = normalizeCoverImageSettings(
      {
        ...nextSettings,
        originalImageUrl: nextSettings.originalImageUrl || coverImageUrl || null,
      },
      coverImageUrl || null,
    );
    setCoverImageSettings(clean);
    if (previewStage === 'envelope') setPreviewStage('invitation');
    if (coverImageUrl) {
      await persistDesign(coverImageUrl, clean, 'Photo crop & positioning saved to invitation.');
    } else {
      setStatusMsg('Photo layout settings updated. Save Draft to keep changes.');
    }
  };

  const handleRemoveCoverPhoto = async () => {
    setUploadWarning(null);
    const cleared = normalizeCoverImageSettings(
      {
        ...coverImageSettings,
        originalImageUrl: null,
        naturalWidth: null,
        naturalHeight: null,
        autoDetectedFocal: false,
        detectedFaceCount: 0,
      },
      null,
    );
    setCoverImageUrl('');
    setCoverImageSettings(cleared);
    await persistDesign(null, null, 'Custom cover photo removed; reverted to theme artwork.').catch(
      () => {},
    );
  };

  const isRamMandir = selectedThemeSlug === RAM_MANDIR_THEME_SLUG;
  const standardPalette = getStandardThemePalette();
  const basePalette = isRamMandir ? palette : standardPalette;
  const effectivePalette = textContrastColor
    ? { ...basePalette, text: textContrastColor }
    : basePalette;

  const handleThemeSwitch = (nextThemeId: string) => {
    const nextTheme = themes.find((t) => t.id === nextThemeId);
    if (!nextTheme) return;
    const prevSlug = selectedThemeSlug;
    const updatedMap = {
      ...cardBackgroundByTheme,
      [prevSlug]: cardBackground,
    };
    setCardBackgroundByTheme(updatedMap);
    setSelectedThemeId(nextTheme.id);
    setSelectedThemeSlug(nextTheme.slug);
    const nextPal =
      nextTheme.slug === STANDARD_THEME_SLUG
        ? getStandardThemePalette()
        : (nextTheme.defaultPalette && Object.keys(nextTheme.defaultPalette).length > 0
            ? nextTheme.defaultPalette
            : getRamMandirThemePalette());
    const nextBg = normalizeCardBackgroundConfig(updatedMap[nextTheme.slug]);
    pushHistory(
      visibleSections,
      nextBg,
      undefined,
      envelopeConfig,
      cardConfig,
      heroConfig,
      templateConfig,
      nextPal,
    );
  };

  const activeVariant = variants.find((v) => v.id === activeVariantId) || null;
  const effectivePreviewHostSide = activeVariant?.hostSide ?? hostSide;
  const effectivePreviewOrder = activeVariant?.coupleNameOrder ?? coupleNameOrder;
  const orderedCouplePreview = resolveOrderedCoupleNames({
    brideName: design?.event?.honoreeSecondaryName,
    groomName: design?.event?.honoreePrimaryName,
    hostSide: effectivePreviewHostSide,
    coupleNameOrder: effectivePreviewOrder,
    fallbackCombined: coupleOrHostNames,
    preserveLegacyWhenUnset: true,
  });

  const handleSelectHostSide = (nextSide: InvitationHostSide) => {
    const nextOrder = resolveEffectiveCoupleNameOrder({
      hostSide: nextSide,
      coupleNameOrder,
      fallbackOrder: orderedCouplePreview.effectiveOrder,
    });
    setHostSide(nextSide);
    setCoupleNameOrder(nextOrder);
    if (design?.event?.honoreePrimaryName && design?.event?.honoreeSecondaryName) {
      const nextDisplay = resolveOrderedCoupleNames({
        brideName: design.event.honoreeSecondaryName,
        groomName: design.event.honoreePrimaryName,
        hostSide: nextSide,
        coupleNameOrder: nextOrder,
      });
      setCoupleOrHostNames(nextDisplay.combined);
    }
  };

  const handleSwapNames = () => {
    const nextSide: InvitationHostSide =
      hostSide === 'BRIDE_FAMILY' || hostSide === 'GROOM_FAMILY'
        ? 'CUSTOM'
        : hostSide || 'CUSTOM';
    const nextOrder = toggleCoupleNameOrder(orderedCouplePreview.effectiveOrder);
    setHostSide(nextSide);
    setCoupleNameOrder(nextOrder);
    if (design?.event?.honoreePrimaryName && design?.event?.honoreeSecondaryName) {
      const nextDisplay = resolveOrderedCoupleNames({
        brideName: design.event.honoreeSecondaryName,
        groomName: design.event.honoreePrimaryName,
        hostSide: nextSide,
        coupleNameOrder: nextOrder,
      });
      setCoupleOrHostNames(nextDisplay.combined);
    }
  };

  const handleCreateQuickVariant = async (side: 'BRIDE_FAMILY' | 'GROOM_FAMILY') => {
    if (!activeEventId) return;
    setVariantBusy(true);
    setErrorMsg(null);
    try {
      const label = side === 'BRIDE_FAMILY' ? "Bride's Family Variant" : "Groom's Family Variant";
      const created = await apiFetch<InvitationVariantSummary>(
        `/events/${activeEventId}/invitation/variants`,
        {
          method: 'POST',
          body: JSON.stringify({
            label,
            variantKey: side === 'BRIDE_FAMILY' ? 'bride-family' : 'groom-family',
            hostSide: side,
            coupleNameOrder: side === 'BRIDE_FAMILY' ? 'BRIDE_FIRST' : 'GROOM_FIRST',
          }),
        },
      );
      setVariants((prev) => [...prev.filter((v) => v.id !== created.id), created]);
      setActiveVariantId(created.id);
      setStatusMsg(`Created "${created.label}" under the same event.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create variant');
    } finally {
      setVariantBusy(false);
    }
  };

  const previewData: InvitationRenderData | null = design
    ? {
        event: design.event,
        design: {
          themeSlug: selectedThemeSlug,
          headline,
          subheadline,
          invitationMessage,
          coupleOrHostNames: orderedCouplePreview.combined || coupleOrHostNames,
          hostSide: effectivePreviewHostSide,
          coupleNameOrder: effectivePreviewOrder,
          orderedCoupleNames: orderedCouplePreview,
          familyBlessings,
          customPalette: effectivePalette,
          coverImageUrl,
          coverImageSettings,
          galleryImageUrls,
          visibleSections,
          templateConfig: isRamMandir ? templateConfig : null,
          cardBackground,
          backgroundMusic,
          ...(design?.event?.eventType === 'WEDDING'
            ? {
                envelopeConfig,
                cardConfig: { ...cardConfig, enabled: true },
                heroConfig,
              }
            : {}),
        },
        household: guestConfig.sections.showEnvelopeFamilyName
          ? {
              householdName:
                guestConfig.sections.envelopeFamilyNameText.trim() || 'Sample Guest Household',
            }
          : undefined,
        functions: design.event.functions || [],
        venues: design.event.venues || [],
        announcements: design.event.announcements || [],
        gifts: (design.event.giftItems || []).map((g) => ({
          ...g,
          targetAmount: g.targetAmount ? Number(g.targetAmount) : null,
          reservedCount: 0,
          isFullyReserved: false,
        })),
      }
    : null;

  const handleExportHtml = () => {
    if (!previewData) return;
    const html = generateStandaloneInvitationHtml(previewData, guestConfig);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = (coupleOrHostNames || 'utsavly-invitation')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const suffix = isRamMandir ? 'ram-mandir' : 'emerald-ivory';
    a.href = url;
    a.download = `${slug || 'invitation'}-${suffix}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusMsg(
      isRamMandir ? 'Standalone Ram Mandir HTML exported.' : 'Standalone Emerald & Ivory HTML exported.',
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-3xl font-semibold text-maroon-900">
              Invitation Designer
            </h1>
            {design && (
              <Badge variant={design.isPublished ? 'success' : 'gold'}>
                {design.isPublished ? 'Published' : 'Draft'}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-ink-700">
            Changes previewed here match the published guest experience pixel-for-pixel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleUndo}
            disabled={busy || undoStack.length === 0}
            aria-label="Undo visual edit"
          >
            <Undo2 className="h-4 w-4" /> Undo
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRedo}
            disabled={busy || redoStack.length === 0}
            aria-label="Redo visual edit"
          >
            <Redo2 className="h-4 w-4" /> Redo
          </Button>
          <Button variant="outline" size="sm" onClick={handleSave} disabled={busy}>
            <Save className="h-4 w-4" /> Save Draft
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportHtml} disabled={!previewData}>
            <Download className="h-4 w-4" /> Export HTML
          </Button>
          {design?.isPublished ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handlePublishToggle(false)}
              disabled={busy}
            >
              Unpublish
            </Button>
          ) : (
            <Button size="sm" onClick={() => handlePublishToggle(true)} disabled={busy}>
              <Globe className="h-4 w-4" /> Publish Invitation
            </Button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {design?.event?.eventType === 'WEDDING' && (
        <Card className="border-gold-400/50 bg-ivory-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-maroon-800">
                Who is sending this invitation?
              </p>
              <p className="text-xs text-ink-600">
                Automatically orders Bride &amp; Groom names across Envelope, Hero, Main Card, Closing &amp; Export ({orderedCouplePreview.combined}). Underlying profiles remain unchanged.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {INVITATION_HOST_SIDES.map((side) => {
                const active = (hostSide || 'BOTH_FAMILIES') === side;
                return (
                  <button
                    key={side}
                    type="button"
                    onClick={() => handleSelectHostSide(side)}
                    aria-pressed={active}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? 'bg-maroon-800 text-white shadow-2xs'
                        : 'border border-ivory-300 bg-white text-ink-700 hover:border-gold-500'
                    }`}
                  >
                    {INVITATION_HOST_SIDE_LABELS[side]}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleSwapNames}
                className="inline-flex items-center gap-1 rounded-full border border-gold-500/70 bg-white px-3 py-1 text-xs font-semibold text-maroon-900 hover:bg-gold-50"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" /> Swap Names
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ivory-300/80 pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-600">
              Event Variants (Same Guest Roster):
            </span>
            <button
              type="button"
              onClick={() => setActiveVariantId(null)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                activeVariantId === null
                  ? 'bg-maroon-900 text-white'
                  : 'border border-ivory-300 bg-white text-ink-700'
              }`}
            >
              Default Invitation
            </button>
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveVariantId(v.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  activeVariantId === v.id
                    ? 'bg-maroon-900 text-white'
                    : 'border border-ivory-300 bg-white text-ink-700'
                }`}
              >
                {v.label} (?variant={v.variantKey})
              </button>
            ))}
            {!variants.some((v) => v.hostSide === 'BRIDE_FAMILY') && (
              <button
                type="button"
                disabled={variantBusy}
                onClick={() => handleCreateQuickVariant('BRIDE_FAMILY')}
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-maroon-400 px-2.5 py-1 text-xs font-medium text-maroon-800 hover:bg-white disabled:opacity-50"
              >
                <Plus className="h-3 w-3" /> Add Bride&apos;s Family Variant
              </button>
            )}
            {!variants.some((v) => v.hostSide === 'GROOM_FAMILY') && (
              <button
                type="button"
                disabled={variantBusy}
                onClick={() => handleCreateQuickVariant('GROOM_FAMILY')}
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-maroon-400 px-2.5 py-1 text-xs font-medium text-maroon-800 hover:bg-white disabled:opacity-50"
              >
                <Plus className="h-3 w-3" /> Add Groom&apos;s Family Variant
              </button>
            )}
          </div>
        </Card>
      )}

      {design?.event?.eventType === 'WEDDING' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-300 bg-white px-4 py-3 shadow-xs">
            <div className="flex flex-wrap gap-1 rounded-xl border border-ivory-300 bg-ivory-50 p-1">
              <button
                type="button"
                onClick={() => setWeddingStudioTab('card')}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  weddingStudioTab === 'card'
                    ? 'bg-maroon-800 text-white shadow-xs'
                    : 'text-ink-700 hover:bg-white'
                }`}
              >
                Hindu Wedding Card Designer
              </button>
              <button
                type="button"
                onClick={() => setWeddingStudioTab('envelope')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  weddingStudioTab === 'envelope'
                    ? 'bg-maroon-800 text-white shadow-xs'
                    : 'text-ink-700 hover:bg-white'
                }`}
              >
                <MailOpen className="h-3.5 w-3.5" /> Envelope Designer
              </button>
              <button
                type="button"
                onClick={() => setWeddingStudioTab('hero')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  weddingStudioTab === 'hero'
                    ? 'bg-maroon-800 text-white shadow-xs'
                    : 'text-ink-700 hover:bg-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" /> Royal Hero Page
              </button>
              <button
                type="button"
                onClick={() => setWeddingStudioTab('music')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  weddingStudioTab === 'music'
                    ? 'bg-maroon-800 text-white shadow-xs'
                    : 'text-ink-700 hover:bg-white'
                }`}
              >
                <Music className="h-3.5 w-3.5" /> Background Music
              </button>
              <button
                type="button"
                onClick={() => setWeddingStudioTab('preview')}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  weddingStudioTab === 'preview'
                    ? 'bg-maroon-800 text-white shadow-xs'
                    : 'text-ink-700 hover:bg-white'
                }`}
              >
                Full Guest Preview
              </button>
            </div>
            <p className="text-xs text-ink-600">
              Main Wedding Date &amp; Venue are synced directly from Event Settings.
            </p>
          </div>

          {weddingStudioTab === 'envelope' && (
            <EnvelopeDesignerStudio
              envelope={envelopeConfig}
              onChange={(nextEnv) =>
                pushHistory(visibleSections, cardBackground, textContrastColor, nextEnv, cardConfig)
              }
              coupleNames={orderedCouplePreview.combined || coupleOrHostNames}
              mainEventDate={design.event.mainEventDate || design.event.startDate}
              timezone={design.event.timezone}
              busy={busy}
              onSaveDraft={handleSave}
              onPublish={() => handlePublishToggle(true)}
              onPreviewGuest={() => setWeddingStudioTab('preview')}
              onUploadImage={async (file, purpose) => {
                if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
                  throw new Error('Please upload JPG, PNG, or WebP.');
                }
                if (file.size > MAX_UPLOAD_BYTES) {
                  throw new Error('Image exceeds 5 MB upload limit.');
                }
                const formData = new FormData();
                formData.append('file', file);
                formData.append('eventId', activeEventId);
                formData.append('purpose', purpose);
                const configured = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
                const apiBase =
                  typeof window !== 'undefined' &&
                  window.location.hostname !== 'localhost' &&
                  window.location.hostname !== '127.0.0.1' &&
                  configured.includes('localhost')
                    ? '/api/v1'
                    : configured;
                const { accessToken } = getStoredTokens();
                const asset = await uploadWithProgress(`${apiBase}/media/upload`, formData, accessToken);
                return asset.publicUrl;
              }}
            />
          )}

          {weddingStudioTab === 'hero' && (
            <CinematicHeroStudio
              hero={heroConfig}
              onChange={(nextHero) =>
                pushHistory(
                  visibleSections,
                  cardBackground,
                  textContrastColor,
                  envelopeConfig,
                  cardConfig,
                  nextHero,
                )
              }
              eventCtx={{
                title: design.event.title,
                honoreePrimaryName: design.event.honoreePrimaryName,
                honoreeSecondaryName: design.event.honoreeSecondaryName,
                coupleOrHostNames,
                mainEventDate: design.event.mainEventDate || design.event.startDate,
                startDate: design.event.startDate,
                mainWeddingTime: design.event.mainWeddingTime,
                timezone: design.event.timezone,
                primaryVenueName: design.event.primaryVenueName,
                city: design.event.city,
              }}
              busy={busy}
              onSaveDraft={handleSave}
              onPublish={() => handlePublishToggle(true)}
              onPreviewGuest={() => setWeddingStudioTab('preview')}
              onUploadImage={async (file, purpose) => {
                if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
                  throw new Error('Please upload JPG, PNG, or WebP.');
                }
                if (file.size > MAX_UPLOAD_BYTES) {
                  throw new Error('Image exceeds 5 MB upload limit.');
                }
                const formData = new FormData();
                formData.append('file', file);
                formData.append('eventId', activeEventId);
                formData.append('purpose', purpose);
                const configured = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
                const apiBase =
                  typeof window !== 'undefined' &&
                  window.location.hostname !== 'localhost' &&
                  window.location.hostname !== '127.0.0.1' &&
                  configured.includes('localhost')
                    ? '/api/v1'
                    : configured;
                const { accessToken } = getStoredTokens();
                const asset = await uploadWithProgress(`${apiBase}/media/upload`, formData, accessToken);
                return asset.publicUrl;
              }}
            />
          )}

          {weddingStudioTab === 'card' && (
            <HinduCardDesignerStudio
              cardConfig={cardConfig}
              onChange={(nextCard) =>
                pushHistory(visibleSections, cardBackground, textContrastColor, envelopeConfig, nextCard)
              }
              heroConfig={heroConfig}
              envelopeConfig={envelopeConfig}
              familyNamesFallback={design.event.familyNames}
              galleryImageUrls={galleryImageUrls}
              onChangeHeroConfig={(nextHero) =>
                pushHistory(
                  visibleSections,
                  cardBackground,
                  textContrastColor,
                  envelopeConfig,
                  cardConfig,
                  nextHero,
                )
              }
              eventCtx={{
                title: design.event.title,
                honoreePrimaryName: design.event.honoreePrimaryName,
                honoreeSecondaryName: design.event.honoreeSecondaryName,
                mainEventDate: design.event.mainEventDate || design.event.startDate,
                startDate: design.event.startDate,
                mainWeddingTime: design.event.mainWeddingTime,
                timezone: design.event.timezone,
                primaryVenueName: design.event.primaryVenueName,
                venueAddress:
                  design.event.venueAddress || design.event.venues?.[0]?.addressLine || null,
                city: design.event.city,
                directionsUrl:
                  design.event.directionsUrl || design.event.venues?.[0]?.googleMapsUrl || null,
                directionsLabel: design.event.directionsLabel || 'Get Directions',
                guestContactPhone: design.event.guestContactPhone,
                functions: design.event.functions || [],
              }}
              onUploadImage={async (file, purpose) => {
                if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
                  throw new Error('Please upload JPG, PNG, or WebP.');
                }
                if (file.size > MAX_UPLOAD_BYTES) {
                  throw new Error('Image exceeds 5 MB upload limit.');
                }
                const formData = new FormData();
                formData.append('file', file);
                formData.append('eventId', activeEventId);
                formData.append('purpose', purpose);
                const configured = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
                const apiBase =
                  typeof window !== 'undefined' &&
                  window.location.hostname !== 'localhost' &&
                  window.location.hostname !== '127.0.0.1' &&
                  configured.includes('localhost')
                    ? '/api/v1'
                    : configured;
                const { accessToken } = getStoredTokens();
                const asset = await uploadWithProgress(`${apiBase}/media/upload`, formData, accessToken);
                return asset.publicUrl;
              }}
              onJumpToRsvpPreview={() => setWeddingStudioTab('preview')}
            />
          )}

          {weddingStudioTab === 'music' && (
            <BackgroundMusicPanel
              eventId={activeEventId}
              value={backgroundMusic}
              onChange={(nextMusic) => setBackgroundMusic(nextMusic)}
            />
          )}

          {weddingStudioTab === 'preview' && previewData && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-ivory-300 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setPreviewStage('envelope')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                      previewStage === 'envelope' ? 'bg-gold-500 font-semibold text-ink-900' : 'text-ink-700'
                    }`}
                  >
                    1. Closed Envelope
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewStage('invitation')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                      previewStage === 'invitation' ? 'bg-gold-500 font-semibold text-ink-900' : 'text-ink-700'
                    }`}
                  >
                    2. Opened Wedding Card
                  </button>
                </div>
                <div className="inline-flex rounded-xl border border-ivory-300 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('desktop')}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium ${
                      previewMode === 'desktop' ? 'bg-maroon-800 text-white' : 'text-ink-700'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" /> Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('mobile')}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium ${
                      previewMode === 'mobile' ? 'bg-maroon-800 text-white' : 'text-ink-700'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" /> Mobile (390px)
                  </button>
                </div>
              </div>

              <div className="flex justify-center rounded-2xl border border-ivory-300 bg-ivory-200/70 p-4">
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Invitation live preview"
                  className={`overflow-y-auto rounded-2xl border border-ivory-300 bg-white shadow-2xl transition-all ${
                    previewMode === 'mobile' ? 'h-[720px] w-[390px]' : 'max-h-[820px] w-full'
                  }`}
                >
                  <InvitationRenderer
                    data={{
                      ...previewData,
                      design: {
                        ...previewData.design,
                        envelopeConfig,
                        cardConfig: { ...cardConfig, enabled: true },
                        heroConfig,
                      },
                    }}
                    compact={previewMode === 'mobile'}
                    guestConfigOverride={guestConfig}
                    forceEnvelopePreview={previewStage === 'envelope'}
                    skipEnvelopeGate={previewStage === 'invitation'}
                    introKey={`designer-hindu-${activeEventId}`}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
      <div className="grid gap-6 xl:grid-cols-12">
        {/* EDITOR PANEL */}
        <Card className="space-y-5 p-5 xl:col-span-5">
          {themes.length > 0 && (
            <div>
              <label htmlFor="designer-theme" className="text-sm font-medium text-ink-900">
                Invitation Template
              </label>
              <select
                id="designer-theme"
                value={selectedThemeId}
                onChange={(e) => handleThemeSwitch(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm font-medium text-ink-900"
              >
                {themes.map((th) => (
                  <option key={th.id} value={th.id}>
                    {th.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Input
            label="Couple / Honoree / Host Display Name"
            value={coupleOrHostNames}
            onChange={(e) => setCoupleOrHostNames(e.target.value)}
          />
          <Input
            label="Headline"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
          />
          <Input
            label="Subheadline"
            value={subheadline}
            onChange={(e) => setSubheadline(e.target.value)}
          />
          <Input
            label="Family Blessings Line"
            value={familyBlessings}
            onChange={(e) => setFamilyBlessings(e.target.value)}
          />
          <Textarea
            label="Invitation Message"
            value={invitationMessage}
            onChange={(e) => setInvitationMessage(e.target.value)}
          />

          <div className="space-y-3 rounded-2xl border border-ivory-300 bg-ivory-50/70 p-4">
            <p className="text-sm font-semibold text-maroon-900">
              Envelope Display &amp; Family Name Settings
            </p>
            <div>
              <label
                htmlFor="designer-couple-format"
                className="text-xs font-semibold text-ink-800"
              >
                Couple Name Display Format
              </label>
              <select
                id="designer-couple-format"
                value={guestConfig.sections.coupleNameFormat}
                onChange={(e) =>
                  setGuestConfig((prev) => ({
                    ...prev,
                    sections: {
                      ...prev.sections,
                      coupleNameFormat: e.target.value as CoupleNameFormat,
                    },
                  }))
                }
                className="mt-1 min-h-[42px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
              >
                <option value="and">
                  {formatEnvelopeCoupleNames({
                    primaryName: design?.event?.honoreePrimaryName,
                    secondaryName: design?.event?.honoreeSecondaryName,
                    coupleOrHostNames: coupleOrHostNames || 'Partner 1 & Partner 2',
                    format: 'and',
                  }).displayText}{' '}
                  (Default)
                </option>
                <option value="ampersand">
                  {formatEnvelopeCoupleNames({
                    primaryName: design?.event?.honoreePrimaryName,
                    secondaryName: design?.event?.honoreeSecondaryName,
                    coupleOrHostNames: coupleOrHostNames || 'Partner 1 & Partner 2',
                    format: 'ampersand',
                  }).displayText}
                </option>
                <option value="weds">
                  {formatEnvelopeCoupleNames({
                    primaryName: design?.event?.honoreePrimaryName,
                    secondaryName: design?.event?.honoreeSecondaryName,
                    coupleOrHostNames: coupleOrHostNames || 'Partner 1 & Partner 2',
                    format: 'weds',
                  }).displayText}
                </option>
                <option value="custom">Custom text / separator</option>
              </select>
            </div>

            {guestConfig.sections.coupleNameFormat === 'custom' && (
              <Input
                label="Custom text or separator"
                value={guestConfig.sections.customCoupleSeparator}
                onChange={(e) =>
                  setGuestConfig((prev) => ({
                    ...prev,
                    sections: {
                      ...prev.sections,
                      customCoupleSeparator: e.target.value,
                    },
                  }))
                }
                placeholder="e.g., marries  OR  Yash & Anjali Kapoor"
              />
            )}

            <label className="flex min-h-[40px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs font-medium text-ink-900">
              <span>Show Family / Household Name on Envelope</span>
              <input
                type="checkbox"
                checked={guestConfig.sections.showEnvelopeFamilyName}
                onChange={(e) =>
                  setGuestConfig((prev) => ({
                    ...prev,
                    sections: {
                      ...prev.sections,
                      showEnvelopeFamilyName: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 accent-maroon-800"
              />
            </label>

            {guestConfig.sections.showEnvelopeFamilyName && (
              <Input
                label="Custom Family Display Text (optional)"
                value={guestConfig.sections.envelopeFamilyNameText}
                onChange={(e) =>
                  setGuestConfig((prev) => ({
                    ...prev,
                    sections: {
                      ...prev.sections,
                      envelopeFamilyNameText: e.target.value,
                    },
                  }))
                }
                placeholder="Leave blank to use invited guest household name"
              />
            )}

            <label className="flex min-h-[40px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs font-medium text-ink-900">
              <span>Show Couple Hands Visual on Envelope</span>
              <input
                type="checkbox"
                checked={guestConfig.sections.showCoupleHandsAnimation}
                onChange={(e) =>
                  setGuestConfig((prev) => ({
                    ...prev,
                    sections: {
                      ...prev.sections,
                      showCoupleHandsAnimation: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 accent-maroon-800"
              />
            </label>

            {guestConfig.sections.showCoupleHandsAnimation && (
              <div className="space-y-2 rounded-xl border border-ivory-200 bg-white p-3">
                <label htmlFor="designer-hands-source" className="text-xs font-semibold text-ink-800">
                  Couple Hands Visual Source
                </label>
                <select
                  id="designer-hands-source"
                  value={guestConfig.sections.coupleHandsMediaType}
                  onChange={(e) =>
                    setGuestConfig((prev) => ({
                      ...prev,
                      sections: {
                        ...prev.sections,
                        coupleHandsMediaType: e.target.value as CoupleHandsMediaType,
                      },
                    }))
                  }
                  className="min-h-[38px] w-full rounded-xl border border-ivory-300 bg-white px-2.5 text-xs"
                >
                  <option value="default">Default Premium Wedding Photo</option>
                  <option value="image">Custom Photo URL</option>
                  <option value="video">Custom Cinematic Video (MP4/WebM)</option>
                </select>
                {guestConfig.sections.coupleHandsMediaType !== 'default' && (
                  <Input
                    label="Media URL"
                    value={guestConfig.sections.coupleHandsMediaUrl}
                    onChange={(e) =>
                      setGuestConfig((prev) => ({
                        ...prev,
                        sections: {
                          ...prev.sections,
                          coupleHandsMediaUrl: e.target.value,
                        },
                      }))
                    }
                    placeholder="https://... or /uploads/..."
                  />
                )}
              </div>
            )}

            <label className="flex min-h-[40px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-ivory-300 bg-white px-3 py-2 text-xs font-medium text-ink-900">
              <span>Show Host Name on Hero (&ldquo;Invitation Hosted By&rdquo;)</span>
              <input
                type="checkbox"
                checked={guestConfig.sections.showHostInvitationName}
                onChange={(e) =>
                  setGuestConfig((prev) => ({
                    ...prev,
                    sections: {
                      ...prev.sections,
                      showHostInvitationName: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 accent-maroon-800"
              />
            </label>

            {guestConfig.sections.showHostInvitationName && (
              <div className="space-y-2 rounded-xl border border-ivory-200 bg-white p-3">
                <div>
                  <label htmlFor="designer-host-type" className="text-xs font-semibold text-ink-800">
                    Host Display Type
                  </label>
                  <select
                    id="designer-host-type"
                    value={guestConfig.sections.hostDisplayType}
                    onChange={(e) =>
                      setGuestConfig((prev) => ({
                        ...prev,
                        sections: {
                          ...prev.sections,
                          hostDisplayType: e.target.value as HostDisplayType,
                        },
                      }))
                    }
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-ivory-300 bg-white px-2.5 text-xs"
                  >
                    <option value="family">Family Name</option>
                    <option value="individual">Individual Host Name</option>
                    <option value="custom">Custom Host Name</option>
                  </select>
                </div>
                <Input
                  label="Host Display Name"
                  value={guestConfig.sections.hostDisplayName}
                  onChange={(e) =>
                    setGuestConfig((prev) => ({
                      ...prev,
                      sections: { ...prev.sections, hostDisplayName: e.target.value },
                    }))
                  }
                  placeholder="e.g., The Sarswat Family"
                />
                <Input
                  label="Host Invite Phrase"
                  value={guestConfig.sections.hostInvitePhrase}
                  onChange={(e) =>
                    setGuestConfig((prev) => ({
                      ...prev,
                      sections: { ...prev.sections, hostInvitePhrase: e.target.value },
                    }))
                  }
                  placeholder="Cordially invites you to"
                />
              </div>
            )}

            <div>
              <label htmlFor="designer-celebrations-bg" className="text-xs font-semibold text-ink-800">
                Celebrations Background Pattern
              </label>
              <select
                id="designer-celebrations-bg"
                value={guestConfig.sections.celebrationsBgStyle}
                onChange={(e) =>
                  setGuestConfig((prev) => ({
                    ...prev,
                    sections: {
                      ...prev.sections,
                      celebrationsBgStyle: e.target.value as CelebrationsBgStyle,
                    },
                  }))
                }
                className="mt-1 min-h-[40px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-xs"
              >
                <option value="default">Default (Clean Cards)</option>
                <option value="mandala">Traditional Mandala Motif</option>
                <option value="floral">Botanical Floral Vines</option>
                <option value="royal-jali">Royal Palace Jali Frame</option>
                <option value="custom">Custom Image URL</option>
              </select>
              {guestConfig.sections.celebrationsBgStyle === 'custom' && (
                <div className="mt-2">
                  <Input
                    label="Celebrations Background Image URL"
                    value={guestConfig.sections.celebrationsBgImageUrl}
                    onChange={(e) =>
                      setGuestConfig((prev) => ({
                        ...prev,
                        sections: {
                          ...prev.sections,
                          celebrationsBgImageUrl: e.target.value,
                        },
                      }))
                    }
                    placeholder="https://..."
                  />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-ivory-300 bg-ivory-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-900">
                <ImageIcon className="h-4 w-4 text-maroon-700" />
                Couple / Cover Photograph
              </span>
              {coverImageSettings.autoDetectedFocal && coverImageUrl && (
                <Badge variant="gold">
                  <Sparkles className="h-3 w-3" /> Face-Centered
                </Badge>
              )}
            </div>

            {coverImageUrl && (
              <div className="flex items-center gap-3 rounded-xl border border-ivory-300 bg-white p-2.5">
                <div className="w-20 shrink-0 overflow-hidden rounded-lg">
                  <CoverPhotoFrame
                    src={coverImageUrl}
                    alt="Current cover thumbnail"
                    settings={{ ...coverImageSettings, layout: 'framed', aspectPreset: 'square' }}
                    accentColor={standardPalette.accent}
                    surfaceColor={standardPalette.surface}
                    testId="designer-cover-thumbnail"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1 text-xs text-ink-700">
                  <p className="truncate font-medium text-maroon-900">
                    {coverImageSettings.naturalWidth && coverImageSettings.naturalHeight
                      ? `${coverImageSettings.naturalWidth}×${coverImageSettings.naturalHeight}px`
                      : 'Custom cover image'}
                  </p>
                  <p className="text-[11px] text-ink-500">
                    Focus X {Math.round(coverImageSettings.focalX)}% · Y{' '}
                    {Math.round(coverImageSettings.focalY)}% · {coverImageSettings.zoom.toFixed(2)}x
                  </p>
                  <p className="text-[11px] capitalize text-ink-500">
                    Layout: {coverImageSettings.layout.replace('-', ' ')}
                  </p>
                </div>
              </div>
            )}

            {uploadProgress !== null && (
              <div className="space-y-1" role="status" aria-live="polite">
                <div className="flex justify-between text-xs font-medium text-maroon-900">
                  <span>Uploading original photo...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-ivory-200">
                  <div
                    className="h-full bg-maroon-800 transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {uploadWarning && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>{uploadWarning}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadProgress !== null}
              >
                <Upload className="h-3.5 w-3.5" />
                {coverImageUrl ? 'Replace Photo' : 'Upload Cover Photo'}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                aria-label="Upload Cover Photo (JPG/PNG/WebP)"
                accept="image/jpeg,image/png,image/webp"
                className="visually-hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) handleUploadCover(file);
                }}
              />

              {coverImageUrl && (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setCropModalOpen(true)}
                  >
                    <Crop className="h-3.5 w-3.5" /> Adjust Photo
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveCoverPhoto}
                    disabled={busy}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-700" /> Remove Photo
                  </Button>
                </>
              )}
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-ink-800">Cover Photo Layout Preset</p>
              <div className="grid grid-cols-2 gap-1.5">
                {LAYOUT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setCoverImageSettings((prev) =>
                        normalizeCoverImageSettings(
                          { ...prev, layout: preset.id },
                          coverImageUrl || null,
                        ),
                      )
                    }
                    className={`min-h-[36px] rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      coverImageSettings.layout === preset.id
                        ? 'border-maroon-800 bg-maroon-800 text-white'
                        : 'border-ivory-300 bg-white text-ink-800 hover:bg-ivory-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Or paste external Cover Image URL"
              value={coverImageUrl}
              onChange={(e) => {
                const nextUrl = e.target.value;
                setCoverImageUrl(nextUrl);
                setCoverImageSettings((prev) =>
                  normalizeCoverImageSettings(
                    { ...prev, originalImageUrl: nextUrl || null },
                    nextUrl || null,
                  ),
                );
              }}
              hint="JPG, PNG, or WebP up to 5 MB. Original resolution is preserved cleanly."
            />
          </div>

          {isRamMandir ? (
            <VisualSectionEditor
              activeEventId={activeEventId}
              config={templateConfig}
              onChange={(nextCfg) =>
                pushHistory(
                  visibleSections,
                  cardBackground,
                  textContrastColor,
                  envelopeConfig,
                  cardConfig,
                  heroConfig,
                  nextCfg,
                  palette,
                )
              }
              onSyncPalette={(nextPal) =>
                pushHistory(
                  visibleSections,
                  cardBackground,
                  textContrastColor,
                  envelopeConfig,
                  cardConfig,
                  heroConfig,
                  templateConfig,
                  nextPal,
                )
              }
              visibleSections={visibleSections}
              onChangeVisibleSections={(nextVis) =>
                pushHistory(
                  nextVis,
                  cardBackground,
                  textContrastColor,
                  envelopeConfig,
                  cardConfig,
                  heroConfig,
                  templateConfig,
                  palette,
                )
              }
              functions={design?.event?.functions || []}
            />
          ) : (
            <div className="space-y-3 rounded-2xl border border-ivory-300 bg-ivory-50/70 p-4">
              <p className="text-sm font-semibold text-maroon-900">
                Sacred Crest &amp; Emerald Ornaments
              </p>
              <div>
                <p className="mb-1.5 text-xs font-semibold text-ink-800">Sacred Crest / Seal</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'om', label: 'Om' },
                      { id: 'ganesha', label: 'Lotus' },
                      { id: 'mandala', label: 'Mandala' },
                      { id: 'rings', label: 'Rings' },
                      { id: 'mono', label: 'Monogram' },
                    ] as Array<{ id: SacredCrestType; label: string }>
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={guestConfig.sections.sacredCrest === c.id}
                      onClick={() =>
                        setGuestConfig((prev) => ({
                          ...prev,
                          sections: { ...prev.sections, sacredCrest: c.id },
                        }))
                      }
                      className={`min-h-[38px] rounded-xl border px-2 py-1.5 text-xs font-semibold transition-colors ${
                        guestConfig.sections.sacredCrest === c.id
                          ? 'border-[#084c3e] bg-[#084c3e] text-[#fffdf8]'
                          : 'border-ivory-300 bg-white text-ink-800 hover:bg-ivory-100'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    ['showEnvelopeAnimation', '3D Emerald Box Intro'],
                    ['showMarbleVeining', 'Marble Veining'],
                    ['showCornerFlorals', 'Jasmine & Rose Florals'],
                    ['showHangingLanterns', 'Hanging Gold Lanterns'],
                    ['showCelebrationPetals', 'Celebration Petals'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex min-h-[38px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-ivory-300 bg-white px-3 py-1.5 text-xs font-medium text-ink-900"
                  >
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(guestConfig.sections[key])}
                      onChange={(e) =>
                        setGuestConfig((prev) => ({
                          ...prev,
                          sections: { ...prev.sections, [key]: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 accent-[#084c3e]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          <CardBackgroundEditor
            activeEventId={activeEventId}
            config={cardBackground}
            currentTextColor={effectivePalette.text}
            fallbackBgColor={effectivePalette.background || standardPalette.background}
            onChange={(nextBg) => {
              pushHistory(visibleSections, nextBg, textContrastColor);
              if (nextBg.mode !== 'default' && previewStage === 'envelope') {
                setPreviewStage('invitation');
              }
            }}
            onApplySuggestedTextColor={(suggestedHex) => {
              pushHistory(visibleSections, cardBackground, suggestedHex);
            }}
          />

          <BackgroundMusicPanel
            eventId={activeEventId}
            value={backgroundMusic}
            onChange={(nextMusic) => setBackgroundMusic(nextMusic)}
            compact
          />

          <div>
            <p className="text-sm font-medium text-ink-900">Visible Sections</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {Object.entries(visibleSections).map(([key, enabled]) => (
                <label key={key} className="flex items-center gap-2 text-xs capitalize">
                  <input
                    type="checkbox"
                    checked={Boolean(enabled)}
                    onChange={(e) =>
                      setVisibleSections((prev) => ({
                        ...prev,
                        [key]: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-maroon-800"
                  />
                  {key}
                </label>
              ))}
            </div>
          </div>
        </Card>

        {/* LIVE PREVIEW PANEL */}
        <div className="space-y-3 xl:col-span-7">
          <div className="flex items-center justify-between rounded-2xl border border-ivory-300 bg-white px-4 py-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Live Preview
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewStage('envelope')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                  previewStage === 'envelope'
                    ? 'bg-gold-500 text-ink-900 font-semibold'
                    : 'text-ink-700 hover:bg-ivory-100'
                }`}
              >
                <MailOpen className="h-3.5 w-3.5" /> Envelope
              </button>
              <button
                type="button"
                onClick={() => setPreviewStage('invitation')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                  previewStage === 'invitation'
                    ? 'bg-gold-500 text-ink-900 font-semibold'
                    : 'text-ink-700 hover:bg-ivory-100'
                }`}
              >
                Invitation
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('desktop')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                  previewMode === 'desktop'
                    ? 'bg-maroon-800 text-white'
                    : 'text-ink-700 hover:bg-ivory-100'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('mobile')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                  previewMode === 'mobile'
                    ? 'bg-maroon-800 text-white'
                    : 'text-ink-700 hover:bg-ivory-100'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" /> Mobile
              </button>
            </div>
          </div>

          <div className="flex justify-center rounded-2xl border border-ivory-300 bg-ivory-200/70 p-4">
            <div
              tabIndex={0}
              role="region"
              aria-label="Invitation live preview"
              className={`overflow-y-auto rounded-2xl border border-ivory-300 bg-white shadow-2xl transition-all ${
                previewMode === 'mobile' ? 'h-[680px] w-[390px]' : 'max-h-[760px] w-full'
              }`}
            >
              {previewData ? (
                <InvitationRenderer
                  data={previewData}
                  compact={previewMode === 'mobile'}
                  guestConfigOverride={guestConfig}
                  forceEnvelopePreview={previewStage === 'envelope'}
                  skipEnvelopeGate={previewStage === 'invitation'}
                  introKey={`designer-${activeEventId}`}
                />
              ) : (
                <div className="p-10 text-center text-sm text-ink-500">Loading preview...</div>
              )}
            </div>
          </div>
        </div>
      </div>
      )}

      {coverImageUrl && (
        <PhotoCropEditorModal
          open={cropModalOpen}
          onClose={() => setCropModalOpen(false)}
          imageUrl={coverImageSettings.originalImageUrl || coverImageUrl}
          initialSettings={coverImageSettings}
          previewData={previewData}
          onSave={handleSaveCropSettings}
        />
      )}
    </div>
  );
}
