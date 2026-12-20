'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  COUPLE_NAME_ORDERS,
  DEFAULT_WEDDING_FUNCTIONS,
  EventTypeSlug,
  HINDU_WEDDING_TEMPLATES,
  INVITATION_HOST_SIDES,
  INVITATION_HOST_SIDE_LABELS,
  isValidHttpUrl,
  normalizeCustomSlug,
  RAM_MANDIR_THEME_META,
  resolveEffectiveCoupleNameOrder,
  resolveOrderedCoupleNames,
  STANDARD_THEME_NAME,
  STANDARD_THEME_SLUG,
  STANDARD_THEME_SUBTITLE,
  suggestEventSlug,
  toggleCoupleNameOrder,
  type CoupleNameOrder,
  type InvitationHostSide,
} from '@utsavly/shared';
import { ArrowLeft, ArrowLeftRight, ArrowRight, Check, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { SaveTheDateChoiceScreen } from '@/features/wedding/save-the-date/components/SaveTheDateChoiceScreen';
import { useSaveTheDateFlag } from '@/features/wedding/save-the-date/hooks/useSaveTheDateFlag';
import { saveTheDateApi } from '@/features/wedding/save-the-date/services/saveTheDateApi';
import { Button, Card, Input, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { getConfiguredAppHost } from '@/lib/app-url';

const EVENT_TYPES: Array<{ value: EventTypeSlug; label: string; desc: string }> = [
  { value: EventTypeSlug.WEDDING, label: 'Wedding', desc: 'Multi-function ceremonies, Haldi to Reception' },
  { value: EventTypeSlug.BIRTHDAY, label: 'Birthday', desc: 'Milestones, kids parties & evening dinners' },
  { value: EventTypeSlug.ANNIVERSARY, label: 'Anniversary', desc: 'Silver, Golden & intimate family toasts' },
  { value: EventTypeSlug.ENGAGEMENT, label: 'Engagement', desc: 'Roka, Sagai & ring exchange celebrations' },
  { value: EventTypeSlug.BABY_SHOWER, label: 'Baby Shower', desc: 'Godh Bharai & daytime family blessings' },
  { value: EventTypeSlug.HOUSEWARMING, label: 'Housewarming', desc: 'Griha Pravesh puja & welcoming meal' },
  { value: EventTypeSlug.CORPORATE_EVENT, label: 'Corporate Event', desc: 'Offsites, townhalls & annual galas' },
  { value: EventTypeSlug.OTHER, label: 'Other / Reunion', desc: 'Custom gatherings and family reunions' },
];

interface WizardFunctionRow {
  title: string;
  description: string;
  functionDate: string;
  startTime: string;
  endTime: string;
  venueName: string;
  address: string;
  googleMapsUrl: string;
  dressCode: string;
}

export default function NewEventWizardPage() {
  const router = useRouter();
  const { setActiveEventId, refetchEvents } = useDashboardEvent();
  const { enabled: saveTheDateEnabled } = useSaveTheDateFlag();
  const [step, setStep] = useState(1);
  const [showWeddingChoice, setShowWeddingChoice] = useState(false);
  const [weddingFlowMode, setWeddingFlowMode] = useState<'invitation' | 'save_the_date'>('invitation');
  const [stdHostSide, setStdHostSide] = useState<InvitationHostSide>('BOTH_FAMILIES');
  const [stdCoupleOrder, setStdCoupleOrder] = useState<CoupleNameOrder>('BRIDE_FIRST');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const defaultStart = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const defaultEnd = new Date(Date.now() + 33 * 86400000).toISOString().slice(0, 10);

  const defaultMainWeddingDate = new Date(Date.now() + 32 * 86400000).toISOString().slice(0, 10);
  const shiftDateIso = (baseIso: string, deltaDays: number) => {
    const base = new Date(`${baseIso}T12:00:00`);
    if (Number.isNaN(base.getTime())) return baseIso;
    base.setDate(base.getDate() + deltaDays);
    return base.toISOString().slice(0, 10);
  };

  const [eventType, setEventType] = useState<EventTypeSlug>(EventTypeSlug.WEDDING);
  const [title, setTitle] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [hostNames, setHostNames] = useState('');
  const [honoreePrimaryName, setHonoreePrimaryName] = useState('');
  const [honoreeSecondaryName, setHonoreeSecondaryName] = useState('');
  const [familyNames, setFamilyNames] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);
  const [mainEventDate, setMainEventDate] = useState(defaultMainWeddingDate);
  const [mainWeddingTime, setMainWeddingTime] = useState('');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [city, setCity] = useState('');
  const [primaryVenueName, setPrimaryVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [directionsUrl, setDirectionsUrl] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');

  const buildWeddingFunctionRows = (weddingDateIso: string, venue: string) =>
    DEFAULT_WEDDING_FUNCTIONS.map((fn) => {
      // Offset around the Main Wedding Date (Shubh Vivah) without ever deriving Main Wedding Date from functions
      const relDays = fn.offsetDays - 2;
      return {
        title: fn.title,
        description: fn.description,
        functionDate: shiftDateIso(weddingDateIso, relDays),
        startTime: fn.startTime,
        endTime: fn.endTime,
        venueName: venue,
        address: '',
        googleMapsUrl: '',
        dressCode: fn.dressCode,
      };
    });

  const [functions, setFunctions] = useState<WizardFunctionRow[]>(() =>
    buildWeddingFunctionRows(defaultMainWeddingDate, ''),
  );

  const [rsvpEnabled, setRsvpEnabled] = useState(true);
  const [rsvpDeadline, setRsvpDeadline] = useState('');
  const [defaultMaxGuests, setDefaultMaxGuests] = useState(4);
  const [allowAdultsChildren, setAllowAdultsChildren] = useState(true);
  const [attendeeNamesOptional, setAttendeeNamesOptional] = useState(true);
  const [maybeResponseEnabled, setMaybeResponseEnabled] = useState(true);
  const [selectedThemeId, setSelectedThemeId] = useState('');

  const { data: themes = [] } = useQuery({
    queryKey: ['wizard-invitation-themes'],
    queryFn: () =>
      apiFetch<
        Array<{
          id: string;
          slug: string;
          name: string;
          description: string;
          previewImageUrl?: string | null;
        }>
      >('/templates/themes'),
  });

  const activeThemeId =
    selectedThemeId ||
    themes.find((t) => t.slug === RAM_MANDIR_THEME_META.slug)?.id ||
    themes[0]?.id ||
    '';

  const isWedding = eventType === EventTypeSlug.WEDDING;

  const handleSelectEventType = (val: EventTypeSlug) => {
    setEventType(val);
    if (val === EventTypeSlug.WEDDING) {
      setFunctions(buildWeddingFunctionRows(mainEventDate, primaryVenueName));
    } else {
      setFunctions([
        {
          title: 'Main Celebration',
          description: 'Join us for an unforgettable gathering.',
          functionDate: startDate,
          startTime: '18:30',
          endTime: '22:30',
          venueName: primaryVenueName,
          address: '',
          googleMapsUrl: '',
          dressCode: 'Festive / Smart Casual',
        },
      ]);
    }
  };

  const handleSaveDraft = async () => {
    setError(null);
    if (isWedding) {
      if (!title.trim()) {
        setError('Please enter Event Title / Couple Names.');
        setStep(2);
        return;
      }
      if (!mainEventDate) {
        setError('Main Wedding Date is required.');
        setStep(2);
        return;
      }
      if (directionsUrl.trim() && !isValidHttpUrl(directionsUrl)) {
        setError('Please enter a valid Google Maps URL starting with http:// or https://.');
        setStep(2);
        return;
      }
    } else if (!title.trim() || !hostNames.trim()) {
      setError('Please enter Event Title and Host Names.');
      setStep(2);
      return;
    }

    const derivedMarriageHosts =
      honoreePrimaryName.trim() && honoreeSecondaryName.trim()
        ? `${honoreePrimaryName.trim()} & ${honoreeSecondaryName.trim()} Families`
        : title.trim();

    setSubmitting(true);
    try {
      const payload = isWedding
        ? {
            eventType,
            title,
            slug: customSlug.trim() || undefined,
            hostNames: derivedMarriageHosts,
            honoreePrimaryName: honoreePrimaryName || undefined,
            honoreeSecondaryName: honoreeSecondaryName || undefined,
            mainEventDate: new Date(`${mainEventDate}T12:00:00`).toISOString(),
            mainWeddingTime: mainWeddingTime.trim() || undefined,
            city: city || undefined,
            primaryVenueName: primaryVenueName || undefined,
            venueAddress: venueAddress.trim() || undefined,
            directionsUrl: directionsUrl.trim() || undefined,
            rsvpEnabled,
            rsvpDeadline: rsvpDeadline ? new Date(`${rsvpDeadline}T23:59:00`).toISOString() : undefined,
            defaultMaxGuests,
            allowAdultsChildren,
            attendeeNamesOptional,
            maybeResponseEnabled,
            functions: functions
              .filter((f) => f.title.trim())
              .map((f) => ({
                title: f.title,
                description: f.description || undefined,
                functionDate: new Date(
                  `${f.functionDate || mainEventDate}T${f.startTime || '12:00'}:00`,
                ).toISOString(),
                startTime: f.startTime || '18:00',
                endTime: f.endTime || undefined,
                venueName: f.venueName || primaryVenueName || undefined,
                address: f.address || venueAddress || undefined,
                googleMapsUrl: f.googleMapsUrl || directionsUrl || undefined,
                dressCode: f.dressCode || undefined,
              })),
          }
        : {
            eventType,
            title,
            slug: customSlug.trim() || undefined,
            hostNames,
            honoreePrimaryName: honoreePrimaryName || undefined,
            honoreeSecondaryName: honoreeSecondaryName || undefined,
            familyNames: familyNames || undefined,
            description: description || undefined,
            startDate: new Date(`${startDate}T09:00:00`).toISOString(),
            endDate: new Date(`${endDate}T23:00:00`).toISOString(),
            timezone,
            city: city || undefined,
            primaryVenueName: primaryVenueName || undefined,
            coverImageUrl: coverImageUrl || undefined,
            themeId: activeThemeId || undefined,
            rsvpEnabled,
            rsvpDeadline: rsvpDeadline ? new Date(`${rsvpDeadline}T23:59:00`).toISOString() : undefined,
            defaultMaxGuests,
            allowAdultsChildren,
            attendeeNamesOptional,
            maybeResponseEnabled,
            functions: functions
              .filter((f) => f.title.trim())
              .map((f) => ({
                title: f.title,
                description: f.description || undefined,
                functionDate: new Date(
                  `${f.functionDate || startDate}T${f.startTime || '12:00'}:00`,
                ).toISOString(),
                startTime: f.startTime || '18:00',
                endTime: f.endTime || undefined,
                venueName: f.venueName || primaryVenueName || undefined,
                address: f.address || undefined,
                googleMapsUrl: f.googleMapsUrl || undefined,
                dressCode: f.dressCode || undefined,
              })),
          };

      const created = await apiFetch<{ id: string }>('/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setActiveEventId(created.id);
      await refetchEvents();
      router.push('/dashboard/designer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create event');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSaveTheDateEvent = async () => {
    setError(null);
    if (!honoreePrimaryName.trim() && !honoreeSecondaryName.trim()) {
      setError('Please enter at least the Groom Name or Bride Name.');
      return;
    }
    if (!mainEventDate) {
      setError('Wedding Date is required.');
      return;
    }

    const ordered = resolveOrderedCoupleNames({
      brideName: honoreeSecondaryName,
      groomName: honoreePrimaryName,
      hostSide: stdHostSide,
      coupleNameOrder: stdCoupleOrder,
    });
    const derivedTitle =
      title.trim() || `${ordered.combined} Wedding`.trim();
    const derivedHosts =
      honoreePrimaryName.trim() && honoreeSecondaryName.trim()
        ? `${ordered.combined} Families`
        : derivedTitle;

    setSubmitting(true);
    try {
      const createdEvent = await apiFetch<{ id: string }>('/events', {
        method: 'POST',
        body: JSON.stringify({
          eventType: EventTypeSlug.WEDDING,
          title: derivedTitle,
          slug: customSlug.trim() || undefined,
          hostNames: derivedHosts,
          honoreePrimaryName: honoreePrimaryName.trim() || undefined,
          honoreeSecondaryName: honoreeSecondaryName.trim() || undefined,
          defaultHostSide: stdHostSide,
          defaultCoupleNameOrder: stdCoupleOrder,
          mainEventDate: new Date(`${mainEventDate}T12:00:00`).toISOString(),
          mainWeddingTime: mainWeddingTime.trim() || undefined,
          city: city.trim() || undefined,
          primaryVenueName: primaryVenueName.trim() || undefined,
          rsvpEnabled: true,
          functions: [],
        }),
      });

      setActiveEventId(createdEvent.id);
      await refetchEvents();

      const createdStd = await saveTheDateApi.create({
        eventId: createdEvent.id,
        groomName: honoreePrimaryName.trim(),
        brideName: honoreeSecondaryName.trim(),
        hostSide: stdHostSide,
        coupleNameOrder: stdCoupleOrder,
        weddingDate: mainEventDate,
        weddingTime: mainWeddingTime.trim() || undefined,
        showTime: true,
        venueName: primaryVenueName.trim() || undefined,
        city: city.trim() || undefined,
        rsvpEnabled: false,
      });

      router.push(`/dashboard/save-the-date/${createdStd.id}?openTemplates=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create wedding Save the Date');
    } finally {
      setSubmitting(false);
    }
  };

  const STEP_LABELS =
    weddingFlowMode === 'save_the_date'
      ? ['Event Type', 'Save the Date Details']
      : [
          'Event Type',
          'Basic Details',
          'Functions',
          'Invitation Theme',
          'Guest Settings',
          'Review & Save',
        ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
          Step {step} of {STEP_LABELS.length}
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
          Create New Celebration
        </h1>
      </div>

      {/* Stepper */}
      <nav aria-label="Wizard Progress">
        <ol
          className={`grid grid-cols-2 gap-2 ${
            STEP_LABELS.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-6'
          }`}
        >
          {STEP_LABELS.map((label, idx) => {
            const num = idx + 1;
            const current = step === num;
            const done = step > num;
            return (
              <li
                key={label}
                aria-current={current ? 'step' : undefined}
                className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                  current
                    ? 'border-maroon-800 bg-maroon-800 text-white'
                    : done
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'border-ivory-300 bg-white text-ink-500'
                }`}
              >
                {num}. {label}
              </li>
            );
          })}
        </ol>
      </nav>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <Card className="p-6 sm:p-8">
        {step === 1 && showWeddingChoice && isWedding && saveTheDateEnabled && (
          <SaveTheDateChoiceScreen
            onChooseInvitation={() => {
              setWeddingFlowMode('invitation');
              setShowWeddingChoice(false);
              setStep(2);
            }}
            onChooseSaveTheDate={() => {
              setWeddingFlowMode('save_the_date');
              setShowWeddingChoice(false);
              setStep(2);
            }}
          />
        )}

        {step === 1 && !(showWeddingChoice && isWedding && saveTheDateEnabled) && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              What are we celebrating?
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {EVENT_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => handleSelectEventType(t.value)}
                  className={`rounded-2xl border p-4 text-left transition-colors ${
                    eventType === t.value
                      ? 'border-maroon-800 bg-maroon-50 ring-2 ring-maroon-800/30'
                      : 'border-ivory-300 bg-white hover:bg-ivory-50'
                  }`}
                >
                  <p className="font-serif text-xl font-semibold text-maroon-900">{t.label}</p>
                  <p className="mt-1 text-xs text-ink-700">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && weddingFlowMode === 'save_the_date' && isWedding ? (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              Save the Date Wedding Details
            </h2>
            <p className="text-xs text-ink-600">
              Creates your wedding celebration under My Events and opens the Save the Date designer. You can add functions and create a Full Wedding Invitation under this same event anytime later.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Groom's Full Name"
                placeholder="e.g., Aarav Sharma"
                value={honoreePrimaryName}
                onChange={(e) => setHonoreePrimaryName(e.target.value)}
              />
              <Input
                label="Bride's Full Name"
                placeholder="e.g., Meera Kapoor"
                value={honoreeSecondaryName}
                onChange={(e) => setHonoreeSecondaryName(e.target.value)}
              />

              <div className="sm:col-span-2 grid gap-3 rounded-xl border border-ivory-200 bg-ivory-50 p-4 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-maroon-900">
                    Who is sending this invitation?
                  </span>
                  <select
                    aria-label="Who is sending this invitation?"
                    value={stdHostSide}
                    onChange={(e) => {
                      const nextSide = e.target.value as InvitationHostSide;
                      setStdHostSide(nextSide);
                      setStdCoupleOrder(
                        resolveEffectiveCoupleNameOrder({
                          hostSide: nextSide,
                          coupleNameOrder: stdCoupleOrder,
                        }),
                      );
                    }}
                    className="h-10 w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm text-ink-900"
                  >
                    {INVITATION_HOST_SIDES.map((side) => (
                      <option key={side} value={side}>
                        {INVITATION_HOST_SIDE_LABELS[side]}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-ink-500">Name display order</p>
                    <p className="text-sm font-semibold text-maroon-900">
                      {resolveOrderedCoupleNames({
                        brideName: honoreeSecondaryName || 'Bride',
                        groomName: honoreePrimaryName || 'Groom',
                        hostSide: stdHostSide,
                        coupleNameOrder: stdCoupleOrder,
                      }).combined}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (stdHostSide === 'BRIDE_FAMILY' || stdHostSide === 'GROOM_FAMILY') {
                        setStdHostSide('CUSTOM');
                      }
                      setStdCoupleOrder(toggleCoupleNameOrder(stdCoupleOrder));
                    }}
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" /> Swap Names
                  </Button>
                </div>
              </div>

              <Input
                label="Wedding Date"
                type="date"
                required
                value={mainEventDate}
                onChange={(e) => setMainEventDate(e.target.value)}
              />
              <Input
                label="Event Time (optional)"
                placeholder="e.g., 6:30 PM onwards"
                value={mainWeddingTime}
                onChange={(e) => setMainWeddingTime(e.target.value)}
              />
              <Input
                label="Venue Name (optional)"
                placeholder="e.g., Rambagh Palace Lawns"
                value={primaryVenueName}
                onChange={(e) => setPrimaryVenueName(e.target.value)}
              />
              <Input
                label="City (optional)"
                placeholder="e.g., Jaipur"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Event Title under My Events (optional)"
                  placeholder="e.g., Aarav & Meera Wedding (auto-filled from names if empty)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
            </div>
          </div>
        ) : step === 2 && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              {isWedding ? 'Wedding Details & Main Venue' : 'Basic Event Details'}
            </h2>
            {isWedding && (
              <p className="text-xs text-ink-600">
                Enter your couple names, mandatory Main Wedding Date, and venue details. Family lineages, sacred blessings, and card artwork are customized next inside the Hindu Wedding Card &amp; Envelope Designer.
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={isWedding ? 'Wedding Title' : 'Event title'}
                required
                placeholder={isWedding ? 'e.g., Aarav & Meera Wedding' : 'e.g., Silver Jubilee Celebration'}
                value={title}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setTitle(nextTitle);
                  if (!slugTouched) {
                    setCustomSlug(
                      suggestEventSlug({
                        primaryName: honoreePrimaryName,
                        secondaryName: honoreeSecondaryName,
                        title: nextTitle,
                      }),
                    );
                  }
                }}
              />
              {!isWedding && (
                <Input
                  label="Host names"
                  required
                  placeholder="e.g., Kapoor & Mehta Families"
                  value={hostNames}
                  onChange={(e) => setHostNames(e.target.value)}
                />
              )}
              <Input
                label={isWedding ? 'Groom Name (First Name)' : 'Honoree Name'}
                placeholder={isWedding ? 'e.g., Aarav' : 'Honoree'}
                value={honoreePrimaryName}
                onChange={(e) => {
                  const nextPrimary = e.target.value;
                  setHonoreePrimaryName(nextPrimary);
                  if (!slugTouched) {
                    setCustomSlug(
                      suggestEventSlug({
                        primaryName: nextPrimary,
                        secondaryName: honoreeSecondaryName,
                        title,
                      }),
                    );
                  }
                }}
              />
              {isWedding && (
                <Input
                  label="Bride Name (First Name)"
                  placeholder="e.g., Meera"
                  value={honoreeSecondaryName}
                  onChange={(e) => {
                    const nextSecondary = e.target.value;
                    setHonoreeSecondaryName(nextSecondary);
                    if (!slugTouched) {
                      setCustomSlug(
                        suggestEventSlug({
                          primaryName: honoreePrimaryName,
                          secondaryName: nextSecondary,
                          title,
                        }),
                      );
                    }
                  }}
                />
              )}
              <div className="sm:col-span-2">
                <Input
                  label="Personalized Invitation Link Name (optional)"
                  placeholder="e.g., yashanjali"
                  value={customSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setCustomSlug(normalizeCustomSlug(e.target.value));
                  }}
                  hint={
                    customSlug
                      ? `Your invitation URL will look like: ${getConfiguredAppHost()}/${customSlug}`
                      : `Auto-generated from couple or event name (e.g., ${getConfiguredAppHost()}/yashanjali)`
                  }
                />
              </div>

              {isWedding ? (
                <>
                  <Input
                    label="Main Wedding Date"
                    type="date"
                    required
                    value={mainEventDate}
                    onChange={(e) => setMainEventDate(e.target.value)}
                  />
                  <Input
                    label="Main Wedding / Pheras Time (optional)"
                    placeholder="e.g., 7:30 PM (Godhuli Vela)"
                    value={mainWeddingTime}
                    onChange={(e) => setMainWeddingTime(e.target.value)}
                  />
                  <Input
                    label="Venue Name"
                    placeholder="e.g., Rambagh Palace Lawns"
                    value={primaryVenueName}
                    onChange={(e) => setPrimaryVenueName(e.target.value)}
                  />
                  <Input
                    label="City"
                    placeholder="e.g., Jaipur"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label="Venue Address"
                      placeholder="Full street address & landmark"
                      value={venueAddress}
                      onChange={(e) => setVenueAddress(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Google Maps URL (optional)"
                      type="url"
                      placeholder="https://maps.google.com/?q=..."
                      value={directionsUrl}
                      onChange={(e) => setDirectionsUrl(e.target.value)}
                    />
                  </div>
                </>
              ) : (
                <>
                  <Input
                    label="Start date"
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                  <Input
                    label="End date"
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                  <Input
                    label="City"
                    placeholder="Jaipur"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                  <Input
                    label="Primary venue"
                    placeholder="Heritage Courtyard"
                    value={primaryVenueName}
                    onChange={(e) => setPrimaryVenueName(e.target.value)}
                  />
                  <Input
                    label="Timezone (IANA)"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                  />
                  <Input
                    label="Cover image URL (optional)"
                    placeholder="/images/hero-indian-wedding.jpg"
                    value={coverImageUrl}
                    onChange={(e) => setCoverImageUrl(e.target.value)}
                  />
                </>
              )}
            </div>
            {!isWedding && (
              <>
                <Input
                  label="Family names / blessings line"
                  placeholder="Smt. Sunita & Shri Rajesh Kapoor"
                  value={familyNames}
                  onChange={(e) => setFamilyNames(e.target.value)}
                />
                <Textarea
                  label="Event description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-2xl font-semibold text-maroon-900">
                Functions &amp; Ceremonies
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setFunctions((prev) => [
                    ...prev,
                    {
                      title: '',
                      description: '',
                      functionDate: isWedding ? mainEventDate : startDate,
                      startTime: '18:00',
                      endTime: '22:00',
                      venueName: primaryVenueName,
                      address: isWedding ? venueAddress : '',
                      googleMapsUrl: isWedding ? directionsUrl : '',
                      dressCode: '',
                    },
                  ])
                }
              >
                <Plus className="h-4 w-4" /> Add Custom Function
              </Button>
            </div>

            <div className="space-y-4">
              {functions.map((fn, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-ivory-300 bg-ivory-50/70 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-maroon-800">
                      Function #{idx + 1}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove function ${idx + 1}`}
                      onClick={() =>
                        setFunctions((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-red-700 hover:underline text-xs inline-flex items-center gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Input
                      label="Title"
                      value={fn.title}
                      onChange={(e) =>
                        setFunctions((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, title: e.target.value } : row,
                          ),
                        )
                      }
                    />
                    <Input
                      label="Date"
                      type="date"
                      value={fn.functionDate}
                      onChange={(e) =>
                        setFunctions((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, functionDate: e.target.value } : row,
                          ),
                        )
                      }
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        label="Start"
                        value={fn.startTime}
                        onChange={(e) =>
                          setFunctions((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, startTime: e.target.value } : row,
                            ),
                          )
                        }
                      />
                      <Input
                        label="End"
                        value={fn.endTime}
                        onChange={(e) =>
                          setFunctions((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, endTime: e.target.value } : row,
                            ),
                          )
                        }
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Venue name"
                      value={fn.venueName}
                      onChange={(e) =>
                        setFunctions((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, venueName: e.target.value } : row,
                          ),
                        )
                      }
                    />
                    <Input
                      label="Dress code"
                      value={fn.dressCode}
                      onChange={(e) =>
                        setFunctions((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, dressCode: e.target.value } : row,
                          ),
                        )
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              {isWedding
                ? 'Hindu Wedding Card & Envelope Designer'
                : 'Choose Invitation Template'}
            </h2>
            {isWedding ? (
              <>
                <p className="text-sm text-ink-600">
                  After saving your wedding details, the 3-panel Studio opens with two separate design workspaces: an independent <strong>Envelope Designer</strong> (front, back, flap, Ganesh crest, wax seal) and the <strong>Hindu Wedding Card Designer</strong> with {HINDU_WEDDING_TEMPLATES.length} cultural templates and all 12 traditional content blocks.
                </p>
                <div className="grid gap-3 sm:grid-cols-4">
                  {HINDU_WEDDING_TEMPLATES.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="rounded-xl border p-3 shadow-xs"
                      style={{
                        backgroundColor: tpl.palette.background,
                        borderColor: tpl.palette.border,
                      }}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: tpl.palette.primary }}
                        />
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: tpl.palette.accent }}
                        />
                      </div>
                      <p
                        className="mt-2 font-serif text-sm font-semibold"
                        style={{ color: tpl.palette.primary }}
                      >
                        {tpl.name}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-ink-600">
                        {tpl.category}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-ink-600">
                  Ram Mandir – Ayodhya is selected as our featured wedding template. You can switch between active templates anytime in the Invitation Designer.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {themes.map((th) => {
                    const isSelected = activeThemeId === th.id;
                    const isRamMandir = th.slug === RAM_MANDIR_THEME_META.slug;
                    return (
                      <button
                        key={th.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedThemeId(th.id)}
                        className={`overflow-hidden rounded-2xl border-2 bg-white text-left shadow-sm transition-all ${
                          isSelected
                            ? 'border-maroon-800 ring-2 ring-maroon-800/20'
                            : 'border-ivory-300 hover:border-gold-500'
                        }`}
                      >
                        <img
                          src={
                            th.previewImageUrl ||
                            (isRamMandir
                              ? RAM_MANDIR_THEME_META.previewImageUrl
                              : '/images/themes/royal-mughal-emerald.svg')
                          }
                          alt={`${th.name} invitation preview`}
                          className="h-36 w-full object-cover"
                        />
                        <div className="p-4">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                            {isRamMandir
                              ? 'Featured Wedding Theme'
                              : `${STANDARD_THEME_NAME} (${STANDARD_THEME_SUBTITLE})`}
                          </p>
                          <p className="mt-1 font-serif text-xl font-semibold text-maroon-900">
                            {th.name}
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-ink-600">
                            {th.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                  {themes.length === 0 && (
                    <div className="col-span-2 overflow-hidden rounded-2xl border-2 border-[#D97732] bg-white shadow-sm sm:flex">
                      <img
                        src={RAM_MANDIR_THEME_META.previewImageUrl}
                        alt={`${RAM_MANDIR_THEME_META.name} invitation preview`}
                        className="h-40 w-full object-cover sm:w-56"
                      />
                      <div className="p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                          Featured Wedding Theme
                        </p>
                        <p className="mt-1 font-serif text-xl font-semibold text-[#7C2923]">
                          {RAM_MANDIR_THEME_META.name}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-600">
                          Inspired by Shri Ram Janmabhoomi Mandir, Ayodhya: Nagara shikhara arches, carved sandstone pillars, saffron &amp; ivory palette, and full customization.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              Guest &amp; RSVP Settings
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Default max guests per household"
                type="number"
                min={1}
                max={30}
                value={defaultMaxGuests}
                onChange={(e) => setDefaultMaxGuests(Number(e.target.value) || 1)}
              />
              <Input
                label="RSVP deadline (optional)"
                type="date"
                value={rsvpDeadline}
                onChange={(e) => setRsvpDeadline(e.target.value)}
              />
            </div>

            <div className="space-y-2.5 pt-2">
              {[
                {
                  label: 'Enable RSVP collection on guest invitation links',
                  checked: rsvpEnabled,
                  onChange: setRsvpEnabled,
                },
                {
                  label: 'Capture Adults and Children separately',
                  checked: allowAdultsChildren,
                  onChange: setAllowAdultsChildren,
                },
                {
                  label: 'Make individual attendee names optional during RSVP',
                  checked: attendeeNamesOptional,
                  onChange: setAttendeeNamesOptional,
                },
                {
                  label: 'Allow "Maybe" response option',
                  checked: maybeResponseEnabled,
                  onChange: setMaybeResponseEnabled,
                },
              ].map((opt) => (
                <label
                  key={opt.label}
                  className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-ivory-200 bg-ivory-50 px-4 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={opt.checked}
                    onChange={(e) => opt.onChange(e.target.checked)}
                    className="h-4 w-4 accent-maroon-800"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              Review &amp; Save Draft
            </h2>
            <dl className="grid gap-3 rounded-2xl border border-ivory-200 bg-ivory-50 p-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-ink-500">Event Type</dt>
                <dd className="font-semibold text-maroon-900">{eventType}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Title</dt>
                <dd className="font-semibold text-maroon-900">{title || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">
                  {isWedding ? 'Couple Names' : 'Hosts'}
                </dt>
                <dd className="font-semibold text-maroon-900">
                  {isWedding
                    ? [honoreePrimaryName, honoreeSecondaryName].filter(Boolean).join(' & ') || title || '—'
                    : hostNames || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">
                  {isWedding ? 'Main Wedding Date & Venue' : 'Dates & Location'}
                </dt>
                <dd className="font-semibold text-maroon-900">
                  {isWedding
                    ? `${mainEventDate}${mainWeddingTime ? ` (${mainWeddingTime})` : ''} • ${[primaryVenueName, city].filter(Boolean).join(', ') || 'Venue TBD'}`
                    : `${startDate} to ${endDate} • ${city || 'City TBD'}`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Functions</dt>
                <dd className="font-semibold text-maroon-900">
                  {functions.filter((f) => f.title.trim()).length} functions configured
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">RSVP Allowance</dt>
                <dd className="font-semibold text-maroon-900">
                  Up to {defaultMaxGuests} guests / household
                </dd>
              </div>
            </dl>
            <p className="text-xs text-ink-600">
              Your event will be saved as a Draft so you can refine the invitation design and publish whenever ready.
            </p>
          </div>
        )}

        {/* Navigation buttons */}
        <div className="mt-8 flex items-center justify-between border-t border-ivory-200 pt-5">
          <Button
            variant="outline"
            disabled={step === 1 && !showWeddingChoice}
            onClick={() => {
              if (step === 1 && showWeddingChoice) {
                setShowWeddingChoice(false);
                return;
              }
              if (step === 2 && weddingFlowMode === 'save_the_date') {
                setShowWeddingChoice(true);
                setStep(1);
                return;
              }
              setStep((s) => Math.max(1, s - 1));
            }}
          >
            <ArrowLeft className="h-4 w-4" /> Previous
          </Button>

          {step === 1 && showWeddingChoice && isWedding && saveTheDateEnabled ? null : step === 2 && weddingFlowMode === 'save_the_date' && isWedding ? (
            <Button onClick={handleCreateSaveTheDateEvent} disabled={submitting}>
              <Sparkles className="h-4 w-4" />
              {submitting ? 'Creating Event...' : 'Create Event & Open Save the Date'}
            </Button>
          ) : step < 6 ? (
            <Button
              onClick={() => {
                if (step === 1 && isWedding && saveTheDateEnabled && !showWeddingChoice) {
                  setShowWeddingChoice(true);
                  return;
                }
                setStep((s) => Math.min(6, s + 1));
              }}
            >
              Next Step <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleSaveDraft} disabled={submitting}>
              <Check className="h-4 w-4" />
              {submitting ? 'Saving Draft...' : 'Save Event Draft'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
