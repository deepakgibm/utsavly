'use client';

import React, { useState } from 'react';
import type { EventGuestExperienceConfig } from '@utsavly/shared';
import { normalizeHinduWeddingCardConfig } from '@utsavly/shared';
import {
  GuestRsvpFlow,
  GuestRsvpState,
  GuestRsvpSubmitInput,
} from '@/components/guest/GuestRsvpFlow';
import {
  InvitationRenderData,
  InvitationRenderer,
} from '@/components/themes/InvitationRenderer';
import { apiFetch } from '@/lib/api';

export interface PublicGuestInvitePayload extends InvitationRenderData {
  event: InvitationRenderData['event'] & {
    id: string;
    slug?: string;
    rsvpEnabled: boolean;
    rsvpDeadline?: string | null;
    canSubmitRsvp: boolean;
    allowAdultsChildren: boolean;
    attendeeNamesOptional: boolean;
    maybeResponseEnabled: boolean;
    collectTravelDetails?: boolean;
    collectAccommodation?: boolean;
    collectPickupDrop?: boolean;
    collectDepartureDetails?: boolean;
  };
  household?: {
    id: string;
    householdName: string;
    inviteSlug?: string | null;
    guestGroup: string;
    members: Array<{ id: string; fullName: string; isChild: boolean }>;
  };
  guestConfig?: EventGuestExperienceConfig;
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
  rsvp: GuestRsvpState | null;
}

export function GuestInviteClient({
  token,
  eventSlug,
  guestSlug,
  mode = 'token',
  initialData,
}: {
  token?: string;
  eventSlug?: string;
  guestSlug?: string;
  mode?: 'token' | 'slug-guest' | 'slug-event';
  initialData: PublicGuestInvitePayload;
}) {
  const [data, setData] = useState<PublicGuestInvitePayload>(initialData);
  const [activeGuestSlug, setActiveGuestSlug] = useState<string | undefined>(guestSlug);
  const [personalUrlNotice, setPersonalUrlNotice] = useState<string | null>(null);
  const [giftBusyId, setGiftBusyId] = useState<string | null>(null);
  const [giftMessage, setGiftMessage] = useState<string | null>(null);

  const effectiveMode = activeGuestSlug && eventSlug ? 'slug-guest' : mode;

  const refreshInvitation = async (overrideGuestSlug?: string) => {
    const slugToUse = overrideGuestSlug || activeGuestSlug;
    const url =
      eventSlug && slugToUse
        ? `/public/event/${eventSlug}/guest/${slugToUse}`
        : eventSlug && effectiveMode === 'slug-event'
          ? `/public/event/${eventSlug}`
          : `/public/invite/${token}`;
    const fresh = await apiFetch<PublicGuestInvitePayload>(url, {
      skipAuth: true,
    });
    setData(fresh);
  };

  const handleRsvpSubmit = async (payload: GuestRsvpSubmitInput) => {
    if (effectiveMode === 'slug-guest' && eventSlug && activeGuestSlug) {
      await apiFetch(`/public/event/${eventSlug}/guest/${activeGuestSlug}/rsvp`, {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify(payload),
      });
      await refreshInvitation();
      return;
    }

    if (effectiveMode === 'slug-event' && eventSlug) {
      const res = await apiFetch<{
        householdName: string;
        inviteSlug: string;
        personalInviteUrl: string;
      }>(`/public/event/${eventSlug}/rsvp`, {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify(payload),
      });
      if (res.inviteSlug) {
        setActiveGuestSlug(res.inviteSlug);
        setPersonalUrlNotice(res.personalInviteUrl);
        await refreshInvitation(res.inviteSlug);
        return;
      }
      await refreshInvitation();
      return;
    }

    await apiFetch(`/public/invite/${token}/rsvp`, {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify(payload),
    });
    await refreshInvitation();
  };

  const handleGiftAction =
    effectiveMode === 'slug-event' && !activeGuestSlug
      ? undefined
      : async (giftId: string, intentType: 'INTERESTED' | 'RESERVED' | 'PLEDGED') => {
          setGiftBusyId(giftId);
          setGiftMessage(null);
          try {
            const url =
              effectiveMode === 'slug-guest' && eventSlug && activeGuestSlug
                ? `/public/event/${eventSlug}/guest/${activeGuestSlug}/gifts/${giftId}/intent`
                : `/public/invite/${token}/gifts/${giftId}/intent`;
            await apiFetch(url, {
              method: 'POST',
              skipAuth: true,
              body: JSON.stringify({ intentType }),
            });
            await refreshInvitation();
            setGiftMessage('Your gift preference has been recorded.');
          } catch (err) {
            setGiftMessage(err instanceof Error ? err.message : 'Could not update gift selection');
          } finally {
            setGiftBusyId(null);
          }
        };

  const weddingCardCfg =
    data.event.eventType === 'WEDDING' || data.design.cardConfig
      ? normalizeHinduWeddingCardConfig(data.design.cardConfig)
      : null;
  const rsvpPrimary = weddingCardCfg?.palette?.primary || data.design.customPalette?.primary;
  const rsvpAccent = weddingCardCfg?.palette?.accent || data.design.customPalette?.accent;
  const rsvpSurface = weddingCardCfg?.palette?.surface || data.design.customPalette?.surface;
  const rsvpBackground = weddingCardCfg?.palette?.background || data.design.customPalette?.background;
  const rsvpBorder = weddingCardCfg?.palette?.border;
  const rsvpText = weddingCardCfg?.palette?.text || data.design.customPalette?.text;

  const rsvpCard = data.event.rsvpEnabled ? (
    <GuestRsvpFlow
      eventType={data.event.eventType}
      eventTitle={data.event.title}
      coupleOrHostNames={data.design.coupleOrHostNames}
      startDate={data.event.mainEventDate || data.event.startDate}
      endDate={data.event.endDate}
      primaryVenueName={data.event.primaryVenueName}
      city={data.event.city}
      rsvpDeadline={data.event.rsvpDeadline}
      canSubmitRsvp={data.event.canSubmitRsvp}
      allowAdultsChildren={data.event.allowAdultsChildren}
      attendeeNamesOptional={data.event.attendeeNamesOptional}
      maybeResponseEnabled={data.event.maybeResponseEnabled}
      collectTravelDetails={data.event.collectTravelDetails ?? false}
      collectAccommodation={data.event.collectAccommodation ?? false}
      collectPickupDrop={data.event.collectPickupDrop ?? false}
      collectDepartureDetails={data.event.collectDepartureDetails ?? false}
      guestConfig={data.guestConfig}
      allowGuestIdentityEntry={effectiveMode === 'slug-event' && !data.household}
      household={data.household}
      functions={data.functions}
      rsvp={data.rsvp}
      earlyRsvpPrefill={data.earlyRsvpPrefill}
      onSubmit={handleRsvpSubmit}
      primaryColor={rsvpPrimary}
      accentColor={rsvpAccent}
      surfaceColor={rsvpSurface}
      backgroundColor={rsvpBackground}
      borderColor={rsvpBorder}
      textColor={rsvpText}
      rsvpVisualConfig={weddingCardCfg?.rsvpSection}
    />
  ) : undefined;

  return (
    <main id="main-content">
      {giftMessage && (
        <div
          role="status"
          className="bg-maroon-800 px-4 py-2.5 text-center text-sm font-medium text-ivory-50"
        >
          {giftMessage}
        </div>
      )}
      {personalUrlNotice && (
        <div
          role="status"
          className="bg-emerald-900 px-4 py-2.5 text-center text-xs font-medium text-ivory-50 sm:text-sm"
        >
          Your personal RSVP link for future updates:{' '}
          <a href={personalUrlNotice} className="underline">
            {personalUrlNotice}
          </a>
        </div>
      )}
      <InvitationRenderer
        data={data}
        rsvpSlot={rsvpCard}
        onGiftAction={handleGiftAction}
        giftBusyId={giftBusyId}
        introKey={activeGuestSlug ? `${eventSlug}-${activeGuestSlug}` : eventSlug || token || 'default'}
      />
    </main>
  );
}
