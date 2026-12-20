'use client';

import React from 'react';
import {
  BackgroundMusicConfig,
  CardBackgroundConfig,
  CinematicHeroConfig,
  CoupleNameOrder,
  CoverImageSettings,
  EnvelopeDesignConfig,
  EventGuestExperienceConfig,
  formatEventDate,
  getDefaultGuestExperienceConfig,
  getEffectiveGuestConfig,
  HinduWeddingCardConfig,
  InvitationHostSide,
  isValidHttpUrl,
  normalizeBackgroundMusicConfig,
  normalizeCardBackgroundConfig,
  normalizeCoverImageSettings,
  normalizeGuestExperienceConfig,
  OrderedCoupleNamesResult,
  RAM_MANDIR_THEME_SLUG,
  resolveOrderedCoupleNames,
  TemplateCustomConfig,
} from '@utsavly/shared';
import {
  Calendar,
  CalendarCheck2,
  ChevronDown,
  Gift,
  Heart,
  Mail,
  MapPin,
  Megaphone,
  Navigation,
  Phone,
  Sparkles,
} from 'lucide-react';
import { BackgroundMusicProvider, useInvitationMusic } from '@/components/guest/BackgroundMusicProvider';
import { PoweredByFooter } from '@/components/guest/PoweredByFooter';
import { DressCodeSection } from '@/components/guest/DressCodeSection';
import { FunctionScheduleSection } from '@/components/guest/FunctionScheduleSection';
import { GuestQuickNav, QuickNavItem } from '@/components/guest/GuestQuickNav';
import { InvitationCountdown } from '@/components/guest/InvitationCountdown';
import { InvitationOpeningStage } from '@/components/guest/InvitationOpeningStage';
import { MemoriesGallerySection } from '@/components/guest/MemoriesGallerySection';
import { VenueTravelSection } from '@/components/guest/VenueTravelSection';
import { RamMandirAyodhyaTemplate } from '@/components/templates/ram-mandir-ayodhya';
import { EmeraldIvoryTemplate } from '@/components/templates/royal-mughal-emerald';
import { HinduWeddingGuestView } from '@/components/wedding/HinduWeddingGuestView';
import { CardBackgroundLayer } from './CardBackgroundLayer';
import { CoverPhotoFrame } from './CoverPhotoFrame';

export interface InvitationFunctionView {
  id: string;
  title: string;
  description?: string | null;
  functionDate: string;
  startTime: string;
  endTime?: string | null;
  venueName?: string | null;
  address?: string | null;
  googleMapsUrl?: string | null;
  dressCode?: string | null;
  dressCodeTitle?: string | null;
  dressCodeColors?: string | null;
  dressCodeDescription?: string | null;
  dressCodeImages?: string[];
  imageUrl?: string | null;
  publishedNotes?: string | null;
}

export interface InvitationGiftView {
  id: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  category: string;
  targetAmount?: number | null;
  currency: string;
  externalUrl?: string | null;
  quantity: number;
  allowMultiplePledges: boolean;
  reservedCount: number;
  isFullyReserved: boolean;
  myIntent?: { intentType: 'INTERESTED' | 'RESERVED' | 'PLEDGED'; pledgeAmount?: number | null } | null;
}

export interface InvitationAnnouncementView {
  id: string;
  title: string;
  message: string;
  publishedAt?: string | null;
}

export interface InvitationRenderData {
  event: {
    eventType: string;
    title: string;
    subtitle?: string | null;
    hostNames: string;
    honoreePrimaryName?: string | null;
    honoreeSecondaryName?: string | null;
    familyNames?: string | null;
    description?: string | null;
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
  };
  design: {
    themeSlug: string;
    headline: string;
    subheadline?: string | null;
    invitationMessage: string;
    coupleOrHostNames: string;
    hostSide?: string | null;
    coupleNameOrder?: string | null;
    orderedCoupleNames?: OrderedCoupleNamesResult | null;
    activeVariant?: {
      id: string;
      variantKey: string;
      label: string;
      hostSide: InvitationHostSide;
      coupleNameOrder: CoupleNameOrder;
    } | null;
    familyBlessings?: string | null;
    customPalette?: {
      background?: string;
      surface?: string;
      primary?: string;
      secondary?: string;
      accent?: string;
      text?: string;
    };
    customFonts?: {
      heading?: string;
      body?: string;
    };
    coverImageUrl?: string | null;
    coverImageSettings?: Partial<CoverImageSettings> | null;
    galleryImageUrls?: string[];
    visibleSections?: Record<string, boolean>;
    templateConfig?: Partial<TemplateCustomConfig> | null;
    cardBackground?: Partial<CardBackgroundConfig> | null;
    envelopeConfig?: Partial<EnvelopeDesignConfig> | null;
    cardConfig?: Partial<HinduWeddingCardConfig> | null;
    heroConfig?: Partial<CinematicHeroConfig> | null;
    backgroundMusic?: Partial<BackgroundMusicConfig> | null;
  };
  household?: {
    householdName: string;
    maxAttendees?: number;
  };
  guestConfig?: EventGuestExperienceConfig;
  functions: InvitationFunctionView[];
  venues: Array<{
    id: string;
    name: string;
    addressLine: string;
    city?: string | null;
    state?: string | null;
    googleMapsUrl?: string | null;
    landmark?: string | null;
    parkingNotes?: string | null;
  }>;
  announcements: InvitationAnnouncementView[];
  gifts: InvitationGiftView[];
  earlyRsvpPrefill?: {
    id: string;
    responseStatus: 'PLANNING_TO_ATTEND' | 'TENTATIVE' | 'UNABLE_TO_ATTEND';
    suggestedFinalStatus: 'ACCEPTED' | 'MAYBE' | 'DECLINED';
    adultsCount: number;
    childrenCount: number;
    expectedArrivalDate?: string | null;
    guestMessage?: string | null;
    rsvpStage: 'SAVE_THE_DATE';
    respondedAt: string;
  } | null;
}

function formatDateInTz(iso: string, tz: string) {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: tz || 'Asia/Kolkata',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toDateString();
  }
}

function parseHeroCoupleNames(
  coupleOrHostNames: string,
  primary?: string | null,
  secondary?: string | null,
): { first: string; second: string | null } {
  if (primary && secondary) {
    return { first: primary.trim(), second: secondary.trim() };
  }
  const parts = coupleOrHostNames
    .split(/\s+(?:&|weds|and)\s+/i)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return { first: parts[0], second: parts[1] };
  }
  return { first: coupleOrHostNames.trim(), second: null };
}

export interface InvitationRendererProps {
  data: InvitationRenderData;
  rsvpSlot?: React.ReactNode;
  onGiftAction?: (giftId: string, intentType: 'INTERESTED' | 'RESERVED' | 'PLEDGED') => void;
  giftBusyId?: string | null;
  compact?: boolean;
  demoBadge?: string;
  introKey?: string;
  guestConfigOverride?: EventGuestExperienceConfig;
  forceEnvelopePreview?: boolean;
  skipEnvelopeGate?: boolean;
}

export function InvitationRenderer(props: InvitationRendererProps) {
  const { data, compact = false, introKey = 'default', forceEnvelopePreview = false, skipEnvelopeGate = false } = props;
  const activeEventKey = (data.event as { id?: string; slug?: string })?.id || (data.event as { slug?: string })?.slug || introKey;
  const cardPalette = data.design?.cardConfig?.enabled ? data.design.cardConfig.palette : undefined;
  const themePalette = data.design?.customPalette;
  const primaryColor = cardPalette?.primary || themePalette?.primary || '#5C1124';
  const accentColor = cardPalette?.accent || themePalette?.accent || '#C99846';
  const surfaceColor = cardPalette?.surface || themePalette?.surface || '#FFFDF8';

  // Legacy templateConfig.audio fallback if newer backgroundMusic has not been saved yet
  const legacyAudio = data.design?.templateConfig?.audio;
  const effectiveMusicConfig: Partial<BackgroundMusicConfig> | null | undefined =
    data.design?.backgroundMusic
      ? data.design.backgroundMusic
      : legacyAudio?.enabled && legacyAudio.trackUrl
        ? {
            musicEnabled: true,
            musicSource: 'external',
            musicUrl: legacyAudio.trackUrl,
            musicTitle: legacyAudio.trackTitle || 'Celebration Music',
            musicVolume: legacyAudio.volume ?? 65,
            musicLoop: true,
            musicFadeIn: true,
          }
        : undefined;

  const content =
    props.data.design.themeSlug === RAM_MANDIR_THEME_SLUG ? (
      <RamMandirAyodhyaTemplate {...props} />
    ) : props.data?.design?.cardConfig?.enabled ? (
      <HinduWeddingGuestView {...props} />
    ) : (
      <EmeraldIvoryTemplate {...props} />
    );

  return (
    <BackgroundMusicProvider
      eventKey={activeEventKey}
      musicConfig={effectiveMusicConfig}
      primaryColor={primaryColor}
      accentColor={accentColor}
      surfaceColor={surfaceColor}
      hideControl={Boolean(compact || forceEnvelopePreview)}
      autoAttemptStart={Boolean(skipEnvelopeGate)}
    >
      {content}
    </BackgroundMusicProvider>
  );
}

function CoreInvitationRenderer({
  data,
  rsvpSlot,
  onGiftAction,
  giftBusyId,
  compact = false,
  demoBadge,
  introKey = 'default',
  guestConfigOverride,
  forceEnvelopePreview = false,
  skipEnvelopeGate = false,
}: InvitationRendererProps) {
  const { event, design, household, functions, venues, announcements, gifts } = data;
  const { triggerStartFromInteraction } = useInvitationMusic();

  const effectiveConfig = getEffectiveGuestConfig(
    guestConfigOverride
      ? normalizeGuestExperienceConfig(guestConfigOverride, event.eventType)
      : data.guestConfig
        ? normalizeGuestExperienceConfig(data.guestConfig, event.eventType)
        : getDefaultGuestExperienceConfig(event.eventType),
  );
  const cfgSec = effectiveConfig.sections;
  const cfgRsvp = effectiveConfig.rsvp;

  const effectiveMainEventDate = event.mainEventDate || event.startDate;
  const formattedMainEventDate =
    formatEventDate(effectiveMainEventDate, event.timezone) ||
    formatDateInTz(effectiveMainEventDate, event.timezone);

  const sections = design.visibleSections || {
    hero: true,
    story: true,
    functions: true,
    venue: true,
    travel: true,
    rsvp: true,
    wishlist: true,
    announcements: true,
    contacts: true,
  };

  const palette = {
    background: design.customPalette?.background || '#FAF5EE',
    surface: design.customPalette?.surface || '#FFFFFF',
    primary: design.customPalette?.primary || '#5C1124',
    secondary: design.customPalette?.secondary || '#8A1C33',
    accent: design.customPalette?.accent || '#C69749',
    text: design.customPalette?.text || '#24181B',
  };

  const slug = design.themeSlug;
  const isRoyal = slug === 'royal-indian-wedding';
  const isMinimal = slug === 'minimal-luxury';
  const isFloral = slug === 'floral-garden';
  const isModern = slug === 'modern-indian';
  const isSanskriti = slug === 'traditional-sanskriti';
  const isBirthday = slug === 'festive-birthday-bloom';
  const isAnniversary = slug === 'golden-milestone-anniversary';

  const heroArtMap: Record<string, string> = {
    'royal-indian-wedding': '/images/themes/royal-indian.jpg',
    'minimal-luxury': '/images/themes/minimal-luxury.svg',
    'floral-garden': '/images/themes/floral-garden.jpg',
    'modern-indian': '/images/themes/modern-indian.jpg',
    'traditional-sanskriti': '/images/themes/traditional-sanskriti.svg',
    'festive-birthday-bloom': '/images/themes/birthday-bloom.svg',
    'golden-milestone-anniversary': '/images/themes/anniversary-gold.svg',
  };

  const coverImg = design.coverImageUrl || heroArtMap[slug] || '/images/hero-indian-wedding.jpg';
  const coverSettings = normalizeCoverImageSettings(
    design.coverImageSettings,
    design.coverImageUrl || null,
  );
  const cardBg = normalizeCardBackgroundConfig(design.cardBackground);
  const hasCustomCardBg = cardBg.mode !== 'default';

  // Full guest experience defaults to full-bleed background hero unless host explicitly picked framed/portrait-hero
  const isBackgroundLayout = Boolean(coverImg) && coverSettings.layout === 'background';
  const showFullBleedBackdrop = !hasCustomCardBg && !compact && Boolean(coverImg);
  const useLightHeaderText = hasCustomCardBg
    ? false
    : isRoyal || isModern || isBackgroundLayout || showFullBleedBackdrop;

  const resolvedCouple =
    design.orderedCoupleNames ||
    resolveOrderedCoupleNames({
      brideName: event.honoreeSecondaryName,
      groomName: event.honoreePrimaryName,
      hostSide: design.hostSide ?? event.defaultHostSide,
      coupleNameOrder: design.coupleNameOrder ?? event.defaultCoupleNameOrder,
      fallbackCombined: design.coupleOrHostNames,
      preserveLegacyWhenUnset: true,
    });
  const effectiveCoupleFirst = resolvedCouple.firstName;
  const effectiveCoupleSecond = resolvedCouple.secondName || null;
  const hasExplicitOrdering = Boolean(
    design.orderedCoupleNames ||
      design.hostSide ||
      design.coupleNameOrder ||
      event.defaultHostSide ||
      event.defaultCoupleNameOrder,
  );
  const { first: heroFirst, second: heroSecond } = parseHeroCoupleNames(
    hasExplicitOrdering ? resolvedCouple.combined : design.coupleOrHostNames,
    hasExplicitOrdering ? effectiveCoupleFirst : event.honoreePrimaryName,
    hasExplicitOrdering ? effectiveCoupleSecond : event.honoreeSecondaryName,
  );
  const isWeddingCouple = event.eventType === 'WEDDING' && Boolean(heroSecond);

  const hasCoupleStory = cfgSec.showCoupleStory && Boolean(event.description && event.description.trim());
  const hasPhotoGallery =
    cfgSec.showGallery && Boolean(design.galleryImageUrls && design.galleryImageUrls.length > 0);
  const hasMemories = hasCoupleStory || hasPhotoGallery;

  const showOpeningStage =
    (forceEnvelopePreview || !compact) &&
    (cfgSec.showPersonalizedWelcome || cfgSec.showEnvelopeAnimation);
  const shouldGateContentBehindEnvelope =
    showOpeningStage && cfgSec.showEnvelopeAnimation && !forceEnvelopePreview && !skipEnvelopeGate;

  const [envelopeOpened, setEnvelopeOpened] = React.useState<boolean>(() => {
    if (forceEnvelopePreview) return false;
    if (!shouldGateContentBehindEnvelope) return true;
    return false;
  });

  React.useEffect(() => {
    if (forceEnvelopePreview) {
      setEnvelopeOpened(false);
      return;
    }
    if (!shouldGateContentBehindEnvelope) {
      setEnvelopeOpened(true);
      return;
    }
    try {
      const seen =
        window.sessionStorage.getItem(`utsavly_intro_seen_${introKey}`) === '1' ||
        window.localStorage.getItem(`utsavly_intro_seen_${introKey}`) === '1';
      if (seen) {
        setEnvelopeOpened(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [introKey, forceEnvelopePreview, shouldGateContentBehindEnvelope]);

  // Prevent accidental page scrolling past the locked envelope on guest pages
  React.useEffect(() => {
    if (forceEnvelopePreview || !shouldGateContentBehindEnvelope || envelopeOpened) return;
    if (typeof document === 'undefined') return;
    const isAdminPreview = introKey.startsWith('admin-preview-') || introKey.startsWith('designer-');
    if (isAdminPreview) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [forceEnvelopePreview, shouldGateContentBehindEnvelope, envelopeOpened, introKey]);

  const showInvitationBody = !forceEnvelopePreview && (!shouldGateContentBehindEnvelope || envelopeOpened);

  const resolvedEnvelopeFamilyName = cfgSec.showEnvelopeFamilyName
    ? (cfgSec.envelopeFamilyNameText?.trim() || household?.householdName?.trim() || '')
    : '';
  const validEventDirectionsUrl = isValidHttpUrl(event.directionsUrl)
    ? event.directionsUrl!.trim()
    : null;
  const showMainHero = sections.hero !== false && cfgSec.showMainCover;
  const showFunctionsBlock = sections.functions !== false && cfgSec.showFunctions && functions.length > 0;
  const showDressCodeBlock = cfgSec.showDressCode && functions.length > 0;
  const showVenueBlock =
    sections.venue !== false &&
    cfgSec.showVenue &&
    (venues.length > 0 ||
      Boolean(validEventDirectionsUrl || event.directionsNotes || event.parkingNotes || event.primaryVenueName));
  const showTravelNotes = sections.travel !== false && cfgSec.showTravel && Boolean(event.travelNotes?.trim());
  const showHospitalityInfo =
    cfgSec.showHospitality || cfgSec.showAccommodation || cfgSec.showPickupDrop;
  const showTravelNav = cfgSec.showTravel || cfgRsvp.collectTravelInfo;
  const showGiftsBlock = sections.wishlist !== false && cfgSec.showGifts && gifts.length > 0;
  const showContactsBlock =
    sections.contacts !== false &&
    cfgSec.showContactInformation &&
    Boolean(event.guestContactPhone || event.guestContactEmail);

  const navItems: QuickNavItem[] = [
    ...(showMainHero ? [{ id: 'invitation-hero', label: 'Invitation' }] : []),
    ...(showFunctionsBlock ? [{ id: 'celebrations-section', label: 'Celebrations' }] : []),
    ...(showVenueBlock ? [{ id: 'venue-section', label: 'Venue' }] : []),
    ...(showTravelNav
      ? [
          {
            id: cfgRsvp.collectTravelInfo && rsvpSlot ? 'travel-rsvp-anchor' : 'travel-section',
            label: 'Travel',
          },
        ]
      : []),
    ...(showHospitalityInfo ? [{ id: 'hospitality-section', label: 'Hospitality' }] : []),
    ...(showGiftsBlock ? [{ id: 'wishlist-section', label: 'Gifts' }] : []),
  ];

  const primaryMapsUrl = showVenueBlock
    ? validEventDirectionsUrl ||
      venues.find((v) => isValidHttpUrl(v.googleMapsUrl))?.googleMapsUrl?.trim() ||
      null
    : null;

  return (
    <div
      style={{
        backgroundColor: palette.background,
        color: palette.text,
      }}
      className="min-h-full w-full transition-colors"
    >
      {demoBadge && (
        <div
          className="px-4 py-2 text-center text-xs font-semibold tracking-wide text-white"
          style={{ backgroundColor: palette.secondary }}
        >
          {demoBadge}
        </div>
      )}

      {/* SCREEN 1 & 2: FULL-SCREEN GANESH WELCOME, COUPLE HANDS & INTERACTIVE ENVELOPE */}
      {showOpeningStage && !skipEnvelopeGate && (
        <InvitationOpeningStage
          introKey={introKey}
          eventType={event.eventType}
          coupleOrHostNames={design.coupleOrHostNames}
          honoreePrimaryName={event.honoreePrimaryName}
          honoreeSecondaryName={event.honoreeSecondaryName}
          householdName={resolvedEnvelopeFamilyName || undefined}
          headline={design.headline}
          familyBlessings={design.familyBlessings || event.familyNames}
          eventDateLabel={formattedMainEventDate}
          cityLabel={event.city}
          showWelcome={cfgSec.showPersonalizedWelcome}
          showGaneshBlessing={cfgSec.showGaneshBlessing}
          showCoupleHandsAnimation={cfgSec.showCoupleHandsAnimation}
          coupleHandsMediaType={cfgSec.coupleHandsMediaType}
          coupleHandsMediaUrl={cfgSec.coupleHandsMediaUrl}
          coupleHandsPosterUrl={cfgSec.coupleHandsPosterUrl}
          showEnvelope={cfgSec.showEnvelopeAnimation}
          showFamilyDetails={cfgSec.showFamilyDetails}
          showEnvelopeFamilyName={cfgSec.showEnvelopeFamilyName}
          coupleNameFormat={cfgSec.coupleNameFormat}
          customCoupleSeparator={cfgSec.customCoupleSeparator}
          forcePreviewOpen={forceEnvelopePreview ? false : undefined}
          onOpenedChange={(nextOpened) => setEnvelopeOpened(nextOpened)}
          primaryColor={palette.primary}
          secondaryColor={palette.secondary}
          accentColor={palette.accent}
          surfaceColor={palette.surface}
          textColor={palette.text}
          onStartMusic={triggerStartFromInteraction}
        />
      )}

      {showInvitationBody && (
        <>
          {/* RESPONSIVE INVITATION MENU */}
          {!compact && (
            <GuestQuickNav
              brandLabel={
                isWeddingCouple && heroSecond
                  ? `${heroFirst} & ${heroSecond}`
                  : design.coupleOrHostNames
              }
              items={navItems}
              hasRsvp={Boolean(sections.rsvp !== false && rsvpSlot)}
              primaryColor={palette.primary}
              accentColor={palette.accent}
              surfaceColor={palette.surface}
              textColor={palette.text}
            />
          )}

          {/* SCREEN 3: FULL-SCREEN FULL-BLEED WEDDING COVER / HERO */}
          {showMainHero && (
        <header
          id="invitation-hero"
          className={
            compact
              ? isBackgroundLayout
                ? 'scroll-mt-16 relative flex min-h-[420px] flex-col justify-end overflow-hidden px-5 pb-10 pt-32 text-center'
                : 'scroll-mt-16 relative overflow-hidden px-5 py-10 text-center'
              : 'scroll-mt-16 relative flex min-h-[92dvh] w-full flex-col items-center justify-center overflow-hidden px-5 py-14 text-center sm:px-8'
          }
          style={{
            backgroundColor: hasCustomCardBg
              ? 'transparent'
              : useLightHeaderText
                ? palette.primary
                : palette.background,
            color: hasCustomCardBg ? palette.text : useLightHeaderText ? '#FFFDF8' : palette.text,
            borderBottom: `4px solid ${palette.accent}`,
          }}
        >
          {/* Layer 1: Custom Card Background Layer */}
          {hasCustomCardBg && <CardBackgroundLayer config={cardBg} />}

          {/* Full-bleed background photograph (when default card background is active) */}
          {!hasCustomCardBg && (isBackgroundLayout || showFullBleedBackdrop) && coverImg && (
            <>
              <div className="absolute inset-0">
                {isBackgroundLayout ? (
                  <CoverPhotoFrame
                    src={coverImg}
                    alt={design.coupleOrHostNames}
                    settings={coverSettings}
                    accentColor={palette.accent}
                    surfaceColor={palette.primary}
                    isMinimal={isMinimal}
                  />
                ) : (
                  <img
                    src={coverImg}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-cover"
                    style={{
                      objectPosition: `${coverSettings.focalX}% ${coverSettings.focalY}%`,
                    }}
                  />
                )}
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(18,8,12,0.42) 0%, rgba(18,8,12,0.52) 45%, rgba(18,8,12,0.84) 100%)',
                }}
              />
            </>
          )}

          {/* Subtle ornamental corner frame on full-screen hero */}
          {!compact && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-3xl border opacity-35 sm:inset-8"
              style={{ borderColor: palette.accent }}
            />
          )}

          <div
            className={`relative z-10 mx-auto w-full ${
              !isBackgroundLayout && coverImg && !compact
                ? 'grid max-w-5xl items-center gap-8 md:grid-cols-12'
                : 'max-w-3xl'
            }`}
          >
            <div
              className={
                !isBackgroundLayout && coverImg && !compact
                  ? 'text-center md:col-span-7 md:text-left'
                  : 'text-center'
              }
            >
              {isSanskriti && (
                <div
                  className="mb-4 inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em]"
                  style={{ color: '#F8EED8' }}
                >
                  <span>Shubh Aamantran</span>
                </div>
              )}

              {isFloral && (
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1 text-xs font-medium uppercase tracking-wider text-ivory-50">
                  <Sparkles className="h-3.5 w-3.5" />
                  Botanical Celebration
                </div>
              )}

              {isBirthday && (
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-ivory-50">
                  <Sparkles className="h-3.5 w-3.5" />
                  Birthday Celebration
                </div>
              )}

              {isAnniversary && (
                <div
                  className="mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-ivory-50"
                  style={{ borderColor: palette.accent }}
                >
                  <Heart className="h-3.5 w-3.5" />
                  Milestone Anniversary
                </div>
              )}

              {cfgSec.showEnvelopeFamilyName && resolvedEnvelopeFamilyName && (
                <p
                  className="mb-4 inline-block rounded-full border px-4 py-1.5 text-xs font-medium tracking-wide"
                  style={{
                    backgroundColor: useLightHeaderText
                      ? 'rgba(20,10,14,0.52)'
                      : 'rgba(92,17,36,0.08)',
                    borderColor: `${palette.accent}88`,
                    color: useLightHeaderText ? '#F8EED8' : palette.primary,
                  }}
                >
                  Personal Invitation for {resolvedEnvelopeFamilyName}
                </p>
              )}

              {cfgSec.showHostInvitationName && cfgSec.hostDisplayName.trim() ? (
                <div className="mb-3 space-y-1">
                  <p
                    className="font-serif text-lg font-semibold tracking-wide sm:text-2xl"
                    style={{ color: useLightHeaderText ? '#F3D492' : palette.primary }}
                  >
                    {cfgSec.hostDisplayName.trim()}
                  </p>
                  <p
                    className="text-xs font-semibold uppercase tracking-[0.26em] opacity-95"
                    style={{ color: useLightHeaderText ? '#FAF5EE' : palette.secondary }}
                  >
                    {cfgSec.hostInvitePhrase?.trim() || 'Cordially invites you to'}
                  </p>
                </div>
              ) : (design.subheadline || event.subtitle) ? (
                <p
                  className="text-xs font-semibold uppercase tracking-[0.28em]"
                  style={{ color: useLightHeaderText ? '#F3D492' : palette.primary }}
                >
                  {design.subheadline || event.subtitle}
                </p>
              ) : null}

              {isWeddingCouple && heroSecond ? (
                <h1
                  className={`utsavly-fade-up mt-4 font-serif font-semibold uppercase leading-[0.98] tracking-[0.06em] ${
                    compact ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-7xl'
                  }`}
                  style={{ color: useLightHeaderText ? '#FFFDF8' : palette.primary }}
                >
                  <span className="block">{heroFirst}</span>
                  <span
                    className="my-2 block font-serif text-lg font-medium italic tracking-[0.35em] sm:text-2xl"
                    style={{ color: palette.accent }}
                  >
                    WEDS
                  </span>
                  <span className="block">{heroSecond}</span>
                </h1>
              ) : (
                <h1
                  className={`utsavly-fade-up mt-3 font-serif font-semibold leading-tight ${
                    compact ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-6xl'
                  }`}
                  style={{ color: useLightHeaderText ? '#FFFDF8' : palette.primary }}
                >
                  {design.coupleOrHostNames}
                </h1>
              )}

              {cfgSec.showFamilyDetails && (design.familyBlessings || event.familyNames) && (
                <p
                  className="mt-4 max-w-xl text-sm leading-relaxed opacity-95"
                  style={{ color: useLightHeaderText ? '#F5ECE0' : palette.text }}
                >
                  {design.familyBlessings || event.familyNames}
                </p>
              )}

              <div
                className={`mt-6 inline-flex flex-wrap items-center justify-center gap-4 rounded-2xl border px-5 py-3 text-sm ${
                  isMinimal ? 'rounded-none border-x-0' : ''
                }`}
                style={{
                  borderColor: useLightHeaderText ? 'rgba(228,198,135,0.55)' : palette.accent,
                  backgroundColor: useLightHeaderText
                    ? 'rgba(18,8,12,0.62)'
                    : palette.surface,
                  color: useLightHeaderText ? '#FAF5EE' : palette.text,
                }}
              >
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Calendar className="h-4 w-4 shrink-0" style={{ color: palette.accent }} />
                  {formattedMainEventDate}
                </span>
                {(event.primaryVenueName || event.city) && (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <MapPin className="h-4 w-4 shrink-0" style={{ color: palette.accent }} />
                    {[event.primaryVenueName, event.city].filter(Boolean).join(', ')}
                  </span>
                )}
              </div>
            </div>

            {coverImg && (!isBackgroundLayout || hasCustomCardBg) && (
              <div className={!compact ? 'md:col-span-5' : 'mt-7'}>
                <CoverPhotoFrame
                  src={coverImg}
                  alt={design.coupleOrHostNames}
                  settings={coverSettings}
                  accentColor={palette.accent}
                  surfaceColor={palette.surface}
                  isMinimal={isMinimal}
                />
              </div>
            )}
          </div>

          {!compact && (
            <a
              href="#invitation-details-start"
              className="relative z-10 mt-10 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/35 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-50 transition-colors hover:bg-black/55"
            >
              <span>Scroll to Explore</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </a>
          )}
        </header>
      )}

      {/* PAGE-LIKE VERTICAL SECTIONS */}
      <div id="invitation-details-start" className="mx-auto max-w-4xl space-y-14 px-4 py-12 sm:px-6 sm:py-16">
        {/* INVITATION MESSAGE */}
        {sections.story !== false && design.invitationMessage && (
          <section
            id="invitation-story"
            className={`relative overflow-hidden scroll-mt-16 p-6 text-center sm:p-10 ${
              isMinimal ? 'border-y bg-transparent' : 'rounded-3xl border shadow-card'
            }`}
            style={{
              backgroundColor: hasCustomCardBg
                ? 'transparent'
                : isMinimal
                  ? 'transparent'
                  : palette.surface,
              borderColor: isMinimal ? palette.accent : `${palette.accent}55`,
            }}
          >
            {hasCustomCardBg && <CardBackgroundLayer config={cardBg} />}
            <div className="relative z-10">
              <h2 className="font-serif text-3xl font-semibold sm:text-4xl" style={{ color: palette.primary }}>
                {design.headline || 'With Warmth & Joy'}
              </h2>
              <p className="mx-auto mt-3 max-w-2xl whitespace-pre-line text-base leading-relaxed opacity-90">
                {design.invitationMessage}
              </p>
            </div>
          </section>
        )}

        {/* LIVE EVENT COUNTDOWN */}
        {!compact && cfgSec.showCountdown && (
          <div id="countdown-section" className="scroll-mt-16">
            <InvitationCountdown
              startDate={effectiveMainEventDate}
              endDate={event.endDate}
              coupleOrHostNames={design.coupleOrHostNames}
              primaryColor={palette.primary}
              accentColor={palette.accent}
              surfaceColor={palette.surface}
              textColor={palette.text}
            />
          </div>
        )}

        {/* ANNOUNCEMENTS */}
        {sections.announcements !== false && announcements.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Megaphone className="h-5 w-5" style={{ color: palette.secondary }} />
              <h2 className="font-serif text-2xl font-semibold" style={{ color: palette.primary }}>
                Latest Updates from Family
              </h2>
            </div>
            <div className="space-y-3">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-2xl border-l-4 p-4 shadow-sm"
                  style={{
                    backgroundColor: palette.surface,
                    borderColor: palette.accent,
                  }}
                >
                  <h3 className="text-base font-semibold" style={{ color: palette.primary }}>
                    {a.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed opacity-90">{a.message}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* SCREEN 4: CELEBRATIONS / FUNCTIONS */}
        {showFunctionsBlock && (
          <FunctionScheduleSection
            functions={functions}
            eventTitle={event.title}
            timezone={event.timezone}
            bgStyle={cfgSec.celebrationsBgStyle}
            bgImageUrl={cfgSec.celebrationsBgImageUrl}
            bgOpacity={cfgSec.celebrationsBgOpacity}
            primaryColor={palette.primary}
            secondaryColor={palette.secondary}
            accentColor={palette.accent}
            surfaceColor={palette.surface}
            textColor={palette.text}
          />
        )}

        {/* DRESS CODE & PREPARATION */}
        {showDressCodeBlock && (
          <DressCodeSection
            functions={functions}
            timezone={event.timezone}
            primaryColor={palette.primary}
            secondaryColor={palette.secondary}
            accentColor={palette.accent}
            surfaceColor={palette.surface}
            textColor={palette.text}
          />
        )}

        {/* SCREEN 5: VENUE, TRAVEL & HOSPITALITY */}
        {(showVenueBlock || showTravelNotes || showHospitalityInfo) && (
          <VenueTravelSection
            venues={venues}
            primaryVenueName={event.primaryVenueName}
            city={event.city}
            directionsUrl={event.directionsUrl}
            directionsLabel={event.directionsLabel}
            directionsNotes={event.directionsNotes}
            eventParkingNotes={event.parkingNotes}
            travelNotes={event.travelNotes}
            hospitalityMessage={cfgSec.hospitalityInfoMessage}
            showVenue={showVenueBlock}
            showTravel={showTravelNotes}
            showHospitality={cfgSec.showHospitality}
            showAccommodation={cfgSec.showAccommodation}
            showPickupDrop={cfgSec.showPickupDrop}
            primaryColor={palette.primary}
            secondaryColor={palette.secondary}
            accentColor={palette.accent}
            surfaceColor={palette.surface}
            textColor={palette.text}
          />
        )}

        {/* SCREEN 6: RSVP & TRAVEL COORDINATION */}
        {sections.rsvp !== false && rsvpSlot && (
          <section id="rsvp-section" className="scroll-mt-16">
            {cfgRsvp.collectTravelInfo && <div id="travel-rsvp-anchor" className="scroll-mt-16" />}
            {rsvpSlot}
          </section>
        )}

        {/* GIFT WISHLIST */}
        {showGiftsBlock && (
          <section id="wishlist-section" className="space-y-4 scroll-mt-16">
            <div className="text-center">
              <div className="inline-flex items-center gap-2">
                <Gift className="h-5 w-5" style={{ color: palette.accent }} />
                <h2 className="font-serif text-3xl font-semibold" style={{ color: palette.primary }}>
                  Blessings &amp; Gift Wishlist
                </h2>
              </div>
              <p className="mx-auto mt-1.5 max-w-xl text-sm opacity-80">
                Your presence is our greatest gift. But if you would like to make a wish come true, here are thoughtful experiences we would love to share.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {gifts.map((gift) => (
                <div
                  key={gift.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border shadow-card"
                  style={{ backgroundColor: palette.surface, borderColor: `${palette.accent}55` }}
                >
                  {gift.imageUrl && (
                    <div className="h-40 w-full overflow-hidden border-b" style={{ borderColor: `${palette.accent}33` }}>
                      <img
                        src={gift.imageUrl}
                        alt={gift.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: palette.secondary }}>
                        {gift.category}
                      </span>
                      <h3 className="mt-1 font-serif text-xl font-semibold" style={{ color: palette.primary }}>
                        {gift.title}
                      </h3>
                      {gift.description && (
                        <p className="mt-1.5 text-sm leading-relaxed opacity-80">{gift.description}</p>
                      )}
                      {gift.targetAmount !== null && gift.targetAmount !== undefined && (
                        <p className="mt-2 text-sm font-medium">
                          Suggested Value: {gift.currency} {gift.targetAmount.toLocaleString('en-IN')}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 border-t pt-3" style={{ borderColor: `${palette.accent}33` }}>
                      {gift.myIntent ? (
                        <div className="text-xs font-semibold text-emerald-700">
                          You marked this as: {gift.myIntent.intentType}
                        </div>
                      ) : gift.isFullyReserved ? (
                        <div className="text-xs font-medium opacity-70">Already reserved by a guest</div>
                      ) : onGiftAction ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={giftBusyId === gift.id}
                            onClick={() => onGiftAction(gift.id, 'RESERVED')}
                            className="min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                            style={{ backgroundColor: palette.primary }}
                          >
                            Reserve Gift
                          </button>
                          <button
                            type="button"
                            disabled={giftBusyId === gift.id}
                            onClick={() => onGiftAction(gift.id, 'INTERESTED')}
                            className="min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-medium"
                            style={{ borderColor: palette.accent, color: palette.primary }}
                          >
                            Mark Interested
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs opacity-70">Available for guests</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* MEMORIES & STORY */}
        {sections.story !== false && hasMemories && (
          <MemoriesGallerySection
            images={hasPhotoGallery ? design.galleryImageUrls || [] : []}
            coupleOrHostNames={design.coupleOrHostNames}
            storyText={hasCoupleStory ? event.description : null}
            primaryColor={palette.primary}
            secondaryColor={palette.secondary}
            accentColor={palette.accent}
            surfaceColor={palette.surface}
            textColor={palette.text}
          />
        )}

        {/* FINAL CLOSING EXPERIENCE */}
        <footer
          id="contact-section"
          className="scroll-mt-16 rounded-3xl border p-6 text-center text-sm shadow-card sm:p-8"
          style={{ backgroundColor: palette.surface, borderColor: `${palette.accent}55` }}
        >
          <p className="font-serif text-xl italic sm:text-2xl" style={{ color: palette.primary }}>
            We look forward to celebrating life&apos;s most beautiful moments with you.
          </p>
          <p className="mt-2 font-serif text-lg font-semibold" style={{ color: palette.secondary }}>
            With love, {event.hostNames || design.coupleOrHostNames}
          </p>

          {!compact && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {sections.rsvp !== false && rsvpSlot && (
                <a
                  href="#rsvp-section"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: palette.primary }}
                >
                  <CalendarCheck2 className="h-3.5 w-3.5" style={{ color: palette.accent }} />
                  {cfgRsvp.collectTravelInfo ? 'RSVP & Travel Plan' : 'RSVP Now'}
                </a>
              )}
              {showFunctionsBlock && (
                <a
                  href="#celebrations-section"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold"
                  style={{ borderColor: palette.accent, color: palette.primary }}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Celebrations
                </a>
              )}
              {primaryMapsUrl && (
                <a
                  href={primaryMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold"
                  style={{ borderColor: palette.accent, color: palette.primary }}
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Venue Directions
                </a>
              )}
            </div>
          )}

          {showContactsBlock && (
            <div className="mt-6 border-t pt-5" style={{ borderColor: `${palette.accent}33` }}>
              <div
                className="flex items-center justify-center gap-2 font-serif text-lg font-semibold"
                style={{ color: palette.primary }}
              >
                <Phone className="h-4 w-4" style={{ color: palette.accent }} />
                Hospitality &amp; Guest Assistance
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-sm opacity-90">
                {event.guestContactPhone && (
                  <a
                    href={`tel:${event.guestContactPhone.replace(/[^+\d]/g, '')}`}
                    className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5" style={{ color: palette.accent }} />
                    {event.guestContactPhone}
                  </a>
                )}
                {event.guestContactEmail && (
                  <a
                    href={`mailto:${event.guestContactEmail}`}
                    className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5" style={{ color: palette.accent }} />
                    {event.guestContactEmail}
                  </a>
                )}
              </div>
            </div>
          )}

          <PoweredByFooter
            textColor={palette.text}
            accentColor={palette.primary}
            className="mt-5"
          />
        </footer>
      </div>
        </>
      )}
    </div>
  );
}
