'use client';

import React, { useEffect, useState } from 'react';
import { Gift, Heart, Megaphone } from 'lucide-react';
import {
  EventGuestExperienceConfig,
  formatEnvelopeCoupleNames,
  formatEventDate,
  getDefaultGuestExperienceConfig,
  getEffectiveGuestConfig,
  normalizeGuestExperienceConfig,
  resolveOrderedCoupleNames,
} from '@utsavly/shared';
import { GuestQuickNav, QuickNavItem } from '@/components/guest/GuestQuickNav';
import { VenueTravelSection } from '@/components/guest/VenueTravelSection';
import type { InvitationRenderData } from '@/components/themes/InvitationRenderer';
import { ClosingSection } from './components/ClosingSection';
import { GrandReception } from './components/GrandReception';
import { InvitationCover } from './components/InvitationCover';
import { Location } from './components/Location';
import { OpeningExperience } from './components/OpeningExperience';
import { OurStory } from './components/OurStory';
import { SaveTheDate } from './components/SaveTheDate';
import { WeddingFestivities } from './components/WeddingFestivities';
import {
  detectReceptionFunction,
  extractCoupleNames,
  formatShortDayMonthInTz,
  resolvePrimaryMapsUrl,
  ROYAL_MUGHAL_EMERALD_PALETTE,
} from './config/royalMughalEmeraldConfig';
import './styles/royal-mughal-emerald.css';

export function RoyalMughalEmeraldTemplate({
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
}: {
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
}) {
  const { event, design, household, functions, venues, announcements, gifts } = data;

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
    formatShortDayMonthInTz(effectiveMainEventDate, event.timezone).full;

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

  const orderedCouple =
    design.orderedCoupleNames ||
    resolveOrderedCoupleNames({
      brideName: event.honoreeSecondaryName,
      groomName: event.honoreePrimaryName,
      hostSide: design.hostSide ?? event.defaultHostSide,
      coupleNameOrder: design.coupleNameOrder ?? event.defaultCoupleNameOrder,
      fallbackCombined: design.coupleOrHostNames,
      preserveLegacyWhenUnset: true,
    });
  const hasExplicitOrdering = Boolean(
    design.orderedCoupleNames ||
      design.hostSide ||
      design.coupleNameOrder ||
      event.defaultHostSide ||
      event.defaultCoupleNameOrder,
  );
  const { first, second, monogram } = extractCoupleNames(
    hasExplicitOrdering ? orderedCouple.combined : design.coupleOrHostNames,
    hasExplicitOrdering ? orderedCouple.firstName : event.honoreePrimaryName,
    hasExplicitOrdering ? orderedCouple.secondName || null : event.honoreeSecondaryName,
  );
  const formattedEnvelope = formatEnvelopeCoupleNames({
    primaryName: hasExplicitOrdering ? orderedCouple.firstName : event.honoreePrimaryName,
    secondaryName: hasExplicitOrdering ? orderedCouple.secondName || null : event.honoreeSecondaryName,
    coupleOrHostNames: hasExplicitOrdering ? orderedCouple.combined : design.coupleOrHostNames,
    format: cfgSec.coupleNameFormat,
    customText: cfgSec.customCoupleSeparator,
  });
  const fullCoupleTitle = second ? `${first} & ${second}` : first;

  const showOpeningStage =
    (forceEnvelopePreview || !compact) &&
    (cfgSec.showPersonalizedWelcome || cfgSec.showEnvelopeAnimation);
  const shouldGateContentBehindBox =
    showOpeningStage && cfgSec.showEnvelopeAnimation && !forceEnvelopePreview && !skipEnvelopeGate;

  const [boxOpened, setBoxOpened] = useState<boolean>(() => {
    if (forceEnvelopePreview) return false;
    if (!showOpeningStage || skipEnvelopeGate) return true;
    return false;
  });

  useEffect(() => {
    if (forceEnvelopePreview) {
      setBoxOpened(false);
      return;
    }
    if (!showOpeningStage || skipEnvelopeGate) {
      setBoxOpened(true);
      return;
    }
    try {
      const seen =
        window.sessionStorage.getItem(`utsavly_intro_seen_${introKey}`) === '1' ||
        window.localStorage.getItem(`utsavly_intro_seen_${introKey}`) === '1';
      if (seen) {
        setBoxOpened(true);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, [introKey, forceEnvelopePreview, skipEnvelopeGate, showOpeningStage]);

  const handleOpenBox = () => {
    try {
      window.sessionStorage.setItem(`utsavly_intro_seen_${introKey}`, '1');
      window.localStorage.setItem(`utsavly_intro_seen_${introKey}`, '1');
    } catch {
      // Ignore storage restrictions
    }
    setBoxOpened(true);
  };

  const showInvitationBody = !forceEnvelopePreview && (!shouldGateContentBehindBox || boxOpened);

  const resolvedFamilyName = cfgSec.showEnvelopeFamilyName
    ? cfgSec.envelopeFamilyNameText?.trim() || household?.householdName?.trim() || ''
    : '';

  const showMainHero = sections.hero !== false && cfgSec.showMainCover;
  const showFunctionsBlock =
    sections.functions !== false && cfgSec.showFunctions && functions.length > 0;
  const showVenueBlock =
    sections.venue !== false &&
    cfgSec.showVenue &&
    (venues.length > 0 ||
      Boolean(
        event.directionsUrl || event.directionsNotes || event.parkingNotes || event.primaryVenueName,
      ));
  const showTravelNotes =
    sections.travel !== false && cfgSec.showTravel && Boolean(event.travelNotes?.trim());
  const showHospitalityInfo =
    cfgSec.showHospitality || cfgSec.showAccommodation || cfgSec.showPickupDrop;
  const showGiftsBlock = sections.wishlist !== false && cfgSec.showGifts && gifts.length > 0;
  const showAnnouncementsBlock = sections.announcements !== false && announcements.length > 0;
  const showContactsBlock =
    sections.contacts !== false &&
    cfgSec.showContactInformation &&
    Boolean(event.guestContactPhone || event.guestContactEmail);
  const receptionFn = showFunctionsBlock ? detectReceptionFunction(functions) : null;
  const primaryMapsUrl = showVenueBlock ? resolvePrimaryMapsUrl(data) : null;

  const navItems: QuickNavItem[] = [
    ...(showMainHero ? [{ id: 'invitation-hero', label: 'Invitation' }] : []),
    ...(showFunctionsBlock ? [{ id: 'celebrations-section', label: 'Festivities' }] : []),
    ...(showVenueBlock ? [{ id: 'venue-section', label: 'Venue' }] : []),
    ...(showTravelNotes || showHospitalityInfo
      ? [{ id: showHospitalityInfo ? 'hospitality-section' : 'travel-section', label: 'Hospitality' }]
      : []),
    ...(rsvpSlot ? [{ id: 'rsvp-section', label: 'RSVP' }] : []),
    ...(showGiftsBlock ? [{ id: 'wishlist-section', label: 'Wishlist' }] : []),
  ];

  return (
    <div
      className={`royal-mughal-emerald ${cfgSec.showMarbleVeining !== false ? 'rme-marble-veining' : ''}`}
      data-theme-slug="emerald-ivory"
      data-testid="emerald-ivory-template"
    >
      {demoBadge && (
        <div
          className="px-4 py-2 text-center text-xs font-semibold tracking-wide text-white"
          style={{ backgroundColor: ROYAL_MUGHAL_EMERALD_PALETTE.emeraldDark }}
        >
          {demoBadge}
        </div>
      )}

      {showOpeningStage && !skipEnvelopeGate && !boxOpened && (
        <OpeningExperience
          coupleFirst={first}
          coupleSecond={second}
          displayCoupleNames={formattedEnvelope.displayText}
          monogram={monogram}
          householdName={resolvedFamilyName || undefined}
          eventDateLabel={formattedMainEventDate}
          cityLabel={event.city}
          headline={design.headline}
          showHouseholdWelcome={cfgSec.showEnvelopeFamilyName}
          enablePetals={cfgSec.showCelebrationPetals !== false}
          compact={compact}
          onOpen={handleOpenBox}
        />
      )}

      {showInvitationBody && (
        <>
          {!compact && navItems.length > 1 && (
            <GuestQuickNav
              brandLabel={fullCoupleTitle}
              items={navItems}
              hasRsvp={Boolean(rsvpSlot)}
              primaryColor={ROYAL_MUGHAL_EMERALD_PALETTE.emerald}
              accentColor={ROYAL_MUGHAL_EMERALD_PALETTE.goldInk}
              surfaceColor={ROYAL_MUGHAL_EMERALD_PALETTE.paper}
              textColor={ROYAL_MUGHAL_EMERALD_PALETTE.ink}
            />
          )}

          {showMainHero && (
            <InvitationCover
              first={first}
              second={second}
              eventTitle={event.title}
              familyBlessings={design.familyBlessings || event.familyNames}
              subheadline={design.subheadline}
              headline={design.headline}
              formattedMainEventDate={formattedMainEventDate}
              venueName={venues[0]?.name || event.primaryVenueName}
              city={event.city}
              coverImageUrl={design.coverImageUrl}
              coverImageSettings={design.coverImageSettings}
              householdName={resolvedFamilyName || undefined}
              showFamilyDetails={cfgSec.showFamilyDetails}
              compact={compact}
              cardBackground={design.cardBackground}
              customTextColor={design.customPalette?.text}
              sacredCrest={cfgSec.sacredCrest}
              monogram={monogram}
              showCornerFlorals={cfgSec.showCornerFlorals !== false}
              showHangingLanterns={cfgSec.showHangingLanterns !== false}
              hostInvitationName={
                cfgSec.showHostInvitationName
                  ? cfgSec.hostDisplayName?.trim() || event.hostNames
                  : undefined
              }
              hostInvitePhrase={cfgSec.showHostInvitationName ? cfgSec.hostInvitePhrase : undefined}
            />
          )}

          <div className="rme-backdrop-wash">
            <SaveTheDate
              data={data}
              effectiveMainEventDate={effectiveMainEventDate}
              compact={compact}
              enablePetals={cfgSec.showCelebrationPetals !== false}
            />

            {showFunctionsBlock && (
              <WeddingFestivities
                functions={functions}
                timezone={event.timezone}
                showDressCode={cfgSec.showDressCode}
              />
            )}

            <OurStory
              invitationMessage={design.invitationMessage}
              eventDescription={event.description}
              galleryImageUrls={design.galleryImageUrls}
              coupleTitle={fullCoupleTitle}
              showStoryText={sections.story !== false && cfgSec.showCoupleStory}
              showGallery={cfgSec.showGallery}
            />

            {receptionFn && (
              <GrandReception
                receptionFn={receptionFn}
                timezone={event.timezone}
                fallbackVenueName={venues[0]?.name || event.primaryVenueName}
                fallbackCity={event.city}
              />
            )}

            {showVenueBlock && <Location data={data} />}

            {(showTravelNotes || showHospitalityInfo) && (
              <div className="mx-auto max-w-4xl px-4 py-6">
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
                  showVenue={false}
                  showTravel={showTravelNotes}
                  showHospitality={cfgSec.showHospitality}
                  showAccommodation={cfgSec.showAccommodation}
                  showPickupDrop={cfgSec.showPickupDrop}
                  primaryColor={ROYAL_MUGHAL_EMERALD_PALETTE.emerald}
                  secondaryColor={ROYAL_MUGHAL_EMERALD_PALETTE.emeraldDark}
                  accentColor={ROYAL_MUGHAL_EMERALD_PALETTE.goldInk}
                  surfaceColor={ROYAL_MUGHAL_EMERALD_PALETTE.paper}
                  textColor={ROYAL_MUGHAL_EMERALD_PALETTE.ink}
                />
              </div>
            )}

            {showAnnouncementsBlock && (
              <section
                aria-labelledby="rme-announcements-heading"
                className="mx-auto max-w-3xl px-4 py-8"
              >
                <div className="mb-5 text-center">
                  <div className="inline-flex items-center justify-center gap-2">
                    <Megaphone
                      className="h-5 w-5"
                      style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
                      aria-hidden="true"
                    />
                    <h2
                      id="rme-announcements-heading"
                      className="rme-serif text-3xl font-semibold"
                      style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
                    >
                      Celebration Updates
                    </h2>
                  </div>
                </div>
                <div className="space-y-3">
                  {announcements.map((ann) => (
                    <article key={ann.id} className="rme-section-card p-5">
                      <h3
                        className="rme-serif text-xl font-semibold"
                        style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
                      >
                        {ann.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#2b2a26]">
                        {ann.message}
                      </p>
                      {ann.publishedAt && (
                        <p
                          className="mt-2 text-xs font-medium"
                          style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.mutedInk }}
                        >
                          Updated{' '}
                          {formatShortDayMonthInTz(ann.publishedAt, event.timezone).full}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            )}

            {rsvpSlot && (
              <section
                id="rsvp-section"
                aria-label="Household RSVP"
                className="mx-auto max-w-3xl px-4 py-8"
              >
                {rsvpSlot}
              </section>
            )}

            {showGiftsBlock && (
              <section
                id="wishlist-section"
                aria-labelledby="rme-wishlist-heading"
                className="mx-auto max-w-4xl px-4 py-10"
              >
                <div className="mb-6 text-center">
                  <div className="inline-flex items-center justify-center gap-2">
                    <Gift
                      className="h-5 w-5"
                      style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
                      aria-hidden="true"
                    />
                    <h2
                      id="rme-wishlist-heading"
                      className="rme-serif text-3xl font-semibold"
                      style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
                    >
                      Blessings &amp; Gift Wishlist
                    </h2>
                  </div>
                  <p className="mx-auto mt-2 max-w-xl text-sm text-[#585348]">
                    Your warm presence is our greatest blessing. If you wish to pledge a gift in
                    person, reserve an option below. No online payment is collected.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {gifts.map((gift) => (
                    <article key={gift.id} className="rme-section-card flex flex-col justify-between p-5">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            className="rme-serif text-xl font-bold"
                            style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.emerald }}
                          >
                            {gift.title}
                          </h3>
                          <span className="rounded-full bg-[#0b5d4b]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0b5d4b]">
                            {gift.category}
                          </span>
                        </div>
                        {gift.description && (
                          <p className="mt-2 text-sm text-[#585348]">{gift.description}</p>
                        )}
                        {gift.targetAmount != null && (
                          <p
                            className="mt-2 text-xs font-semibold"
                            style={{ color: ROYAL_MUGHAL_EMERALD_PALETTE.goldInk }}
                          >
                            Suggested gift value: {gift.currency} {gift.targetAmount.toLocaleString('en-IN')}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#b8892f]/25 pt-3">
                        <span className="text-xs font-medium text-[#585348]">
                          {gift.isFullyReserved
                            ? 'Reserved by guests'
                            : `${gift.reservedCount} / ${gift.quantity} pledged`}
                        </span>

                        {onGiftAction && (
                          <div className="flex flex-wrap gap-2">
                            {gift.myIntent ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#0b5d4b]/10 px-3 py-1.5 text-xs font-semibold text-[#0b5d4b]">
                                <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                                Pledged ({gift.myIntent.intentType})
                              </span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled={gift.isFullyReserved || giftBusyId === gift.id}
                                  onClick={() => onGiftAction(gift.id, 'RESERVED')}
                                  className="rme-btn-primary disabled:opacity-50"
                                >
                                  {giftBusyId === gift.id ? 'Saving…' : 'Reserve Gift'}
                                </button>
                                <button
                                  type="button"
                                  disabled={gift.isFullyReserved || giftBusyId === gift.id}
                                  onClick={() => onGiftAction(gift.id, 'PLEDGED')}
                                  className="rme-btn-outline disabled:opacity-50"
                                >
                                  Pledge Intent
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            <ClosingSection
              signOffNames={design.coupleOrHostNames || event.hostNames}
              guestContactPhone={event.guestContactPhone}
              guestContactEmail={event.guestContactEmail}
              showContacts={showContactsBlock}
              hasRsvp={Boolean(rsvpSlot)}
              hasFunctions={showFunctionsBlock}
              primaryMapsUrl={primaryMapsUrl}
              sacredCrest={cfgSec.sacredCrest}
              monogram={monogram}
              showHangingLanterns={cfgSec.showHangingLanterns !== false}
            />
          </div>
        </>
      )}
    </div>
  );
}

export const EmeraldIvoryTemplate = RoyalMughalEmeraldTemplate;
