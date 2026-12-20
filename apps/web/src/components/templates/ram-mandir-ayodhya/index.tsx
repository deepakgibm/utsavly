'use client';

import React, { useEffect, useState } from 'react';
import { Gift, Heart, Megaphone } from 'lucide-react';
import {
  EventGuestExperienceConfig,
  getDefaultGuestExperienceConfig,
  getEffectiveGuestConfig,
  normalizeGuestExperienceConfig,
  ReorderableSectionKey,
  resolveOrderedCoupleNames,
} from '@utsavly/shared';
import { GuestQuickNav, QuickNavItem } from '@/components/guest/GuestQuickNav';
import type { InvitationRendererProps } from '@/components/themes/InvitationRenderer';
import { PoweredByFooter } from '@/components/guest/PoweredByFooter';
import { ClosingFooter } from './components/ClosingFooter';
import { CouplePhotographySection } from './components/CouplePhotographySection';
import { InvitationMessageSection } from './components/InvitationMessageSection';
import { LotusDivider } from './components/NagaraArchitecture';
import { OpeningTempleStage } from './components/OpeningTempleStage';
import { TempleCountdown } from './components/TempleCountdown';
import { TempleHero } from './components/TempleHero';
import { TravelAccommodationSection } from './components/TravelAccommodationSection';
import { VenueDirectionsSection } from './components/VenueDirectionsSection';
import { WeddingEventsSection } from './components/WeddingEventsSection';
import {
  extractCoupleParts,
  formatDateInTz,
  resolveContrastTextColor,
  resolveEffectiveRamMandirConfig,
  resolveTypographyStyle,
} from './config/ramMandirConfig';
import './styles/ram-mandir-ayodhya.css';

export function RamMandirAyodhyaTemplate({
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
  const config = resolveEffectiveRamMandirConfig(data);

  const effectiveGuestCfg: EventGuestExperienceConfig = getEffectiveGuestConfig(
    guestConfigOverride
      ? normalizeGuestExperienceConfig(guestConfigOverride, event.eventType)
      : data.guestConfig
        ? normalizeGuestExperienceConfig(data.guestConfig, event.eventType)
        : getDefaultGuestExperienceConfig(event.eventType),
  );
  const cfgSec = effectiveGuestCfg.sections;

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

  const effectiveMainDate = event.mainEventDate || event.startDate;
  const formattedDate = formatDateInTz(effectiveMainDate, event.timezone);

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
  const { first, second, monogram } = extractCoupleParts(
    hasExplicitOrdering ? orderedCouple.combined : design.coupleOrHostNames,
    hasExplicitOrdering ? orderedCouple.firstName : event.honoreePrimaryName,
    hasExplicitOrdering ? orderedCouple.secondName || undefined : event.honoreeSecondaryName,
    hasExplicitOrdering ? orderedCouple.firstName : config.content.brideFullName,
    hasExplicitOrdering ? orderedCouple.secondName || undefined : config.content.groomFullName,
  );
  const coupleTitle = second ? `${first} & ${second}` : first;

  const showOpeningStage =
    (forceEnvelopePreview || !compact) &&
    (cfgSec.showPersonalizedWelcome || cfgSec.showEnvelopeAnimation) &&
    sections.opening !== false;
  const shouldGateBehindOpening =
    showOpeningStage && cfgSec.showEnvelopeAnimation && !forceEnvelopePreview && !skipEnvelopeGate;

  const [entered, setEntered] = useState<boolean>(() => {
    if (forceEnvelopePreview) return false;
    if (!shouldGateBehindOpening) return true;
    return false;
  });

  useEffect(() => {
    if (forceEnvelopePreview) {
      setEntered(false);
      return;
    }
    if (!shouldGateBehindOpening) {
      setEntered(true);
      return;
    }
    try {
      const seen =
        window.sessionStorage.getItem(`utsavly_intro_seen_${introKey}`) === '1' ||
        window.localStorage.getItem(`utsavly_intro_seen_${introKey}`) === '1';
      if (seen) {
        setEntered(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, [introKey, forceEnvelopePreview, shouldGateBehindOpening]);

  const handleEnterInvitation = () => {
    try {
      window.sessionStorage.setItem(`utsavly_intro_seen_${introKey}`, '1');
      window.localStorage.setItem(`utsavly_intro_seen_${introKey}`, '1');
    } catch {
      // Ignore storage errors
    }
    setEntered(true);
  };

  const showBody = !forceEnvelopePreview && (!shouldGateBehindOpening || entered);
  const resolvedHouseholdName = cfgSec.showEnvelopeFamilyName
    ? cfgSec.envelopeFamilyNameText?.trim() || household?.householdName?.trim() || ''
    : household?.householdName?.trim() || '';

  const showHero = sections.hero !== false && cfgSec.showMainCover;
  const showInvitationMsg = sections.story !== false;
  const showCountdown = sections.countdown !== false && cfgSec.showCountdown;
  const showGallery = sections.gallery !== false && cfgSec.showGallery;
  const showEvents = sections.functions !== false && cfgSec.showFunctions && functions.length > 0;
  const showTravel = sections.travel !== false;
  const showVenue = sections.venue !== false && cfgSec.showVenue;
  const showRsvp = sections.rsvp !== false && Boolean(rsvpSlot);
  const showWishlist = sections.wishlist !== false && cfgSec.showGifts && gifts.length > 0;
  const showAnnouncements = sections.announcements !== false && announcements.length > 0;
  const showContacts =
    sections.contacts !== false &&
    cfgSec.showContactInformation &&
    Boolean(event.guestContactPhone || event.guestContactEmail);

  const navItems: QuickNavItem[] = [
    ...(showHero ? [{ id: 'invitation-hero', label: 'Invitation' }] : []),
    ...(showEvents ? [{ id: 'celebrations-section', label: 'Ceremonies' }] : []),
    ...(showVenue ? [{ id: 'venue-section', label: 'Venue' }] : []),
    ...(showTravel && (config.travelEntries.length > 0 || config.accommodations.length > 0 || event.travelNotes)
      ? [{ id: 'travel-section', label: 'Travel' }]
      : []),
    ...(showRsvp ? [{ id: 'rsvp-section', label: 'RSVP' }] : []),
    ...(showWishlist ? [{ id: 'wishlist-section', label: 'Wishlist' }] : []),
  ];

  const renderSectionByKey = (key: ReorderableSectionKey) => {
    switch (key) {
      case 'hero':
        return showHero ? (
          <TempleHero
            key="hero"
            config={config}
            brideName={first}
            groomName={second}
            monogram={monogram}
            headline={design.headline}
            subheadline={design.subheadline}
            weddingDateLabel={formattedDate}
            venueName={venues[0]?.name || event.primaryVenueName}
            city={event.city}
            coverImageUrl={design.coverImageUrl}
            coverImageSettings={design.coverImageSettings}
            householdName={resolvedHouseholdName || undefined}
            showHouseholdWelcome={cfgSec.showEnvelopeFamilyName || cfgSec.showPersonalizedWelcome}
            compact={compact}
            cardBackground={design.cardBackground}
          />
        ) : null;

      case 'invitation':
        return showInvitationMsg ? (
          <InvitationMessageSection
            key="invitation"
            config={config}
            brideName={first}
            groomName={second}
            familyBlessings={
              cfgSec.showFamilyDetails ? design.familyBlessings || event.familyNames : null
            }
            invitationMessage={design.invitationMessage}
            weddingDateLabel={formattedDate}
            cardBackground={design.cardBackground}
          />
        ) : null;

      case 'countdown':
        return showCountdown ? (
          <TempleCountdown
            key="countdown"
            config={config}
            targetIso={effectiveMainDate}
            endIso={event.endDate}
            coupleTitle={coupleTitle}
          />
        ) : null;

      case 'gallery':
        return showGallery ? (
          <CouplePhotographySection
            key="gallery"
            config={config}
            legacyGalleryUrls={design.galleryImageUrls || []}
            coupleTitle={coupleTitle}
          />
        ) : null;

      case 'events':
        return showEvents ? (
          <WeddingEventsSection
            key="events"
            config={config}
            functions={functions}
            timezone={event.timezone}
            showDressCode={cfgSec.showDressCode}
          />
        ) : null;

      case 'travel':
        return showTravel ? (
          <TravelAccommodationSection
            key="travel"
            config={config}
            travelNotes={event.travelNotes}
            hospitalityMessage={cfgSec.hospitalityInfoMessage}
            showTravel={cfgSec.showTravel || config.travelEntries.length > 0}
            showHospitality={cfgSec.showHospitality}
            showAccommodation={cfgSec.showAccommodation || config.accommodations.length > 0}
            showPickupDrop={cfgSec.showPickupDrop}
          />
        ) : null;

      case 'venue':
        return showVenue ? (
          <VenueDirectionsSection key="venue" config={config} data={data} />
        ) : null;

      case 'announcements':
        return showAnnouncements ? (
          <section
            key="announcements"
            aria-labelledby="rma-announcements-heading"
            className="mx-auto max-w-3xl px-4 py-8"
          >
            <div className="mb-5 text-center">
              <div
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: config.colors.headingColor }}
              >
                <Megaphone className="h-4 w-4" style={{ color: config.colors.iconColor }} />
                <span>Family Announcements</span>
              </div>
              <h2
                id="rma-announcements-heading"
                className="mt-1"
                style={resolveTypographyStyle(
                  config.typography.heading,
                  config.colors.headingColor,
                  1.75,
                )}
              >
                Celebration Updates
              </h2>
              <LotusDivider
                accentColor={config.colors.borderColor}
                primaryColor={config.colors.buttonColor}
                showLotus={config.decorations.lotusMotifs}
              />
            </div>
            <div className="space-y-3">
              {announcements.map((ann) => (
                <article
                  key={ann.id}
                  className="rma-temple-card p-5"
                  style={{
                    backgroundColor: config.colors.sectionBackground,
                    borderColor: config.colors.borderColor,
                  }}
                >
                  <h3
                    style={resolveTypographyStyle(
                      config.typography.eventTitle,
                      config.colors.eventTitleColor,
                      1.25,
                    )}
                  >
                    {ann.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed" style={{ color: config.colors.bodyTextColor }}>
                    {ann.message}
                  </p>
                  {ann.publishedAt && (
                    <p className="mt-2 text-xs opacity-75" style={{ color: config.colors.bodyTextColor }}>
                      Updated {formatDateInTz(ann.publishedAt, event.timezone)}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        ) : null;

      case 'rsvp':
        return showRsvp ? (
          <section
            key="rsvp"
            id="rsvp-section"
            aria-label="Household RSVP"
            className="mx-auto max-w-3xl px-4 py-8"
          >
            {rsvpSlot}
          </section>
        ) : null;

      case 'wishlist':
        return showWishlist ? (
          <section
            key="wishlist"
            id="wishlist-section"
            aria-labelledby="rma-wishlist-heading"
            className="mx-auto max-w-4xl px-4 py-10"
          >
            <div className="mb-6 text-center">
              <div
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: config.colors.headingColor }}
              >
                <Gift className="h-4 w-4" style={{ color: config.colors.iconColor }} />
                <span>Blessings &amp; Gifts</span>
              </div>
              <h2
                id="rma-wishlist-heading"
                className="mt-1"
                style={resolveTypographyStyle(
                  config.typography.heading,
                  config.colors.headingColor,
                  1.8,
                )}
              >
                Gift Wishlist
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {gifts.map((gift) => (
                <article
                  key={gift.id}
                  className="rma-temple-card flex flex-col justify-between p-5"
                  style={{
                    backgroundColor: config.colors.sectionBackground,
                    borderColor: config.colors.borderColor,
                  }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        style={resolveTypographyStyle(
                          config.typography.eventTitle,
                          config.colors.eventTitleColor,
                          1.25,
                        )}
                      >
                        {gift.title}
                      </h3>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        style={{
                          backgroundColor: `${config.colors.buttonColor}1A`,
                          color: config.colors.headingColor,
                        }}
                      >
                        {gift.category}
                      </span>
                    </div>
                    {gift.description && (
                      <p className="mt-2 text-sm" style={{ color: config.colors.bodyTextColor }}>
                        {gift.description}
                      </p>
                    )}
                    {gift.targetAmount != null && (
                      <p className="mt-2 text-xs font-semibold" style={{ color: config.colors.buttonColor }}>
                        Suggested value: {gift.currency} {gift.targetAmount.toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>

                  <div
                    className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3"
                    style={{ borderColor: `${config.colors.borderColor}44` }}
                  >
                    <span className="text-xs font-medium" style={{ color: config.colors.bodyTextColor }}>
                      {gift.isFullyReserved
                        ? 'Reserved by guests'
                        : `${gift.reservedCount} / ${gift.quantity} pledged`}
                    </span>

                    {onGiftAction && (
                      <div className="flex flex-wrap gap-2">
                        {gift.myIntent ? (
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold"
                            style={{
                              backgroundColor: `${config.colors.buttonColor}1A`,
                              color: config.colors.headingColor,
                            }}
                          >
                            <Heart className="h-3.5 w-3.5" />
                            Pledged ({gift.myIntent.intentType})
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={gift.isFullyReserved || giftBusyId === gift.id}
                              onClick={() => onGiftAction(gift.id, 'RESERVED')}
                              className="min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50"
                              style={{
                                backgroundColor: config.colors.buttonColor,
                                color: resolveContrastTextColor(config.colors.buttonColor),
                              }}
                            >
                              {giftBusyId === gift.id ? 'Saving…' : 'Reserve Gift'}
                            </button>
                            <button
                              type="button"
                              disabled={gift.isFullyReserved || giftBusyId === gift.id}
                              onClick={() => onGiftAction(gift.id, 'PLEDGED')}
                              className="min-h-[36px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50"
                              style={{
                                borderColor: config.colors.borderColor,
                                color: config.colors.headingColor,
                              }}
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
        ) : null;

      default:
        return null;
    }
  };

  return (
    <div
      className={`ram-mandir-ayodhya ${config.animations.enabled ? 'rma-anim-enabled' : ''}`}
      data-theme-slug="ram-mandir-ayodhya"
      data-testid="ram-mandir-ayodhya-template"
      style={{
        backgroundColor: config.colors.primaryBackground,
        color: config.colors.bodyTextColor,
        ['--rma-saffron' as string]: config.colors.buttonColor,
        ['--rma-gold' as string]: config.colors.borderColor,
        ['--rma-temple-red' as string]: config.colors.headingColor,
        ['--rma-sandstone' as string]: config.colors.secondaryBackground,
        ['--rma-ivory' as string]: config.colors.primaryBackground,
      }}
    >
      {demoBadge && (
        <div
          className="px-4 py-2 text-center text-xs font-semibold tracking-wide text-white"
          style={{ backgroundColor: config.colors.headingColor }}
        >
          {demoBadge}
        </div>
      )}

      {showOpeningStage && !skipEnvelopeGate && !entered && (
        <OpeningTempleStage
          config={config}
          brideName={first}
          groomName={second}
          monogram={monogram}
          weddingDateLabel={formattedDate}
          cityLabel={event.city}
          householdName={resolvedHouseholdName || undefined}
          showHouseholdWelcome={cfgSec.showEnvelopeFamilyName || cfgSec.showPersonalizedWelcome}
          compact={compact}
          onEnter={handleEnterInvitation}
        />
      )}

      {showBody && (
        <>
          {!compact && navItems.length > 1 && (
            <GuestQuickNav
              brandLabel={coupleTitle}
              items={navItems}
              hasRsvp={showRsvp}
              primaryColor={config.colors.headingColor}
              accentColor={config.colors.borderColor}
              surfaceColor={config.colors.primaryBackground}
              textColor={config.colors.bodyTextColor}
            />
          )}

          {config.sectionOrder.map((key) => renderSectionByKey(key))}

          {sections.footer !== false ? (
            <ClosingFooter
              config={config}
              monogram={monogram}
              signOffNames={design.coupleOrHostNames || event.hostNames}
              coverImageUrl={design.coverImageUrl}
              guestContactPhone={event.guestContactPhone}
              guestContactEmail={event.guestContactEmail}
              showContacts={showContacts}
            />
          ) : (
            !compact && (
              <PoweredByFooter
                asFooter
                textColor={config.colors.bodyTextColor}
                accentColor={config.colors.headingColor}
                className="py-5"
              />
            )
          )}
        </>
      )}
    </div>
  );
}
