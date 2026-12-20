'use client';

import React, { useEffect, useState } from 'react';
import {
  CinematicHeroConfig,
  EnvelopeDesignConfig,
  FamilyClosingBlockData,
  FestivitiesBlockData,
  getDefaultCinematicHeroConfig,
  getDefaultEnvelopeDesignConfig,
  getDefaultHinduWeddingCardConfig,
  getEffectiveGuestConfig,
  getDefaultGuestExperienceConfig,
  getHinduTemplateById,
  HinduWeddingCardConfig,
  normalizeCinematicHeroConfig,
  normalizeEnvelopeDesignConfig,
  normalizeGuestExperienceConfig,
  normalizeHinduWeddingCardConfig,
  resolveOrderedCoupleNames,
  SacredDeityKey,
  WelcomingMembersBlockData,
} from '@utsavly/shared';
import { CalendarCheck2, Gift, MailOpen, Megaphone } from 'lucide-react';
import { InvitationCountdown } from '@/components/guest/InvitationCountdown';
import { PoweredByFooter } from '@/components/guest/PoweredByFooter';
import type { InvitationRenderData } from '@/components/themes/InvitationRenderer';
import { CinematicRoyalHero } from './CinematicRoyalHero';
import { EnvelopeOpeningExperience } from './EnvelopeOpeningExperience';
import { FestivitiesCarousel3D } from './FestivitiesCarousel3D';
import { GrandReceptionCard } from './GrandReceptionCard';
import { CardEventLiveContext, HinduWeddingCardCanvas } from './HinduWeddingCardCanvas';
import { InteractiveWeddingScroll } from './InteractiveWeddingScroll';
import { InvitationContinuousBackdrop } from './InvitationContinuousBackdrop';
import { LocationMapCard } from './LocationMapCard';
import { OurStoryCarousel3D } from './OurStoryCarousel3D';
import { WeddingClosingSection } from './WeddingClosingSection';

export function HinduWeddingGuestView({
  data,
  rsvpSlot,
  onGiftAction,
  giftBusyId,
  compact = false,
  demoBadge,
  introKey = 'default',
  forceEnvelopePreview = false,
  skipEnvelopeGate = false,
}: {
  data: InvitationRenderData;
  rsvpSlot?: React.ReactNode;
  onGiftAction?: (giftId: string, intentType: 'INTERESTED' | 'RESERVED' | 'PLEDGED') => void;
  giftBusyId?: string | null;
  compact?: boolean;
  demoBadge?: string;
  introKey?: string;
  forceEnvelopePreview?: boolean;
  skipEnvelopeGate?: boolean;
}) {
  const { event, design, household, functions, announcements, gifts } = data;

  const seed = {
    eventType: event.eventType,
    title: event.title,
    hostNames: event.hostNames,
    honoreePrimaryName: event.honoreePrimaryName,
    honoreeSecondaryName: event.honoreeSecondaryName,
    familyNames: event.familyNames,
    mainEventDate: event.mainEventDate || event.startDate,
    primaryVenueName: event.primaryVenueName,
    city: event.city,
    directionsUrl: event.directionsUrl,
    guestContactPhone: event.guestContactPhone,
    venueAddress: event.venueAddress,
    mainWeddingTime: event.mainWeddingTime,
    functions: functions.map((f) => ({ id: f.id, title: f.title })),
  };

  const envelope: EnvelopeDesignConfig = design.envelopeConfig
    ? normalizeEnvelopeDesignConfig(design.envelopeConfig, seed)
    : getDefaultEnvelopeDesignConfig(seed);

  const cardConfig: HinduWeddingCardConfig = design.cardConfig
    ? normalizeHinduWeddingCardConfig(design.cardConfig, seed)
    : getDefaultHinduWeddingCardConfig(seed);

  const heroConfig: CinematicHeroConfig = design.heroConfig
    ? normalizeCinematicHeroConfig(design.heroConfig, seed)
    : getDefaultCinematicHeroConfig(seed);

  const effectiveGuestConfig = getEffectiveGuestConfig(
    data.guestConfig
      ? normalizeGuestExperienceConfig(data.guestConfig, event.eventType)
      : getDefaultGuestExperienceConfig(event.eventType),
  );
  const cfgSec = effectiveGuestConfig.sections;

  const showEnvelopeFirst =
    (forceEnvelopePreview || !compact) && envelope.enabled && !skipEnvelopeGate;

  const [envelopeOpened, setEnvelopeOpened] = useState<boolean>(() => {
    if (forceEnvelopePreview) return false;
    if (!showEnvelopeFirst) return true;
    return false;
  });

  useEffect(() => {
    if (forceEnvelopePreview) {
      setEnvelopeOpened(false);
      return;
    }
    if (!showEnvelopeFirst) {
      setEnvelopeOpened(true);
      return;
    }
    try {
      const seen =
        window.sessionStorage.getItem(`utsavly_hindu_env_${introKey}`) === '1';
      if (seen) {
        setEnvelopeOpened(true);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, [introKey, forceEnvelopePreview, showEnvelopeFirst]);

  const orderedCouple =
    design.orderedCoupleNames ||
    resolveOrderedCoupleNames({
      brideName: event.honoreeSecondaryName,
      groomName: event.honoreePrimaryName,
      hostSide: design.hostSide ?? event.defaultHostSide,
      coupleNameOrder: design.coupleNameOrder ?? event.defaultCoupleNameOrder,
      fallbackCombined: design.coupleOrHostNames || event.title,
      preserveLegacyWhenUnset: true,
    });
  const coupleNames = orderedCouple.combined;
  const heroPrimaryDisplay =
    design.orderedCoupleNames ||
    design.hostSide ||
    design.coupleNameOrder ||
    event.defaultHostSide ||
    event.defaultCoupleNameOrder
      ? orderedCouple.firstName
      : event.honoreePrimaryName;
  const heroSecondaryDisplay =
    design.orderedCoupleNames ||
    design.hostSide ||
    design.coupleNameOrder ||
    event.defaultHostSide ||
    event.defaultCoupleNameOrder
      ? orderedCouple.secondName || null
      : event.honoreeSecondaryName;

  const eventCtx: CardEventLiveContext = {
    title: event.title,
    honoreePrimaryName: event.honoreePrimaryName,
    honoreeSecondaryName: event.honoreeSecondaryName,
    mainEventDate: event.mainEventDate || event.startDate,
    startDate: event.startDate,
    mainWeddingTime: event.mainWeddingTime,
    timezone: event.timezone || 'Asia/Kolkata',
    primaryVenueName: event.primaryVenueName,
    venueAddress: event.venueAddress || data.venues?.[0]?.addressLine || null,
    city: event.city,
    directionsUrl: event.directionsUrl || data.venues?.[0]?.googleMapsUrl || null,
    directionsLabel: event.directionsLabel || 'Get Directions',
    guestContactPhone: event.guestContactPhone,
    functions,
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (showEnvelopeFirst && !envelopeOpened) {
    return (
      <div data-testid="hindu-wedding-guest-view">
        <EnvelopeOpeningExperience
          introKey={introKey}
          envelope={envelope}
          coupleNames={coupleNames}
          mainEventDate={event.mainEventDate || event.startDate}
          timezone={event.timezone}
          householdName={household?.householdName}
          forceOpened={false}
          onOpened={() => {
            setEnvelopeOpened(true);
            window.requestAnimationFrame(() => {
              document
                .getElementById('hindu-card-unfolded-start')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
          }}
        />
      </div>
    );
  }

  const godBlock = cardConfig.blocks.find((b) => b.type === 'god-blessings');
  const festivitiesBlock = cardConfig.blocks.find((b) => b.type === 'festivities');
  const closingBlock = cardConfig.blocks.find((b) => b.type === 'family-closing');
  const welcomingBlock = cardConfig.blocks.find((b) => b.type === 'welcoming-members');
  const rsvpInfoBlock = cardConfig.blocks.find((b) => b.type === 'rsvp-info');

  const patrikaHeading =
    (typeof godBlock?.data?.headingHi === 'string' && godBlock.data.headingHi.trim()) ||
    '॥ श्री गणेशाय नमः ॥';
  const patrikaDeityKey =
    ((typeof godBlock?.data?.deity === 'string' && godBlock.data.deity) ||
      'ganesha') as SacredDeityKey;
  const patrikaDeityImageUrl =
    typeof godBlock?.data?.customImageUrl === 'string' ? godBlock.data.customImageUrl : '';

  const festivitiesData = festivitiesBlock?.data as unknown as FestivitiesBlockData | undefined;
  const hiddenFnSet = new Set(festivitiesData?.hiddenFunctionIds || []);
  const fnOrderIndex = new Map<string, number>();
  (festivitiesData?.functionOrderIds || []).forEach((fid, idx) => fnOrderIndex.set(fid, idx));
  const orderedFestivities = [...(functions || [])]
    .filter((fn) => !hiddenFnSet.has(fn.id))
    .sort((a, b) => {
      const ia = fnOrderIndex.has(a.id) ? fnOrderIndex.get(a.id)! : 9999;
      const ib = fnOrderIndex.has(b.id) ? fnOrderIndex.get(b.id)! : 9999;
      return ia - ib;
    });

  const receptionFunction =
    functions.find((fn) => /reception|gala|dinner/i.test(fn.title)) || null;
  const closingData = closingBlock?.data as unknown as FamilyClosingBlockData | undefined;
  const welcomingData = welcomingBlock?.data as unknown as WelcomingMembersBlockData | undefined;
  const rsvpInfoData = rsvpInfoBlock?.data as unknown as { contactNumber?: string } | undefined;
  const welcomingHosts = (welcomingData?.members || []).map((m) => m.trim()).filter(Boolean);
  const closingLocationText = cfgSec.showVenue
    ? [event.primaryVenueName?.trim(), event.city?.trim()].filter(Boolean).join(', ')
    : '';
  const closingContactPhone = cfgSec.showContactInformation
    ? (event.guestContactPhone || rsvpInfoData?.contactNumber || '').trim()
    : '';
  const closingContactEmail = cfgSec.showContactInformation
    ? (event.guestContactEmail || '').trim()
    : '';

  return (
    <div
      id="hindu-card-unfolded-start"
      data-testid="hindu-wedding-guest-view"
      className="relative min-h-screen overflow-x-clip pb-[calc(4rem+env(safe-area-inset-bottom))]"
      style={{
        backgroundColor: cardConfig.palette.background,
        color: cardConfig.palette.text,
      }}
    >
      <InvitationContinuousBackdrop
        heroConfig={heroConfig}
        envelopeConfig={envelope}
        cardPalette={cardConfig.palette}
        compact={compact}
      />

      <div className="relative z-10">
      {/* Top Bar */}
      <div
        className="sticky top-0 z-30 border-b pt-[env(safe-area-inset-top)] backdrop-blur-md"
        style={{
          backgroundColor: `${cardConfig.palette.surface}eb`,
          borderColor: `${cardConfig.palette.border}66`,
        }}
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            {demoBadge && (
              <span
                className="hidden rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white sm:inline-flex"
                style={{ backgroundColor: cardConfig.palette.primary }}
              >
                {demoBadge}
              </span>
            )}
            <span
              className="truncate font-serif text-sm font-semibold sm:text-base"
              style={{ color: cardConfig.palette.primary }}
            >
              {coupleNames}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 text-xs sm:gap-2">
            {envelope.enabled && !compact && (
              <button
                type="button"
                onClick={() => {
                  try {
                    window.sessionStorage.removeItem(`utsavly_hindu_env_${introKey}`);
                    window.sessionStorage.removeItem(`utsavly_hero_played_${introKey}`);
                  } catch {}
                  setEnvelopeOpened(false);
                }}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 font-medium transition hover:opacity-85"
                style={{ borderColor: cardConfig.palette.border, color: cardConfig.palette.primary }}
              >
                <MailOpen className="h-3 w-3" /> Envelope
              </button>
            )}
            {rsvpSlot && (
              <button
                type="button"
                onClick={() => scrollToSection('rsvp-section')}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 font-semibold text-white transition hover:opacity-90"
                style={{ backgroundColor: cardConfig.palette.primary }}
              >
                <CalendarCheck2 className="h-3 w-3" /> RSVP
              </button>
            )}
          </div>
        </div>
      </div>

      {/* First Page After Envelope: Cinematic Royal Wedding Hero */}
      {heroConfig.enabled && (
        <CinematicRoyalHero
          heroConfig={heroConfig}
          envelopeConfig={envelope}
          eventCtx={{
            title: event.title,
            honoreePrimaryName: heroPrimaryDisplay,
            honoreeSecondaryName: heroSecondaryDisplay,
            coupleOrHostNames: coupleNames,
            mainEventDate: event.mainEventDate || event.startDate,
            startDate: event.startDate,
            mainWeddingTime: event.mainWeddingTime,
            timezone: event.timezone || 'Asia/Kolkata',
            primaryVenueName: event.primaryVenueName,
            city: event.city,
          }}
          householdName={household?.householdName}
          compact={compact}
          introKey={introKey}
          playOpeningSequence={!skipEnvelopeGate}
          onExploreInvitation={() =>
            scrollToSection(
              cfgSec.showCountdown ? 'countdown-section' : 'hindu-wedding-cards-section',
            )
          }
        />
      )}

      {/* Countdown Directly Below Hero */}
      {cfgSec.showCountdown && (
        <section id="countdown-section" className="mx-auto mt-8 max-w-2xl scroll-mt-20 px-4">
          <InvitationCountdown
            startDate={event.mainEventDate || event.startDate}
            endDate={event.endDate || event.mainEventDate || event.startDate}
            coupleOrHostNames={coupleNames}
            primaryColor={cardConfig.palette.primary}
            accentColor={cardConfig.palette.accent}
            surfaceColor={cardConfig.palette.surface}
            textColor={cardConfig.palette.text}
          />
        </section>
      )}

      {!heroConfig.enabled && household?.householdName && (
        <div className="mx-auto mt-6 max-w-xl px-4 text-center">
          <p
            className="inline-block rounded-full border px-4 py-1 text-xs font-medium"
            style={{
              borderColor: cardConfig.palette.border,
              backgroundColor: cardConfig.palette.surface,
              color: cardConfig.palette.primary,
            }}
          >
            Cordially addressed to <strong className="font-semibold">{household.householdName}</strong>
          </p>
        </div>
      )}

      {/* Single Foldable Patrika Scroll (Second Scroll Removed Cleanly) */}
      <div
        id="hindu-wedding-cards-section"
        className="mx-auto mt-8 max-w-3xl scroll-mt-20 px-3 sm:px-6"
      >
        <InteractiveWeddingScroll
          id="patrika-scroll-section"
          testId="patrika-scroll"
          variant="patrika"
          title="Family Blessings & Muhurat"
          sanskritLabel={patrikaHeading}
          subtitle="Family Lineage, Couple Blessings & Auspicious Muhurat"
          promptText="Tap to Open"
          showHeadingLabel={false}
          palette={cardConfig.palette}
          deityKey={patrikaDeityKey}
          customDeityImageUrl={patrikaDeityImageUrl}
        >
          <HinduWeddingCardCanvas
            cardConfig={cardConfig}
            eventCtx={eventCtx}
            activePage={1}
            editable={false}
            onRsvpActionClick={rsvpSlot ? () => scrollToSection('rsvp-section') : undefined}
          />
        </InteractiveWeddingScroll>
      </div>

      {/* Wedding Festivities — 3D Swipeable Mughal-Arch Carousel */}
      {cfgSec.showFunctions &&
        festivitiesBlock?.visible !== false &&
        orderedFestivities.length > 0 && (
          <section id="festivities-section" className="mt-10 scroll-mt-20">
            <FestivitiesCarousel3D
              functions={orderedFestivities}
              functionMeta={festivitiesData?.functionMeta}
              palette={cardConfig.palette}
              showDressCode={
                Boolean(cfgSec.showDressCode) && (festivitiesData?.showDressCode ?? true)
              }
              heading={festivitiesData?.headingEn || 'Wedding Festivities'}
              subheading={
                festivitiesData?.headingHi &&
                festivitiesData.headingHi.trim() !== 'मांगलिक कार्यक्रम'
                  ? festivitiesData.headingHi
                  : 'Swipe or tap to explore every ceremony'
              }
              timezone={event.timezone || 'Asia/Kolkata'}
            />
          </section>
        )}

      {/* Our Story — 3D Swipeable Golden Mughal Arch Photo Carousel */}
      {(cfgSec.showCoupleStory ||
        cfgSec.showGallery ||
        (cardConfig.ourStorySection?.items?.length || 0) > 0 ||
        (design.galleryImageUrls?.length || 0) > 0) && (
        <div id="our-story-section" className="mt-10 scroll-mt-20">
          <OurStoryCarousel3D
            ourStory={cardConfig.ourStorySection}
            fallbackGalleryUrls={design.galleryImageUrls}
            palette={cardConfig.palette}
            editablePlaceholder={false}
          />
        </div>
      )}

      {/* Grand Reception — Luxury Celebration Card */}
      <div className="mt-10 scroll-mt-20">
        <GrandReceptionCard
          reception={cardConfig.receptionSection}
          receptionFunction={receptionFunction}
          fallbackDate={event.mainEventDate || event.startDate}
          fallbackVenueName={event.primaryVenueName}
          fallbackAddress={event.venueAddress}
          fallbackCity={event.city}
          timezone={event.timezone || 'Asia/Kolkata'}
          palette={cardConfig.palette}
        />
      </div>

      {/* Location — Illustrated Arabesque Map Card with Get Directions & Copy Address */}
      {cfgSec.showVenue && (
        <div className="mt-10 scroll-mt-20">
          <LocationMapCard
            location={cardConfig.locationSection}
            venueName={eventCtx.primaryVenueName}
            address={eventCtx.venueAddress}
            city={eventCtx.city}
            directionsUrl={eventCtx.directionsUrl}
            directionsLabel={eventCtx.directionsLabel}
            palette={cardConfig.palette}
          />
        </div>
      )}

      {/* Interactive Household RSVP */}
      {rsvpSlot && (
        <section id="rsvp-section" className="mx-auto mt-10 max-w-3xl scroll-mt-20 px-3 sm:px-6">
          {rsvpSlot}
        </section>
      )}

      {/* Announcements — Coordinated Invitation Chapter */}
      {announcements && announcements.length > 0 && (
        <section className="mx-auto mt-10 max-w-3xl px-3 sm:px-6">
          <div
            className="relative overflow-hidden rounded-3xl border-2 p-6 shadow-xl sm:p-8"
            style={{
              background: `linear-gradient(180deg, ${cardConfig.palette.surface}f2 0%, ${cardConfig.palette.background}ee 100%)`,
              borderColor: `${cardConfig.palette.accent}b8`,
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2.5 rounded-2xl border border-dashed"
              style={{ borderColor: `${cardConfig.palette.accent}66` }}
            />
            <div className="relative z-10 text-center">
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.22em]"
                style={{ color: cardConfig.palette.primary }}
              >
                Celebration Updates
              </p>
              <h2
                className="mt-1 flex items-center justify-center gap-2 font-serif text-2xl font-bold"
                style={{ color: cardConfig.palette.primary }}
              >
                <Megaphone className="h-5 w-5" style={{ color: cardConfig.palette.accent }} />
                Family Updates &amp; Announcements
              </h2>
            </div>
            <div className="relative z-10 mt-5 space-y-3">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-2xl border p-4 text-sm shadow-2xs"
                  style={{
                    borderColor: `${cardConfig.palette.accent}66`,
                    backgroundColor: 'rgba(255,253,248,0.85)',
                  }}
                >
                  <p className="font-serif text-base font-semibold" style={{ color: cardConfig.palette.primary }}>
                    {a.title}
                  </p>
                  <p className="mt-1 opacity-90">{a.message}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Optional Wishlist / Blessings — Coordinated Invitation Chapter */}
      {cfgSec.showGifts && gifts && gifts.length > 0 && (
        <section className="mx-auto mt-10 max-w-3xl px-3 sm:px-6">
          <div
            className="relative overflow-hidden rounded-3xl border-2 p-6 shadow-xl sm:p-8"
            style={{
              background: `linear-gradient(180deg, ${cardConfig.palette.surface}f2 0%, ${cardConfig.palette.background}ee 100%)`,
              borderColor: `${cardConfig.palette.accent}b8`,
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2.5 rounded-2xl border border-dashed"
              style={{ borderColor: `${cardConfig.palette.accent}66` }}
            />
            <div className="relative z-10 text-center">
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.22em]"
                style={{ color: cardConfig.palette.primary }}
              >
                With Love &amp; Gratitude
              </p>
              <h2
                className="mt-1 flex items-center justify-center gap-2 font-serif text-2xl font-bold"
                style={{ color: cardConfig.palette.primary }}
              >
                <Gift className="h-5 w-5" style={{ color: cardConfig.palette.accent }} />
                Blessings &amp; Gift Registry
              </h2>
            </div>
            <div className="relative z-10 mt-5 grid gap-3 sm:grid-cols-2">
              {gifts.map((g) => (
                <div
                  key={g.id}
                  className="flex flex-col justify-between rounded-2xl border p-4 text-sm shadow-2xs"
                  style={{
                    borderColor: `${cardConfig.palette.accent}66`,
                    backgroundColor: 'rgba(255,253,248,0.85)',
                  }}
                >
                  <div>
                    <p className="font-serif text-base font-semibold" style={{ color: cardConfig.palette.primary }}>
                      {g.title}
                    </p>
                    {g.description && <p className="mt-1 text-xs opacity-85">{g.description}</p>}
                  </div>
                  {onGiftAction && (
                    <button
                      type="button"
                      disabled={giftBusyId === g.id || g.isFullyReserved}
                      onClick={() => onGiftAction(g.id, 'RESERVED')}
                      className="mt-3 rounded-full border px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-90 disabled:opacity-50"
                      style={{
                        backgroundColor: cardConfig.palette.primary,
                        borderColor: cardConfig.palette.accent,
                      }}
                    >
                      {g.myIntent
                        ? `Status: ${g.myIntent.intentType}`
                        : g.isFullyReserved
                          ? 'Reserved'
                          : 'Reserve Blessing / Gift'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Wedding Farewell / Closing */}
      <div className="mt-10">
        <WeddingClosingSection
          closing={cardConfig.closingSection}
          palette={cardConfig.palette}
          deityKey={patrikaDeityKey}
          customDeityImageUrl={patrikaDeityImageUrl}
          groomFamilyLabel={closingData?.groomFamilyLabel}
          brideFamilyLabel={closingData?.brideFamilyLabel}
          familyNamesFallback={event.familyNames}
          welcomingHosts={welcomingHosts}
          headingFont={
            welcomingBlock?.style?.fontFamily ||
            getHinduTemplateById(cardConfig.templateId).headingFont
          }
          locationText={closingLocationText || null}
          contactPhone={closingContactPhone || null}
          contactEmail={closingContactEmail || null}
          closingText={closingData?.closingTextEn}
        />
      </div>

      {!compact && (
        <PoweredByFooter
          asFooter
          textColor={cardConfig.palette.text}
          accentColor={cardConfig.palette.primary}
          className="mt-6 py-3"
        />
      )}
      </div>
    </div>
  );
}
