'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, MessageCircle, Sparkles } from 'lucide-react';
import { trackConversionEvent } from '@/lib/analytics';
import {
  getRamMandirThemePalette,
  getStandardThemePalette,
  normalizeGuestExperienceConfig,
  RAM_MANDIR_THEME_SLUG,
  STANDARD_THEME_SLUG,
} from '@utsavly/shared';
import {
  GuestRsvpFlow,
  GuestRsvpState,
  GuestRsvpSubmitInput,
} from '@/components/guest/GuestRsvpFlow';
import {
  InvitationRenderData,
  InvitationRenderer,
} from '@/components/themes/InvitationRenderer';

const DEMO_BASE_DATA: InvitationRenderData = {
  event: {
    eventType: 'WEDDING',
    title: 'Wedding of Yash & Anjali',
    subtitle: 'Five Celebrations of Love, Music & Heritage',
    hostNames: 'The Yash & Anjali Family',
    honoreePrimaryName: 'Yash',
    honoreeSecondaryName: 'Anjali',
    familyNames:
      'Together with our families, we look forward to celebrating this beautiful occasion with you.',
    description:
      'From late-evening chai talks in Jaipur to sunrise walks by Lake Pichola, every chapter has brought us together. We cannot wait to welcome you to Udaipur for four joyful days of rituals, melodies, and warm hospitality.',
    startDate: '2027-01-18T13:30:00.000Z',
    mainEventDate: '2027-01-18T13:30:00.000Z',
    endDate: '2027-01-19T18:30:00.000Z',
    timezone: 'Asia/Kolkata',
    city: 'Udaipur',
    primaryVenueName: 'Royal Palace',
    directionsUrl: 'https://maps.google.com/?q=City+Palace+Udaipur',
    directionsLabel: 'Get Directions',
    directionsNotes: 'Enter via the Palace East Archway; our hospitality team will greet you at the courtyard.',
    parkingNotes: 'Complimentary valet parking available at the Main Gate.',
    travelNotes:
      'Complimentary airport & railway station transfers operate from Maharana Pratap Airport (UDR) and Udaipur City Station (UDZ) on 16–18 January.\n\nShare your arrival details in the RSVP section below so our hospitality desk can reserve your room and pickup.',
    guestContactPhone: '+91 98100 00000',
    guestContactEmail: 'hospitality@hamarautsav.demo',
  },
  design: {
    themeSlug: RAM_MANDIR_THEME_SLUG,
    headline: 'Shubh Vivah',
    subheadline: 'With the blessings of Shri Ram',
    coupleOrHostNames: 'Yash & Anjali',
    familyBlessings:
      'Together with our families, we look forward to celebrating this beautiful occasion with you.',
    invitationMessage:
      'With love and joy, we invite your family to join us in Udaipur as we celebrate the wedding of Yash & Anjali. Your presence, laughter, and blessings mean the world to us.',
    coverImageUrl: '/images/hero-indian-wedding.jpg',
    coverImageSettings: {
      layout: 'background',
      aspectPreset: 'landscape',
      fitMode: 'fill',
      focalX: 50,
      focalY: 35,
      zoom: 1,
      rotation: 0,
    },
    galleryImageUrls: [
      '/images/hero-indian-wedding.jpg',
      '/images/themes/royal-indian.jpg',
      '/images/themes/floral-garden.jpg',
      '/images/themes/modern-indian.jpg',
    ],
    customPalette: getRamMandirThemePalette(),
    visibleSections: {
      hero: true,
      story: true,
      functions: true,
      venue: true,
      travel: true,
      rsvp: true,
      wishlist: true,
      announcements: true,
      contacts: true,
    },
  },
  household: {
    householdName: 'Sharma Family',
  },
  guestConfig: normalizeGuestExperienceConfig(
    {
      sections: {
        showPersonalizedWelcome: true,
        showGaneshBlessing: true,
        showCoupleHandsAnimation: true,
        showEnvelopeAnimation: true,
        showMainCover: true,
        showCountdown: true,
        showFamilyDetails: true,
        showFunctions: true,
        showDressCode: true,
        showTravel: true,
        showHospitality: true,
        showAccommodation: true,
        showPickupDrop: true,
        showGifts: true,
        showCoupleStory: true,
        showGallery: true,
        showContactInformation: true,
        coupleNameFormat: 'and',
        customCoupleSeparator: '',
        showEnvelopeFamilyName: false,
        envelopeFamilyNameText: '',
        showHostInvitationName: false,
        hostDisplayName: '',
        hostDisplayType: 'family',
        hostInvitePhrase: 'Cordially invites you to',
        celebrationsBgStyle: 'mandala',
        celebrationsBgImageUrl: '',
        celebrationsBgOpacity: 18,
        hospitalityInfoMessage:
          'Complimentary airport and station shuttles along with hotel concierge check-in are arranged for all outstation guests.',
      },
      rsvp: {
        showDeclineOption: true,
        collectTravelInfo: true,
        travelCollectionMode: 'detailed',
        collectDepartureDate: true,
        collectDepartureTime: true,
        collectHospitality: true,
        collectCheckInDate: true,
        collectCheckOutDate: true,
        collectDropRequired: true,
        collectPickupLocation: true,
        collectHospitalityNotes: true,
      },
    },
    'WEDDING',
  ),
  announcements: [
    {
      id: 'demo-ann-1',
      title: 'Welcome Hospitality & Shuttle Desk',
      message:
        'Our hospitality team will greet you at Udaipur Airport & Udaipur City Railway Station for seamless transfers to your hotel.',
      publishedAt: '2027-01-10T09:00:00.000Z',
    },
  ],
  functions: [
    {
      id: 'demo-fn-haldi',
      title: 'Haldi Ceremony',
      description:
        'A sunlit morning of turmeric blessings, marigold petals, dhol beats, and refreshing thandai.',
      functionDate: '2027-01-16T04:30:00.000Z',
      startTime: '10:00',
      endTime: '13:00',
      venueName: 'Family Residence',
      address: 'Fateh Sagar Enclave, Udaipur',
      googleMapsUrl: 'https://maps.google.com/?q=Fateh+Sagar+Udaipur',
      dressCode: 'Yellow / Traditional',
      publishedNotes: 'Breathable cotton or linen kurtas & sarees recommended for sunny courtyard seating.',
    },
    {
      id: 'demo-fn-mehendi',
      title: 'Mehendi Ceremony',
      description:
        'Intricate henna artistry, folk melodies, chaat counters, and afternoon tea in the garden.',
      functionDate: '2027-01-17T10:30:00.000Z',
      startTime: '16:00',
      endTime: '18:30',
      venueName: 'Celebration Garden',
      address: 'Saheliyon Road, Udaipur',
      googleMapsUrl: 'https://maps.google.com/?q=Saheliyon+Ki+Bari+Udaipur',
      dressCode: 'Green / Festive',
      publishedNotes: 'Wedges or festive juttis recommended for the manicured lawns.',
    },
    {
      id: 'demo-fn-sangeet',
      title: 'Sangeet Night',
      description:
        'An evening of family dance performances, live melodies, cocktails, and dinner under the stars.',
      functionDate: '2027-01-17T14:00:00.000Z',
      startTime: '19:30',
      endTime: '23:30',
      venueName: 'Royal Palace',
      address: 'Pichola Heritage Road, Udaipur',
      googleMapsUrl: 'https://maps.google.com/?q=City+Palace+Udaipur',
      dressCode: 'Indo-Western Glam',
    },
    {
      id: 'demo-fn-wedding',
      title: 'Wedding Ceremony',
      description:
        'Baraat welcome, sacred pheras under the floral mandap, and celebratory royal feast.',
      functionDate: '2027-01-18T13:30:00.000Z',
      startTime: '19:00',
      endTime: '23:30',
      venueName: 'Royal Palace',
      address: 'Pichola Heritage Road, Udaipur',
      googleMapsUrl: 'https://maps.google.com/?q=City+Palace+Udaipur',
      dressCode: 'Traditional / Ethnic',
      publishedNotes: 'Evenings by the lake can get crisp — bring a light shawl or stole.',
    },
    {
      id: 'demo-fn-reception',
      title: 'Reception',
      description:
        'Evening toasts, live acoustic fusion, and grand dinner celebrating the newlyweds.',
      functionDate: '2027-01-19T14:00:00.000Z',
      startTime: '19:30',
      endTime: '23:30',
      venueName: 'Grand Ballroom',
      address: 'Royal Palace Wing, Udaipur',
      googleMapsUrl: 'https://maps.google.com/?q=Lake+Pichola+Udaipur',
      dressCode: 'Formal / Evening Couture',
    },
  ],
  venues: [
    {
      id: 'demo-venue-1',
      name: 'Royal Palace & Grand Ballroom',
      addressLine: 'Pichola Heritage Road, Old City',
      city: 'Udaipur',
      state: 'Rajasthan',
      googleMapsUrl: 'https://maps.google.com/?q=City+Palace+Udaipur',
      landmark: 'Opposite Lake Pichola East Promenade',
      parkingNotes: 'Complimentary valet parking at the Palace Main Archway.',
    },
    {
      id: 'demo-venue-2',
      name: 'Celebration Garden',
      addressLine: 'Saheliyon Road, Panchwati',
      city: 'Udaipur',
      state: 'Rajasthan',
      googleMapsUrl: 'https://maps.google.com/?q=Saheliyon+Ki+Bari+Udaipur',
      landmark: '200m east of Fateh Sagar Promenade',
      parkingNotes: 'Dedicated guest drop-off lane and shaded valet bay.',
    },
  ],
  gifts: [
    {
      id: 'demo-gift-1',
      title: 'Switzerland Honeymoon Experience',
      description: 'Scenic Glacier Express rail journey and alpine lake stay.',
      imageUrl: '/images/themes/floral-garden.jpg',
      category: 'Honeymoon Experience',
      targetAmount: 35000,
      currency: 'INR',
      quantity: 4,
      allowMultiplePledges: true,
      reservedCount: 1,
      isFullyReserved: false,
      myIntent: null,
    },
    {
      id: 'demo-gift-2',
      title: 'Romantic Dinner Experience',
      description: 'Candlelight lakeside tasting dinner on our first getaway.',
      imageUrl: '/images/themes/royal-indian.jpg',
      category: 'Dining Experience',
      targetAmount: 12000,
      currency: 'INR',
      quantity: 1,
      allowMultiplePledges: false,
      reservedCount: 0,
      isFullyReserved: false,
      myIntent: null,
    },
    {
      id: 'demo-gift-3',
      title: 'Travel Contribution',
      description: 'Contribute toward flights and local adventures on our honeymoon.',
      category: 'Travel',
      targetAmount: 15000,
      currency: 'INR',
      quantity: 5,
      allowMultiplePledges: true,
      reservedCount: 2,
      isFullyReserved: false,
      myIntent: null,
    },
    {
      id: 'demo-gift-4',
      title: 'Home Essentials',
      description: 'Artisanal stoneware and brass accents for our new home.',
      imageUrl: '/images/themes/modern-indian.jpg',
      category: 'Home & Living',
      targetAmount: 18000,
      currency: 'INR',
      quantity: 1,
      allowMultiplePledges: false,
      reservedCount: 0,
      isFullyReserved: false,
      myIntent: null,
    },
  ],
};

const DEMO_HOUSEHOLD = {
  id: 'demo-hh',
  householdName: 'Sharma Family',
  maxAttendees: 4,
  members: [
    { id: 'm1', fullName: 'Raj Sharma', isChild: false },
    { id: 'm2', fullName: 'Neha Sharma', isChild: false },
    { id: 'm3', fullName: 'Aarav Sharma', isChild: true },
  ],
};

export function DemoInviteClient() {
  const [demoThemeSlug, setDemoThemeSlug] = useState<string>(RAM_MANDIR_THEME_SLUG);
  const [rsvp, setRsvp] = useState<GuestRsvpState | null>(null);
  const [gifts, setGifts] = useState(DEMO_BASE_DATA.gifts);
  const [giftNotice, setGiftNotice] = useState<string | null>(null);

  const activeDemoPalette =
    demoThemeSlug === STANDARD_THEME_SLUG ? getStandardThemePalette() : getRamMandirThemePalette();
  const activeDemoData: InvitationRenderData = {
    ...DEMO_BASE_DATA,
    design: {
      ...DEMO_BASE_DATA.design,
      themeSlug: demoThemeSlug,
      customPalette: activeDemoPalette,
    },
    gifts,
  };

  const handleDemoSubmit = async (payload: GuestRsvpSubmitInput) => {
    setRsvp({
      status: payload.status,
      adultsCount: payload.adultsCount,
      childrenCount: payload.childrenCount,
      attendeeNames: payload.attendeeNames,
      guestMessage: payload.guestMessage,
      arrivalDate: payload.arrivalDate,
      arrivalTime: payload.arrivalTime,
      arrivalUnconfirmed: payload.arrivalUnconfirmed,
      travelGroups: payload.travelGroups,
      needsAccommodation: payload.needsAccommodation,
      checkInDate: payload.checkInDate,
      checkOutDate: payload.checkOutDate,
      needsPickup: payload.needsPickup,
      needsDrop: payload.needsDrop,
      pickupLocation: payload.pickupLocation,
      hospitalityNotes: payload.hospitalityNotes,
      specialArrangements: payload.specialArrangements,
      departureDate: payload.departureDate,
      departureTime: payload.departureTime,
      departureMode: payload.departureMode,
      departureAssistance: payload.departureAssistance,
      respondedAt: new Date().toISOString(),
      functionRsvps: payload.functionRsvps,
    });
    trackConversionEvent('demo_interaction', {
      action: 'rsvp_submitted',
      theme_slug: demoThemeSlug,
    });
  };

  const handleDemoGift = (
    giftId: string,
    intentType: 'INTERESTED' | 'RESERVED' | 'PLEDGED',
  ) => {
    setGifts((prev) =>
      prev.map((g) =>
        g.id === giftId
          ? {
              ...g,
              reservedCount: intentType === 'RESERVED' ? g.reservedCount + 1 : g.reservedCount,
              isFullyReserved: !g.allowMultiplePledges && intentType === 'RESERVED',
              myIntent: { intentType },
            }
          : g,
      ),
    );
    setGiftNotice(`Demo preview: marked "${intentType}" locally (not saved to a live database).`);
  };

  const rsvpCard = (
    <GuestRsvpFlow
      eventTitle={DEMO_BASE_DATA.event.title}
      coupleOrHostNames={DEMO_BASE_DATA.design.coupleOrHostNames}
      startDate={DEMO_BASE_DATA.event.startDate}
      endDate={DEMO_BASE_DATA.event.endDate}
      primaryVenueName={DEMO_BASE_DATA.event.primaryVenueName}
      city={DEMO_BASE_DATA.event.city}
      rsvpDeadline="2027-01-05T18:30:00.000Z"
      canSubmitRsvp
      allowAdultsChildren
      attendeeNamesOptional
      maybeResponseEnabled
      collectTravelDetails
      collectAccommodation
      collectPickupDrop
      collectDepartureDetails
      guestConfig={DEMO_BASE_DATA.guestConfig}
      household={DEMO_HOUSEHOLD}
      functions={DEMO_BASE_DATA.functions}
      rsvp={rsvp}
      isDemoPreview
      onSubmit={handleDemoSubmit}
      primaryColor={activeDemoPalette.primary}
      accentColor={activeDemoPalette.accent}
      surfaceColor={(activeDemoPalette as Record<string, string | undefined>).surface}
      backgroundColor={(activeDemoPalette as Record<string, string | undefined>).background}
      textColor={(activeDemoPalette as Record<string, string | undefined>).text}
    />
  );

  return (
    <main id="main-content">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ivory-300 bg-white px-4 py-2.5 text-xs text-ink-700 sm:px-6">
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/"
            className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-maroon-800 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Hamara Utsav
          </Link>
          <Link
            href="/preview"
            onClick={() => trackConversionEvent('cta_click', { cta_name: 'demo_to_preview' })}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-plum-800 px-3 font-semibold text-white hover:bg-plum-900"
          >
            <Sparkles className="h-3.5 w-3.5" /> Personalize With Your Names
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-ink-600">
            <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
            <span>Interactive Guest Demo:</span>
          </span>
          <div className="inline-flex rounded-lg border border-ivory-300 bg-ivory-50 p-0.5">
            <button
              type="button"
              onClick={() => {
                setDemoThemeSlug(RAM_MANDIR_THEME_SLUG);
                trackConversionEvent('demo_interaction', {
                  action: 'theme_switched',
                  theme_slug: RAM_MANDIR_THEME_SLUG,
                });
              }}
              aria-pressed={demoThemeSlug === RAM_MANDIR_THEME_SLUG}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                demoThemeSlug === RAM_MANDIR_THEME_SLUG
                  ? 'bg-[#D97732] text-white'
                  : 'text-ink-700 hover:bg-white'
              }`}
            >
              Ram Mandir – Ayodhya
            </button>
            <button
              type="button"
              onClick={() => {
                setDemoThemeSlug(STANDARD_THEME_SLUG);
                trackConversionEvent('demo_interaction', {
                  action: 'theme_switched',
                  theme_slug: STANDARD_THEME_SLUG,
                });
              }}
              aria-pressed={demoThemeSlug === STANDARD_THEME_SLUG}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                demoThemeSlug === STANDARD_THEME_SLUG
                  ? 'bg-[#084c3e] text-white'
                  : 'text-ink-700 hover:bg-white'
              }`}
            >
              Emerald &amp; Ivory
            </button>
          </div>
        </div>
      </div>

      {giftNotice && (
        <div
          role="status"
          className="bg-maroon-800 px-4 py-2.5 text-center text-xs font-medium text-ivory-50 sm:text-sm"
        >
          {giftNotice}
        </div>
      )}

      <InvitationRenderer
        data={activeDemoData}
        rsvpSlot={rsvpCard}
        onGiftAction={handleDemoGift}
        introKey={`yash-anjali-demo-${demoThemeSlug}`}
        demoBadge="Sample Wedding Showcase — Demonstration Content (Yash and Anjali)"
      />
    </main>
  );
}
