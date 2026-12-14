'use client';

import React, { useMemo, useState } from 'react';
import type {
  EventGuestExperienceConfig,
  TravelGroupItem,
  TravelMode,
} from '@utsavly/shared';
import {
  getDefaultGuestExperienceConfig,
  getEffectiveGuestConfig,
  normalizeGuestExperienceConfig,
} from '@utsavly/shared';
import {
  BedDouble,
  Bus,
  CalendarPlus,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  Info,
  Luggage,
  Minus,
  Plane,
  Plus,
  Sparkles,
  TrainFront,
  Trash2,
} from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import { buildGoogleCalendarUrl, downloadIcsInvite } from '@/lib/calendar';

export interface GuestRsvpFunction {
  id: string;
  title: string;
  functionDate: string;
  startTime: string;
  venueName?: string | null;
}

export interface GuestRsvpState {
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'MAYBE';
  adultsCount: number;
  childrenCount: number;
  attendeeNames: string[];
  guestMessage?: string | null;
  arrivalDate?: string | null;
  arrivalTime?: string | null;
  arrivalUnconfirmed?: boolean;
  travelNote?: string | null;
  travelGroups?: TravelGroupItem[];
  needsAccommodation?: boolean;
  checkInDate?: string | null;
  checkOutDate?: string | null;
  needsPickup?: boolean;
  needsDrop?: boolean;
  pickupLocation?: string | null;
  hospitalityNotes?: string | null;
  specialArrangements?: string | null;
  departureDate?: string | null;
  departureTime?: string | null;
  departureMode?: string | null;
  departureAssistance?: string | null;
  respondedAt?: string | null;
  functionRsvps: Array<{
    functionId: string;
    attending: boolean;
    adultsCount?: number;
    childrenCount?: number;
  }>;
}

export interface GuestRsvpSubmitInput {
  householdName?: string;
  phone?: string;
  status: 'ACCEPTED' | 'DECLINED' | 'MAYBE';
  adultsCount: number;
  childrenCount: number;
  attendeeNames: string[];
  guestMessage?: string;
  arrivalDate?: string | null;
  arrivalTime?: string | null;
  arrivalUnconfirmed?: boolean;
  travelNote?: string | null;
  travelGroups?: TravelGroupItem[];
  needsAccommodation?: boolean;
  checkInDate?: string | null;
  checkOutDate?: string | null;
  needsPickup?: boolean;
  needsDrop?: boolean;
  pickupLocation?: string | null;
  hospitalityNotes?: string | null;
  specialArrangements?: string | null;
  departureDate?: string | null;
  departureTime?: string | null;
  departureMode?: string | null;
  departureAssistance?: string | null;
  functionRsvps: Array<{
    functionId: string;
    attending: boolean;
    adultsCount: number;
    childrenCount: number;
  }>;
}

const DIETARY_CHIPS = ['Vegetarian', 'Jain', 'Vegan', 'Gluten-Free', 'Nut Allergy'];

const TRANSPORT_OPTIONS: Array<{ mode: TravelMode; label: string; icon: React.ReactNode }> = [
  { mode: 'FLIGHT', label: 'Flight', icon: <Plane className="h-3.5 w-3.5" /> },
  { mode: 'TRAIN', label: 'Train', icon: <TrainFront className="h-3.5 w-3.5" /> },
  { mode: 'BUS', label: 'Bus', icon: <Bus className="h-3.5 w-3.5" /> },
  { mode: 'CAR', label: 'Personal Car', icon: <Car className="h-3.5 w-3.5" /> },
  { mode: 'OTHER', label: 'Other', icon: <Luggage className="h-3.5 w-3.5" /> },
];

function toDateInputValue(iso?: string | null): string {
  if (!iso) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

function formatReadableDate(dateStr?: string | null): string {
  if (!dateStr) return '';
  const parsed = new Date(dateStr.length === 10 ? `${dateStr}T00:00:00Z` : dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function makeDefaultTravelGroup(travellersCount: number, idx = 1): TravelGroupItem {
  return {
    id: `grp-${idx}`,
    label: idx === 1 ? 'Main Family Group' : `Travel Group ${idx}`,
    travellersCount: Math.max(1, travellersCount),
    transportMode: 'TRAIN',
    arrivalDate: '',
    arrivalTime: '',
    departureCity: '',
    arrivalPoint: '',
    carrierNumber: '',
    notes: '',
  };
}

export function GuestRsvpFlow({
  eventType = 'WEDDING',
  eventTitle,
  coupleOrHostNames,
  startDate,
  endDate,
  primaryVenueName,
  city,
  rsvpDeadline,
  canSubmitRsvp,
  allowAdultsChildren,
  attendeeNamesOptional,
  maybeResponseEnabled,
  collectTravelDetails = true,
  collectAccommodation = true,
  collectPickupDrop = true,
  collectDepartureDetails = true,
  guestConfig,
  allowGuestIdentityEntry = false,
  household,
  functions,
  rsvp,
  isDemoPreview = false,
  onSubmit,
  primaryColor,
  accentColor,
}: {
  eventType?: string;
  eventTitle: string;
  coupleOrHostNames: string;
  startDate: string;
  endDate: string;
  primaryVenueName?: string | null;
  city?: string | null;
  rsvpDeadline?: string | null;
  canSubmitRsvp: boolean;
  allowAdultsChildren: boolean;
  attendeeNamesOptional: boolean;
  maybeResponseEnabled: boolean;
  collectTravelDetails?: boolean;
  collectAccommodation?: boolean;
  collectPickupDrop?: boolean;
  collectDepartureDetails?: boolean;
  guestConfig?: EventGuestExperienceConfig;
  allowGuestIdentityEntry?: boolean;
  household?: {
    householdName: string;
    maxAttendees?: number;
    members: Array<{ id: string; fullName: string; isChild: boolean }>;
  };
  functions: GuestRsvpFunction[];
  rsvp: GuestRsvpState | null;
  isDemoPreview?: boolean;
  onSubmit: (payload: GuestRsvpSubmitInput) => Promise<void>;
  primaryColor?: string;
  accentColor?: string;
}) {
  const safeHousehold = household || {
    householdName: 'Your Family',
    members: [],
  };
  const [guestFamilyName, setGuestFamilyName] = useState<string>(
    household?.householdName || '',
  );
  const [guestPhone, setGuestPhone] = useState<string>('');
  const effectiveRsvpCfg = useMemo(() => {
    if (guestConfig) {
      return getEffectiveGuestConfig(
        normalizeGuestExperienceConfig(guestConfig, eventType),
      ).rsvp;
    }
    const base = getDefaultGuestExperienceConfig(eventType);
    return getEffectiveGuestConfig({
      ...base,
      rsvp: {
        ...base.rsvp,
        collectTravelInfo: collectTravelDetails,
        collectHospitality: collectAccommodation || collectPickupDrop,
        collectAccommodation,
        collectPickupRequired: collectPickupDrop,
        collectDepartureDate: collectDepartureDetails,
        collectDepartureTime: collectDepartureDetails,
      },
    }).rsvp;
  }, [
    guestConfig,
    eventType,
    collectTravelDetails,
    collectAccommodation,
    collectPickupDrop,
    collectDepartureDetails,
  ]);

  const initialAdults =
    rsvp?.adultsCount ??
    (safeHousehold.members.filter((m) => !m.isChild).length || 1);
  const initialChildren =
    rsvp?.childrenCount ??
    safeHousehold.members.filter((m) => m.isChild).length;

  const initialStatus: 'ACCEPTED' | 'DECLINED' | 'MAYBE' =
    rsvp?.status && rsvp.status !== 'PENDING'
      ? rsvp.status === 'DECLINED' && !effectiveRsvpCfg.showDeclineOption
        ? 'ACCEPTED'
        : rsvp.status
      : 'ACCEPTED';
  const [status, setStatus] = useState<'ACCEPTED' | 'DECLINED' | 'MAYBE'>(initialStatus);

  React.useEffect(() => {
    if (status === 'DECLINED' && !effectiveRsvpCfg.showDeclineOption) {
      setStatus('ACCEPTED');
    }
  }, [effectiveRsvpCfg.showDeclineOption, status]);
  const [adultsCount, setAdultsCount] = useState<number>(initialAdults);
  const [childrenCount, setChildrenCount] = useState<number>(initialChildren);
  const [attendeeNamesText, setAttendeeNamesText] = useState<string>(
    rsvp?.attendeeNames?.length
      ? rsvp.attendeeNames.join(', ')
      : safeHousehold.members.map((m) => m.fullName).join(', '),
  );
  const [guestMessage, setGuestMessage] = useState<string>(rsvp?.guestMessage ?? '');

  // Arrival & Travel State
  const [arrivalDate, setArrivalDate] = useState<string>(toDateInputValue(rsvp?.arrivalDate));
  const [arrivalTime, setArrivalTime] = useState<string>(rsvp?.arrivalTime ?? '');
  const [arrivalUnconfirmed, setArrivalUnconfirmed] = useState<boolean>(
    Boolean(rsvp?.arrivalUnconfirmed),
  );
  const [travelNote, setTravelNote] = useState<string>(rsvp?.travelNote ?? '');
  const [travelGroups, setTravelGroups] = useState<TravelGroupItem[]>(() =>
    rsvp?.travelGroups && rsvp.travelGroups.length > 0
      ? rsvp.travelGroups
      : [makeDefaultTravelGroup(initialAdults + initialChildren, 1)],
  );

  // Accommodation, Pickup, Drop & Departure
  const [needsAccommodation, setNeedsAccommodation] = useState<boolean>(
    Boolean(rsvp?.needsAccommodation),
  );
  const [checkInDate, setCheckInDate] = useState<string>(
    toDateInputValue(rsvp?.checkInDate),
  );
  const [checkOutDate, setCheckOutDate] = useState<string>(
    toDateInputValue(rsvp?.checkOutDate),
  );
  const [needsPickup, setNeedsPickup] = useState<boolean>(Boolean(rsvp?.needsPickup));
  const [needsDrop, setNeedsDrop] = useState<boolean>(Boolean(rsvp?.needsDrop));
  const [pickupLocation, setPickupLocation] = useState<string>(
    rsvp?.pickupLocation ?? '',
  );
  const [hospitalityNotes, setHospitalityNotes] = useState<string>(
    rsvp?.hospitalityNotes ?? '',
  );
  const [specialArrangements, setSpecialArrangements] = useState<string>(
    rsvp?.specialArrangements ?? '',
  );
  const [showDeparture, setShowDeparture] = useState<boolean>(
    Boolean(rsvp?.departureDate || rsvp?.departureMode || rsvp?.departureAssistance),
  );
  const [departureDate, setDepartureDate] = useState<string>(
    toDateInputValue(rsvp?.departureDate),
  );
  const [departureTime, setDepartureTime] = useState<string>(rsvp?.departureTime ?? '');
  const [departureMode, setDepartureMode] = useState<string>(rsvp?.departureMode ?? '');
  const [departureAssistance, setDepartureAssistance] = useState<string>(
    rsvp?.departureAssistance ?? '',
  );

  const [fnSelections, setFnSelections] = useState<
    Record<string, { attending: boolean; count: number }>
  >(() => {
    const map: Record<string, { attending: boolean; count: number }> = {};
    const defaultTotal = Math.max(1, initialAdults + initialChildren);
    for (const fn of functions) {
      const existing = rsvp?.functionRsvps?.find((f) => f.functionId === fn.id);
      const existingTotal =
        (existing?.adultsCount ?? 0) + (existing?.childrenCount ?? 0);
      map[fn.id] = {
        attending: existing ? existing.attending : true,
        count:
          existing && existing.attending
            ? existingTotal > 0
              ? existingTotal
              : defaultTotal
            : defaultTotal,
      };
    }
    return map;
  });

  const [dietaryTags, setDietaryTags] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [showEditor, setShowEditor] = useState(!rsvp || rsvp.status === 'PENDING');

  const totalRequested = status === 'DECLINED' ? 0 : adultsCount + childrenCount;

  const allowedTransportOptions = useMemo(
    () =>
      TRANSPORT_OPTIONS.filter((opt) => {
        if (opt.mode === 'FLIGHT') return effectiveRsvpCfg.collectFlightDetails;
        if (opt.mode === 'TRAIN') return effectiveRsvpCfg.collectTrainDetails;
        if (opt.mode === 'BUS') return effectiveRsvpCfg.collectBusDetails;
        if (opt.mode === 'CAR') return effectiveRsvpCfg.collectVehicleDetails;
        return true;
      }),
    [effectiveRsvpCfg],
  );

  const calendarEvent = useMemo(
    () => ({
      title: `${coupleOrHostNames} — ${eventTitle}`,
      startIso: startDate,
      endIso: endDate,
      location: [primaryVenueName, city].filter(Boolean).join(', ') || undefined,
      details: `Personal invitation for ${guestFamilyName || safeHousehold.householdName}`,
    }),
    [coupleOrHostNames, eventTitle, startDate, endDate, primaryVenueName, city, guestFamilyName, safeHousehold.householdName],
  );

  const toggleDietaryTag = (tag: string) => {
    setDietaryTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const syncFunctionTotals = (prevTotal: number, nextTotal: number) => {
    setFnSelections((prev) => {
      const copy = { ...prev };
      for (const fn of functions) {
        const cur = copy[fn.id] || { attending: true, count: nextTotal };
        if (cur.count === prevTotal || cur.count > nextTotal) {
          copy[fn.id] = { ...cur, count: Math.max(0, nextTotal) };
        }
      }
      return copy;
    });
  };

  const handleAdjustAdults = (next: number) => {
    const clamped = Math.max(0, Math.min(50, next));
    const prevTotal = adultsCount + childrenCount;
    const nextTotal = clamped + childrenCount;
    setAdultsCount(clamped);
    syncFunctionTotals(prevTotal, nextTotal);
  };

  const handleAdjustChildren = (next: number) => {
    const clamped = Math.max(0, Math.min(50, next));
    const prevTotal = adultsCount + childrenCount;
    const nextTotal = adultsCount + clamped;
    setChildrenCount(clamped);
    syncFunctionTotals(prevTotal, nextTotal);
  };

  const updateGroup = (index: number, patch: Partial<TravelGroupItem>) => {
    setTravelGroups((prev) =>
      prev.map((g, i) => (i === index ? { ...g, ...patch } : g)),
    );
  };

  const addTravelGroup = () => {
    setTravelGroups((prev) => [
      ...prev,
      makeDefaultTravelGroup(1, prev.length + 1),
    ]);
  };

  const removeTravelGroup = (index: number) => {
    setTravelGroups((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setJustSubmitted(false);

    if (allowGuestIdentityEntry && !household && guestFamilyName.trim().length < 2) {
      setError('Please enter your name or family name.');
      return;
    }

    if (status === 'ACCEPTED' && totalRequested < 1) {
      setError('Please select at least 1 attending guest.');
      return;
    }

    const dietaryPrefix =
      effectiveRsvpCfg.collectDietaryPreferences && dietaryTags.length > 0
        ? `Dietary: ${dietaryTags.join(', ')}`
        : '';
    const notesText = effectiveRsvpCfg.collectAdditionalNotes
      ? guestMessage.trim()
      : '';
    const combinedMessage = [dietaryPrefix, notesText]
      .filter(Boolean)
      .join(' • ');

    const effectiveTravelMode =
      effectiveRsvpCfg.travelCollectionMode ||
      (effectiveRsvpCfg.collectTravelInfo ? 'detailed' : 'none');
    const isDetailedTravel = effectiveTravelMode === 'detailed';
    const collectTravelNote =
      effectiveTravelMode === 'arrival_date_note' || effectiveTravelMode === 'detailed';

    if (status === 'DECLINED' && !effectiveRsvpCfg.showDeclineOption) {
      setError('Decline option is not enabled for this invitation.');
      return;
    }

    const effectiveArrivalUnconfirmed =
      status === 'DECLINED' || !effectiveRsvpCfg.collectTravelInfo || !effectiveRsvpCfg.collectArrivalDate
        ? false
        : arrivalUnconfirmed || !arrivalDate;

    const preparedGroups =
      status !== 'DECLINED' && isDetailedTravel
        ? (effectiveRsvpCfg.allowMultipleTravelGroups
            ? travelGroups
            : travelGroups.slice(0, 1)
          ).map((g) => ({
            ...g,
            arrivalDate:
              effectiveRsvpCfg.collectArrivalDate
                ? g.arrivalDate || (!effectiveArrivalUnconfirmed ? arrivalDate : undefined) || undefined
                : undefined,
            arrivalTime:
              effectiveRsvpCfg.collectArrivalTime
                ? g.arrivalTime || (!effectiveArrivalUnconfirmed ? arrivalTime : undefined) || undefined
                : undefined,
          }))
        : undefined;

    setBusy(true);
    try {
      await onSubmit({
        ...(allowGuestIdentityEntry && !household
          ? {
              householdName: guestFamilyName.trim(),
              ...(guestPhone.trim() ? { phone: guestPhone.trim() } : {}),
            }
          : {}),
        status,
        adultsCount:
          status === 'DECLINED'
            ? 0
            : effectiveRsvpCfg.collectAdultCount
              ? adultsCount
              : 1,
        childrenCount:
          status === 'DECLINED'
            ? 0
            : effectiveRsvpCfg.collectChildCount && allowAdultsChildren
              ? childrenCount
              : 0,
        attendeeNames: attendeeNamesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        guestMessage:
          effectiveRsvpCfg.collectDietaryPreferences || effectiveRsvpCfg.collectAdditionalNotes
            ? combinedMessage || undefined
            : undefined,
        ...(effectiveRsvpCfg.collectTravelInfo
          ? {
              arrivalDate:
                status !== 'DECLINED' &&
                effectiveRsvpCfg.collectArrivalDate &&
                !effectiveArrivalUnconfirmed &&
                arrivalDate
                  ? `${arrivalDate}T00:00:00.000Z`
                  : null,
              arrivalTime:
                status !== 'DECLINED' &&
                isDetailedTravel &&
                effectiveRsvpCfg.collectArrivalTime &&
                !effectiveArrivalUnconfirmed &&
                arrivalTime
                  ? arrivalTime
                  : undefined,
              arrivalUnconfirmed: effectiveArrivalUnconfirmed,
              ...(collectTravelNote
                ? {
                    travelNote: status !== 'DECLINED' ? travelNote.trim() || null : null,
                  }
                : {}),
              ...(isDetailedTravel && effectiveRsvpCfg.collectTransportMode
                ? { travelGroups: preparedGroups }
                : {}),
              ...(isDetailedTravel && (effectiveRsvpCfg.collectDepartureDate || effectiveRsvpCfg.collectDepartureTime)
                ? {
                    departureDate:
                      status !== 'DECLINED' && effectiveRsvpCfg.collectDepartureDate && departureDate
                        ? `${departureDate}T00:00:00.000Z`
                        : null,
                    departureTime:
                      status !== 'DECLINED' && effectiveRsvpCfg.collectDepartureTime && departureTime
                        ? departureTime
                        : null,
                    departureMode:
                      status !== 'DECLINED' && departureMode ? departureMode : null,
                    departureAssistance:
                      status !== 'DECLINED' && departureAssistance.trim()
                        ? departureAssistance.trim()
                        : null,
                  }
                : {}),
            }
          : {}),
        ...(effectiveRsvpCfg.collectHospitality
          ? {
              needsAccommodation:
                status !== 'DECLINED' && effectiveRsvpCfg.collectAccommodation
                  ? needsAccommodation
                  : undefined,
              checkInDate:
                status !== 'DECLINED' && effectiveRsvpCfg.collectCheckInDate && checkInDate
                  ? `${checkInDate}T00:00:00.000Z`
                  : effectiveRsvpCfg.collectCheckInDate
                    ? null
                    : undefined,
              checkOutDate:
                status !== 'DECLINED' && effectiveRsvpCfg.collectCheckOutDate && checkOutDate
                  ? `${checkOutDate}T00:00:00.000Z`
                  : effectiveRsvpCfg.collectCheckOutDate
                    ? null
                    : undefined,
              needsPickup:
                status !== 'DECLINED' && effectiveRsvpCfg.collectPickupRequired
                  ? needsPickup
                  : undefined,
              needsDrop:
                status !== 'DECLINED' && effectiveRsvpCfg.collectDropRequired
                  ? needsDrop
                  : undefined,
              pickupLocation:
                status !== 'DECLINED' && effectiveRsvpCfg.collectPickupLocation
                  ? pickupLocation.trim() || null
                  : undefined,
              hospitalityNotes:
                status !== 'DECLINED' && effectiveRsvpCfg.collectHospitalityNotes
                  ? hospitalityNotes.trim() || null
                  : undefined,
              specialArrangements:
                status !== 'DECLINED' && effectiveRsvpCfg.collectSpecialRequests
                  ? specialArrangements.trim() || null
                  : undefined,
            }
          : {}),
        functionRsvps: effectiveRsvpCfg.collectFunctionAttendance
          ? functions.map((fn) => {
              const sel = fnSelections[fn.id] ?? { attending: true, count: totalRequested };
              if (status === 'DECLINED' || !sel.attending) {
                return {
                  functionId: fn.id,
                  attending: false,
                  adultsCount: 0,
                  childrenCount: 0,
                };
              }
              const capped = Math.min(totalRequested, Math.max(1, sel.count || totalRequested));
              const fnChildren = Math.min(
                childrenCount,
                Math.max(0, capped - Math.min(adultsCount, capped)),
              );
              const fnAdults = Math.max(0, capped - fnChildren);
              return {
                functionId: fn.id,
                attending: true,
                adultsCount: fnAdults,
                childrenCount: fnChildren,
              };
            })
          : [],
      });
      setJustSubmitted(true);
      setShowEditor(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit RSVP');
    } finally {
      setBusy(false);
    }
  };

  const activePrimary = primaryColor || '#5C1124';
  const activeAccent = accentColor || '#C69749';
  const activePrimaryText = (() => {
    const clean = activePrimary.replace('#', '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#5C1124';
    let r = parseInt(clean.slice(0, 2), 16);
    let g = parseInt(clean.slice(2, 4), 16);
    let b = parseInt(clean.slice(4, 6), 16);
    const lum = (rr: number, gg: number, bb: number) => {
      const [lr, lg, lb] = [rr, gg, bb].map((c) => {
        const v = c / 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    };
    // Ensure >= 5.0:1 against light cream tints (#F6ECE3 ~ L=0.84) for WCAG AA small text
    while ((0.84 + 0.05) / (lum(r, g, b) + 0.05) < 5.0 && (r > 10 || g > 10 || b > 10)) {
      r = Math.floor(r * 0.85);
      g = Math.floor(g * 0.85);
      b = Math.floor(b * 0.85);
    }
    return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
  })();

  const attendingFnSummary = functions
    .filter((fn) => fnSelections[fn.id]?.attending)
    .map((fn) => `${fn.title} (${Math.min(totalRequested, fnSelections[fn.id]?.count || totalRequested)})`);

  return (
    <div
      className="rounded-3xl border border-ivory-300 bg-white p-5 shadow-soft sm:p-8"
      style={{ borderColor: `${activeAccent}66` }}
    >
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-600">
          We would love to celebrate with you!
        </p>
        <h2
          className="mt-1 font-serif text-3xl font-semibold sm:text-4xl"
          style={{ color: activePrimaryText }}
        >
          {household
            ? `RSVP for ${household.householdName}`
            : guestFamilyName.trim()
              ? `RSVP for ${guestFamilyName.trim()}`
              : 'RSVP & Celebration Plan'}
        </h2>
        <p className="mx-auto mt-1.5 max-w-xl text-sm text-ink-600">
          Let us know your plans so we can make your celebration warm and memorable.
        </p>
        {rsvpDeadline && (
          <p className="mt-1 text-xs text-ink-500">
            Kindly respond by{' '}
            {new Date(rsvpDeadline).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        )}
      </div>

      {/* Confirmation Screen / Saved Response */}
      {rsvp && rsvp.status !== 'PENDING' && (
        <div
          role="status"
          className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-5 text-emerald-950"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
            <div className="flex-1">
              <p className="font-serif text-xl font-semibold text-emerald-900">
                {rsvp.status === 'DECLINED'
                  ? `Thank you, ${guestFamilyName || safeHousehold.householdName}.`
                  : `Thank you, ${guestFamilyName || safeHousehold.householdName}!`}
              </p>
              <p className="mt-1 text-sm text-emerald-900">
                {rsvp.status === 'DECLINED'
                  ? 'We will miss you and appreciate your warm wishes.'
                  : 'We are delighted that you will be celebrating with us. We look forward to welcoming you.'}
                {justSubmitted && ' Your RSVP has been saved.'}
                {isDemoPreview && ' (Demonstration preview — not stored in database.)'}
              </p>
              <p className="mt-2 text-sm font-medium text-emerald-950">
                Current response: <strong>{rsvp.status}</strong>
                {rsvp.status !== 'DECLINED' &&
                  ` (${rsvp.adultsCount} adults, ${rsvp.childrenCount} children)`}
              </p>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <a
                  href={buildGoogleCalendarUrl(calendarEvent)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <CalendarPlus className="h-3.5 w-3.5" /> Add to Google Calendar
                </a>
                <button
                  type="button"
                  onClick={() => downloadIcsInvite(calendarEvent)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-700/40 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                >
                  <Download className="h-3.5 w-3.5" /> Download Calendar (.ics)
                </button>
                {canSubmitRsvp && (
                  <button
                    type="button"
                    onClick={() => setShowEditor((prev) => !prev)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-700/30 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {showEditor ? 'Hide RSVP Form' : 'Update RSVP'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {!canSubmitRsvp ? (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Info className="h-4 w-4 shrink-0" />
          <span>RSVP submissions are currently closed. Please contact the host directly.</span>
        </div>
      ) : (
        showEditor && (
          <form onSubmit={handleFormSubmit} className="mt-6 space-y-6">
            {allowGuestIdentityEntry && !household && (
              <div className="grid gap-3 rounded-2xl border border-ivory-200 bg-ivory-50/70 p-4 sm:grid-cols-2">
                <Input
                  id="rsvp-guest-family-name"
                  label="Your Name / Family Name"
                  required
                  value={guestFamilyName}
                  onChange={(e) => setGuestFamilyName(e.target.value)}
                  placeholder="e.g., Sharma Family"
                />
                <Input
                  id="rsvp-guest-phone"
                  label="Phone / WhatsApp (optional)"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="+91 98..."
                />
              </div>
            )}

            {/* A. ATTENDANCE CONFIRMATION */}
            <fieldset>
              <legend className="text-sm font-semibold text-ink-900">
                Will you be joining us?
              </legend>
              <div
                className={`mt-2.5 grid grid-cols-1 gap-2.5 ${
                  1 +
                    (effectiveRsvpCfg.showDeclineOption ? 1 : 0) +
                    (maybeResponseEnabled ? 1 : 0) ===
                  1
                    ? 'sm:grid-cols-1'
                    : 'sm:grid-cols-2'
                }`}
              >
                {(
                  [
                    {
                      val: 'ACCEPTED',
                      label: 'Happily Accept',
                      sub: 'Count us in for the celebration',
                    },
                    ...(effectiveRsvpCfg.showDeclineOption
                      ? [
                          {
                            val: 'DECLINED',
                            label: 'Regretfully Decline',
                            sub: 'Sending our warmest blessings',
                          },
                        ]
                      : []),
                    ...(maybeResponseEnabled
                      ? [
                          {
                            val: 'MAYBE',
                            label: 'Tentative / Maybe',
                            sub: 'Checking travel schedules',
                          },
                        ]
                      : []),
                  ] as Array<{ val: 'ACCEPTED' | 'DECLINED' | 'MAYBE'; label: string; sub: string }>
                ).map((opt) => {
                  const selected = status === opt.val;
                  return (
                    <label
                      key={opt.val}
                      className={`flex min-h-[58px] cursor-pointer items-center justify-between rounded-2xl border px-4 py-3 transition-all ${
                        selected
                          ? 'text-white shadow-sm'
                          : 'border-ivory-300 bg-ivory-50 text-ink-900 hover:bg-ivory-200/70'
                      }`}
                      style={
                        selected
                          ? { backgroundColor: activePrimary, borderColor: activePrimary }
                          : undefined
                      }
                    >
                      <input
                        type="radio"
                        name="rsvpStatus"
                        value={opt.val}
                        checked={selected}
                        onChange={() => setStatus(opt.val)}
                        className="visually-hidden"
                      />
                      <div>
                        <span className="block text-sm font-semibold">{opt.label}</span>
                        <span
                          className={`block text-xs ${selected ? 'text-ivory-100/90' : 'text-ink-600'}`}
                        >
                          {opt.sub}
                        </span>
                      </div>
                      {selected && <Check className="h-4 w-4 shrink-0" />}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {status !== 'DECLINED' && (
              <>
                {/* ATTENDEE COUNTS */}
                {(effectiveRsvpCfg.collectAdultCount ||
                  (effectiveRsvpCfg.collectChildCount && allowAdultsChildren)) && (
                  <div className="rounded-2xl border border-ivory-200 bg-ivory-50/70 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink-900">
                        How many members of your family will be joining us?
                      </span>
                      <span
                        className="rounded-full px-3 py-1 text-xs font-semibold"
                        style={{ backgroundColor: `${activeAccent}22`, color: activePrimaryText }}
                      >
                        Adults: {effectiveRsvpCfg.collectAdultCount ? adultsCount : 0} • Children:{' '}
                        {effectiveRsvpCfg.collectChildCount && allowAdultsChildren ? childrenCount : 0} • Total:{' '}
                        {totalRequested}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      {effectiveRsvpCfg.collectAdultCount && (
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="rsvp-adults" className="text-sm font-medium text-ink-900">
                            Adults attending
                          </label>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label="Decrease adults"
                              onClick={() => handleAdjustAdults(adultsCount - 1)}
                              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ivory-300 bg-white text-ink-900 hover:bg-ivory-100"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <input
                              id="rsvp-adults"
                              type="number"
                              min={0}
                              max={50}
                              value={adultsCount}
                              onChange={(e) => handleAdjustAdults(Number(e.target.value) || 0)}
                              className="min-h-[44px] w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-center font-semibold"
                            />
                            <button
                              type="button"
                              aria-label="Increase adults"
                              onClick={() => handleAdjustAdults(adultsCount + 1)}
                              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ivory-300 bg-white text-ink-900 hover:bg-ivory-100"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      )}

                      {effectiveRsvpCfg.collectChildCount && allowAdultsChildren && (
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="rsvp-children" className="text-sm font-medium text-ink-900">
                            Children attending
                          </label>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label="Decrease children"
                              onClick={() => handleAdjustChildren(childrenCount - 1)}
                              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ivory-300 bg-white text-ink-900 hover:bg-ivory-100"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <input
                              id="rsvp-children"
                              type="number"
                              min={0}
                              max={50}
                              value={childrenCount}
                              onChange={(e) => handleAdjustChildren(Number(e.target.value) || 0)}
                              className="min-h-[44px] w-full rounded-xl border border-ivory-300 bg-white px-3 py-2 text-center font-semibold"
                            />
                            <button
                              type="button"
                              aria-label="Increase children"
                              onClick={() => handleAdjustChildren(childrenCount + 1)}
                              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ivory-300 bg-white text-ink-900 hover:bg-ivory-100"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <Input
                  label={
                    attendeeNamesOptional
                      ? 'Attendee names (optional, comma separated)'
                      : 'Attendee names (comma separated)'
                  }
                  required={!attendeeNamesOptional}
                  value={attendeeNamesText}
                  onChange={(e) => setAttendeeNamesText(e.target.value)}
                  placeholder="Raj Sharma, Neha Sharma, Aarav Sharma"
                />

                {/* B. FUNCTION-WISE ATTENDANCE */}
                {effectiveRsvpCfg.collectFunctionAttendance && functions.length > 0 && (
                  <fieldset>
                    <legend className="text-sm font-semibold text-ink-900">
                      Which functions will your household attend?
                    </legend>
                    <p className="mt-0.5 text-xs text-ink-600">
                      Toggle attendance and adjust guest counts per celebration.
                    </p>
                    <div className="mt-2.5 space-y-2">
                      {functions.map((fn) => {
                        const sel = fnSelections[fn.id] ?? {
                          attending: true,
                          count: totalRequested,
                        };
                        return (
                          <div
                            key={fn.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-300 bg-ivory-50/70 px-4 py-3"
                          >
                            <label className="flex min-h-[36px] flex-1 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-900">
                              <input
                                type="checkbox"
                                checked={sel.attending}
                                onChange={(e) =>
                                  setFnSelections((prev) => ({
                                    ...prev,
                                    [fn.id]: {
                                      attending: e.target.checked,
                                      count: Math.min(totalRequested, prev[fn.id]?.count || totalRequested),
                                    },
                                  }))
                                }
                                className="h-4 w-4 accent-maroon-800"
                              />
                              <span>{fn.title}</span>
                            </label>

                            {sel.attending && totalRequested > 0 && (
                              <div className="flex items-center gap-2 text-xs">
                                <span className="text-ink-600">Attending:</span>
                                <button
                                  type="button"
                                  aria-label={`Decrease guests for ${fn.title}`}
                                  onClick={() =>
                                    setFnSelections((prev) => ({
                                      ...prev,
                                      [fn.id]: {
                                        ...sel,
                                        count: Math.max(1, sel.count - 1),
                                      },
                                    }))
                                  }
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ivory-300 bg-white"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="min-w-[20px] text-center font-semibold text-ink-900">
                                  {Math.min(totalRequested, Math.max(1, sel.count))}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Increase guests for ${fn.title}`}
                                  onClick={() =>
                                    setFnSelections((prev) => ({
                                      ...prev,
                                      [fn.id]: {
                                        ...sel,
                                        count: Math.min(totalRequested, sel.count + 1),
                                      },
                                    }))
                                  }
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ivory-300 bg-white"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </fieldset>
                )}

                {/* C. ARRIVAL DATE & TRAVEL COORDINATION */}
                {effectiveRsvpCfg.collectTravelInfo &&
                  effectiveRsvpCfg.travelCollectionMode !== 'none' && (
                  <div className="space-y-4 rounded-2xl border border-ivory-200 bg-ivory-50/70 p-4 sm:p-5">
                    <div>
                      <h3 className="font-serif text-xl font-semibold" style={{ color: activePrimaryText }}>
                        {effectiveRsvpCfg.travelCollectionMode === 'arrival_date_only' ||
                        effectiveRsvpCfg.travelCollectionMode === 'arrival_date_note'
                          ? 'When are you planning to arrive?'
                          : effectiveRsvpCfg.collectArrivalDate || effectiveRsvpCfg.collectArrivalTime
                            ? 'When will your family arrive?'
                            : 'Travel Details'}
                      </h3>
                      <p className="mt-0.5 text-xs text-ink-600">
                        Helps our hospitality team coordinate welcomes and local arrangements.
                      </p>
                    </div>

                    {(effectiveRsvpCfg.collectArrivalDate || effectiveRsvpCfg.collectArrivalTime) && (
                      <>
                        {effectiveRsvpCfg.collectArrivalDate && (
                          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-900">
                            <input
                              type="checkbox"
                              checked={arrivalUnconfirmed}
                              onChange={(e) => setArrivalUnconfirmed(e.target.checked)}
                              className="h-4 w-4 accent-maroon-800"
                            />
                            <span>My arrival date is not confirmed yet</span>
                          </label>
                        )}

                        {(!effectiveRsvpCfg.collectArrivalDate || !arrivalUnconfirmed) && (
                          <div className="grid gap-3 sm:grid-cols-2">
                            {effectiveRsvpCfg.collectArrivalDate && (
                              <div className="flex flex-col gap-1">
                                <label htmlFor="rsvp-arrival-date" className="text-xs font-semibold text-ink-800">
                                  Expected Arrival Date
                                </label>
                                <input
                                  id="rsvp-arrival-date"
                                  type="date"
                                  value={arrivalDate}
                                  onChange={(e) => setArrivalDate(e.target.value)}
                                  className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm"
                                />
                              </div>
                            )}
                            {effectiveRsvpCfg.travelCollectionMode === 'detailed' &&
                              effectiveRsvpCfg.collectArrivalTime && (
                              <div className="flex flex-col gap-1">
                                <label htmlFor="rsvp-arrival-time" className="text-xs font-semibold text-ink-800">
                                  Approximate Arrival Time (optional)
                                </label>
                                <input
                                  id="rsvp-arrival-time"
                                  type="time"
                                  value={arrivalTime}
                                  onChange={(e) => setArrivalTime(e.target.value)}
                                  className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm"
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}

                    {(effectiveRsvpCfg.travelCollectionMode === 'arrival_date_note' ||
                      effectiveRsvpCfg.travelCollectionMode === 'detailed') && (
                      <Textarea
                        id="rsvp-travel-note"
                        label="Additional arrival / travel note (optional)"
                        value={travelNote}
                        onChange={(e) => setTravelNote(e.target.value)}
                        placeholder="Let us know anything we should know about your arrival."
                      />
                    )}

                    {/* D & E. TRAVEL DETAILS & MULTIPLE TRAVEL GROUPS (DETAILED MODE ONLY) */}
                    {effectiveRsvpCfg.travelCollectionMode === 'detailed' &&
                      effectiveRsvpCfg.collectTransportMode && (
                      <div className="border-t border-ivory-300 pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-semibold text-ink-900">
                              How will you be travelling?
                            </h4>
                            <p className="text-xs text-ink-600">
                              {effectiveRsvpCfg.allowMultipleTravelGroups
                                ? 'Add separate travel groups if family members arrive on different flights or trains.'
                                : 'Share your mode of transport so we can plan local welcomes.'}
                            </p>
                          </div>
                          {effectiveRsvpCfg.allowMultipleTravelGroups && (
                            <button
                              type="button"
                              onClick={addTravelGroup}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 py-1.5 text-xs font-semibold text-maroon-800 hover:bg-ivory-100"
                            >
                              <Plus className="h-3.5 w-3.5" /> Add Another Travel Group
                            </button>
                          )}
                        </div>

                        <div className="mt-3 space-y-4">
                          {(effectiveRsvpCfg.allowMultipleTravelGroups
                            ? travelGroups
                            : travelGroups.slice(0, 1)
                          ).map((grp, idx) => {
                            const effectiveMode = allowedTransportOptions.some(
                              (o) => o.mode === grp.transportMode,
                            )
                              ? grp.transportMode
                              : allowedTransportOptions[0]?.mode || 'OTHER';
                            return (
                              <div
                                key={grp.id}
                                className="rounded-2xl border border-ivory-300 bg-white p-4 shadow-sm"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs font-semibold uppercase tracking-wider text-maroon-800">
                                    Travel Group {idx + 1}
                                  </span>
                                  {effectiveRsvpCfg.allowMultipleTravelGroups && travelGroups.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => removeTravelGroup(idx)}
                                      className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" /> Remove
                                    </button>
                                  )}
                                </div>

                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                  <Input
                                    label="Group name / members (optional)"
                                    value={grp.label || ''}
                                    onChange={(e) => updateGroup(idx, { label: e.target.value })}
                                    placeholder="e.g., Parents, Brother"
                                  />
                                  <div className="flex flex-col gap-1">
                                    <label
                                      htmlFor={`grp-count-${grp.id}`}
                                      className="text-sm font-medium text-ink-900"
                                    >
                                      Number of travellers
                                    </label>
                                    <input
                                      id={`grp-count-${grp.id}`}
                                      type="number"
                                      min={1}
                                      max={50}
                                      value={grp.travellersCount}
                                      onChange={(e) =>
                                        updateGroup(idx, {
                                          travellersCount: Math.max(1, Number(e.target.value) || 1),
                                        })
                                      }
                                      className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm"
                                    />
                                  </div>
                                </div>

                                {/* Mode selector */}
                                <div className="mt-3">
                                  <p className="text-xs font-semibold text-ink-800">Transport Mode</p>
                                  <div className="mt-1.5 flex flex-wrap gap-2">
                                    {allowedTransportOptions.map((opt) => {
                                      const active = effectiveMode === opt.mode;
                                      return (
                                        <button
                                          key={opt.mode}
                                          type="button"
                                          onClick={() => updateGroup(idx, { transportMode: opt.mode })}
                                          aria-pressed={active}
                                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                            active
                                              ? 'text-white'
                                              : 'border-ivory-300 bg-ivory-50 text-ink-800 hover:bg-ivory-200'
                                          }`}
                                          style={
                                            active
                                              ? { backgroundColor: activePrimary, borderColor: activePrimary }
                                              : undefined
                                          }
                                        >
                                          {opt.icon}
                                          {opt.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* Dynamic Mode Fields */}
                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                  {effectiveMode === 'FLIGHT' && effectiveRsvpCfg.collectFlightDetails && (
                                    <>
                                      <Input
                                        label="Departure city"
                                        value={grp.departureCity || ''}
                                        onChange={(e) => updateGroup(idx, { departureCity: e.target.value })}
                                        placeholder="Mumbai"
                                      />
                                      <Input
                                        label="Arrival airport"
                                        value={grp.arrivalPoint || ''}
                                        onChange={(e) => updateGroup(idx, { arrivalPoint: e.target.value })}
                                        placeholder="Udaipur Airport (UDR)"
                                      />
                                      <Input
                                        label="Flight number (optional)"
                                        value={grp.carrierNumber || ''}
                                        onChange={(e) => updateGroup(idx, { carrierNumber: e.target.value })}
                                        placeholder="6E-214"
                                      />
                                    </>
                                  )}

                                  {effectiveMode === 'TRAIN' && effectiveRsvpCfg.collectTrainDetails && (
                                    <>
                                      <Input
                                        label="Boarding station"
                                        value={grp.departureCity || ''}
                                        onChange={(e) => updateGroup(idx, { departureCity: e.target.value })}
                                        placeholder="New Delhi (NDLS)"
                                      />
                                      <Input
                                        label="Arrival station"
                                        value={grp.arrivalPoint || ''}
                                        onChange={(e) => updateGroup(idx, { arrivalPoint: e.target.value })}
                                        placeholder="Udaipur City (UDZ)"
                                      />
                                      <Input
                                        label="Train number (optional)"
                                        value={grp.carrierNumber || ''}
                                        onChange={(e) => updateGroup(idx, { carrierNumber: e.target.value })}
                                        placeholder="12963 Mewar Express"
                                      />
                                    </>
                                  )}

                                  {effectiveMode === 'BUS' && effectiveRsvpCfg.collectBusDetails && (
                                    <>
                                      <Input
                                        label="Departure city"
                                        value={grp.departureCity || ''}
                                        onChange={(e) => updateGroup(idx, { departureCity: e.target.value })}
                                        placeholder="Jaipur"
                                      />
                                      <Input
                                        label="Arrival location"
                                        value={grp.arrivalPoint || ''}
                                        onChange={(e) => updateGroup(idx, { arrivalPoint: e.target.value })}
                                        placeholder="Udaipur Central"
                                      />
                                      <Input
                                        label="Bus details (optional)"
                                        value={grp.carrierNumber || ''}
                                        onChange={(e) => updateGroup(idx, { carrierNumber: e.target.value })}
                                        placeholder="Morning Volvo Coach"
                                      />
                                    </>
                                  )}

                                  {effectiveMode === 'CAR' && effectiveRsvpCfg.collectVehicleDetails && (
                                    <Input
                                      label="Starting city"
                                      value={grp.departureCity || ''}
                                      onChange={(e) => updateGroup(idx, { departureCity: e.target.value })}
                                      placeholder="Ahmedabad"
                                    />
                                  )}

                                  {effectiveMode === 'OTHER' && (
                                    <div className="sm:col-span-2">
                                      <Input
                                        label="Describe travel arrangements"
                                        value={grp.notes || ''}
                                        onChange={(e) => updateGroup(idx, { notes: e.target.value })}
                                        placeholder="Arriving with relatives by private cab"
                                      />
                                    </div>
                                  )}

                                  {effectiveRsvpCfg.collectArrivalDate && (
                                    <div className="flex flex-col gap-1">
                                      <label
                                        htmlFor={`grp-date-${grp.id}`}
                                        className="text-sm font-medium text-ink-900"
                                      >
                                        Group arrival date
                                      </label>
                                      <input
                                        id={`grp-date-${grp.id}`}
                                        type="date"
                                        value={grp.arrivalDate || arrivalDate}
                                        onChange={(e) => updateGroup(idx, { arrivalDate: e.target.value })}
                                        className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm"
                                      />
                                    </div>
                                  )}

                                  {effectiveRsvpCfg.collectArrivalTime && (
                                    <div className="flex flex-col gap-1">
                                      <label
                                        htmlFor={`grp-time-${grp.id}`}
                                        className="text-sm font-medium text-ink-900"
                                      >
                                        Approximate arrival time
                                      </label>
                                      <input
                                        id={`grp-time-${grp.id}`}
                                        type="time"
                                        value={grp.arrivalTime || arrivalTime}
                                        onChange={(e) => updateGroup(idx, { arrivalTime: e.target.value })}
                                        className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm"
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* F. ACCOMMODATION & PICKUP/DROP REQUIREMENTS */}
                {effectiveRsvpCfg.collectHospitality &&
                  (effectiveRsvpCfg.collectAccommodation ||
                    effectiveRsvpCfg.collectCheckInDate ||
                    effectiveRsvpCfg.collectCheckOutDate ||
                    effectiveRsvpCfg.collectPickupRequired ||
                    effectiveRsvpCfg.collectDropRequired ||
                    effectiveRsvpCfg.collectPickupLocation ||
                    effectiveRsvpCfg.collectHospitalityNotes ||
                    effectiveRsvpCfg.collectSpecialRequests) && (
                    <div className="space-y-4 rounded-2xl border border-ivory-200 bg-ivory-50/70 p-4 sm:p-5">
                      <div className="flex items-center gap-2">
                        <BedDouble className="h-4 w-4" style={{ color: activePrimary }} />
                        <h3 className="font-serif text-xl font-semibold" style={{ color: activePrimaryText }}>
                          Stay &amp; Hospitality Assistance
                        </h3>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        {effectiveRsvpCfg.collectAccommodation && (
                          <div>
                            <p className="text-sm font-medium text-ink-900">
                              Do you require accommodation?
                            </p>
                            <div className="mt-2 flex gap-2">
                              {[true, false].map((val) => (
                                <button
                                  key={String(val)}
                                  type="button"
                                  onClick={() => setNeedsAccommodation(val)}
                                  aria-pressed={needsAccommodation === val}
                                  className={`min-h-[40px] flex-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                                    needsAccommodation === val
                                      ? 'text-white'
                                      : 'border-ivory-300 bg-white text-ink-800'
                                  }`}
                                  style={
                                    needsAccommodation === val
                                      ? { backgroundColor: activePrimary, borderColor: activePrimary }
                                      : undefined
                                  }
                                >
                                  {val ? 'Yes, Please' : 'No, Arranged'}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {effectiveRsvpCfg.collectPickupRequired && (
                          <div>
                            <p className="text-sm font-medium text-ink-900">
                              Airport / station pickup assistance?
                            </p>
                            <div className="mt-2 flex gap-2">
                              {[true, false].map((val) => (
                                <button
                                  key={String(val)}
                                  type="button"
                                  onClick={() => setNeedsPickup(val)}
                                  aria-pressed={needsPickup === val}
                                  className={`min-h-[40px] flex-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                                    needsPickup === val
                                      ? 'text-white'
                                      : 'border-ivory-300 bg-white text-ink-800'
                                  }`}
                                  style={
                                    needsPickup === val
                                      ? { backgroundColor: activePrimary, borderColor: activePrimary }
                                      : undefined
                                  }
                                >
                                  {val ? 'Yes, Request Pickup' : 'Not Needed'}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {effectiveRsvpCfg.collectDropRequired && (
                          <div>
                            <p className="text-sm font-medium text-ink-900">
                              Return drop service needed?
                            </p>
                            <div className="mt-2 flex gap-2">
                              {[true, false].map((val) => (
                                <button
                                  key={String(val)}
                                  type="button"
                                  onClick={() => setNeedsDrop(val)}
                                  aria-pressed={needsDrop === val}
                                  className={`min-h-[40px] flex-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                                    needsDrop === val
                                      ? 'text-white'
                                      : 'border-ivory-300 bg-white text-ink-800'
                                  }`}
                                  style={
                                    needsDrop === val
                                      ? { backgroundColor: activePrimary, borderColor: activePrimary }
                                      : undefined
                                  }
                                >
                                  {val ? 'Yes, Request Drop' : 'Not Needed'}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {(effectiveRsvpCfg.collectCheckInDate || effectiveRsvpCfg.collectCheckOutDate) && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {effectiveRsvpCfg.collectCheckInDate && (
                            <div className="flex flex-col gap-1">
                              <label htmlFor="rsvp-checkin-date" className="text-xs font-semibold text-ink-800">
                                Hotel Check-In Date
                              </label>
                              <input
                                id="rsvp-checkin-date"
                                type="date"
                                value={checkInDate}
                                onChange={(e) => setCheckInDate(e.target.value)}
                                className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm"
                              />
                            </div>
                          )}
                          {effectiveRsvpCfg.collectCheckOutDate && (
                            <div className="flex flex-col gap-1">
                              <label htmlFor="rsvp-checkout-date" className="text-xs font-semibold text-ink-800">
                                Hotel Check-Out Date
                              </label>
                              <input
                                id="rsvp-checkout-date"
                                type="date"
                                value={checkOutDate}
                                onChange={(e) => setCheckOutDate(e.target.value)}
                                className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {effectiveRsvpCfg.collectPickupLocation && (
                        <Input
                          label="Preferred Pickup Location / Airport / Station"
                          value={pickupLocation}
                          onChange={(e) => setPickupLocation(e.target.value)}
                          placeholder="e.g., Udaipur Airport Terminal 1"
                        />
                      )}

                      {effectiveRsvpCfg.collectHospitalityNotes && (
                        <Input
                          label="Hospitality & room notes (optional)"
                          value={hospitalityNotes}
                          onChange={(e) => setHospitalityNotes(e.target.value)}
                          placeholder="e.g., Early check-in preferred, ground floor room"
                        />
                      )}

                      {effectiveRsvpCfg.collectSpecialRequests && (
                        <Input
                          label="Any special arrangements needed? (optional)"
                          value={specialArrangements}
                          onChange={(e) => setSpecialArrangements(e.target.value)}
                          placeholder="Wheelchair access, crib for toddler, adjoining rooms..."
                        />
                      )}
                    </div>
                  )}

                {/* G. DEPARTURE INFORMATION (OPTIONAL) */}
                {effectiveRsvpCfg.collectTravelInfo &&
                  (effectiveRsvpCfg.collectDepartureDate || effectiveRsvpCfg.collectDepartureTime) && (
                    <div className="rounded-2xl border border-ivory-200 bg-ivory-50/50 p-4">
                      <button
                        type="button"
                        onClick={() => setShowDeparture((prev) => !prev)}
                        className="flex w-full items-center justify-between text-left text-sm font-semibold text-ink-900"
                      >
                        <span>Departure Details (optional — helps plan return drops)</span>
                        {showDeparture ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>

                      {showDeparture && (
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          {effectiveRsvpCfg.collectDepartureDate && (
                            <div className="flex flex-col gap-1">
                              <label htmlFor="rsvp-dep-date" className="text-xs font-semibold text-ink-800">
                                Expected Departure Date
                              </label>
                              <input
                                id="rsvp-dep-date"
                                type="date"
                                value={departureDate}
                                onChange={(e) => setDepartureDate(e.target.value)}
                                className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm"
                              />
                            </div>
                          )}
                          {effectiveRsvpCfg.collectDepartureTime && (
                            <div className="flex flex-col gap-1">
                              <label htmlFor="rsvp-dep-time" className="text-xs font-semibold text-ink-800">
                                Expected Departure Time
                              </label>
                              <input
                                id="rsvp-dep-time"
                                type="time"
                                value={departureTime}
                                onChange={(e) => setDepartureTime(e.target.value)}
                                className="min-h-[44px] rounded-xl border border-ivory-300 bg-white px-3 py-2 text-sm"
                              />
                            </div>
                          )}
                          <Input
                            label="Departure mode (Flight / Train / Car)"
                            value={departureMode}
                            onChange={(e) => setDepartureMode(e.target.value)}
                            placeholder="Flight"
                          />
                          <Input
                            label="Departure drop assistance needed"
                            value={departureAssistance}
                            onChange={(e) => setDepartureAssistance(e.target.value)}
                            placeholder="Airport drop around 10 AM"
                          />
                        </div>
                      )}
                    </div>
                  )}

                {/* DIETARY PREFERENCES */}
                {effectiveRsvpCfg.collectDietaryPreferences && (
                  <div>
                    <p className="text-sm font-medium text-ink-900">
                      Dietary preferences (optional)
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {DIETARY_CHIPS.map((chip) => {
                        const active = dietaryTags.includes(chip);
                        return (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => toggleDietaryTag(chip)}
                            aria-pressed={active}
                            className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                              active
                                ? 'border-maroon-800 bg-maroon-800 text-white'
                                : 'border-ivory-300 bg-ivory-50 text-ink-700 hover:bg-ivory-200'
                            }`}
                          >
                            {chip}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {effectiveRsvpCfg.collectAdditionalNotes && (
              <Textarea
                label="Blessings or personal note for the family (optional)"
                value={guestMessage}
                onChange={(e) => setGuestMessage(e.target.value)}
                placeholder="Excited to celebrate with you!"
              />
            )}

            {/* H. PRE-SUBMISSION SUMMARY ("Your Celebration Plan") */}
            {status !== 'DECLINED' && (
              <div
                className="rounded-2xl border p-4 sm:p-5"
                style={{
                  backgroundColor: `${activeAccent}10`,
                  borderColor: `${activeAccent}66`,
                }}
              >
                <h3 className="font-serif text-xl font-semibold" style={{ color: activePrimaryText }}>
                  Your Celebration Plan
                </h3>
                <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2 sm:text-sm">
                  <div>
                    <dt className="font-semibold text-ink-600">Household</dt>
                    <dd className="font-medium text-ink-900">{guestFamilyName || safeHousehold.householdName}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-ink-600">Total attendees</dt>
                    <dd className="font-medium text-ink-900">
                      {totalRequested} ({adultsCount} adults, {childrenCount} children)
                    </dd>
                  </div>
                  {effectiveRsvpCfg.collectTravelInfo && (
                    <>
                      {effectiveRsvpCfg.collectArrivalDate && (
                        <div>
                          <dt className="font-semibold text-ink-600">Arrival</dt>
                          <dd className="font-medium text-ink-900">
                            {arrivalUnconfirmed || !arrivalDate
                              ? 'Not confirmed yet'
                              : `${formatReadableDate(arrivalDate)}${effectiveRsvpCfg.collectArrivalTime && arrivalTime ? ` at ${arrivalTime}` : ''}`}
                          </dd>
                        </div>
                      )}
                      {effectiveRsvpCfg.travelCollectionMode === 'detailed' &&
                        effectiveRsvpCfg.collectTransportMode && (
                        <div>
                          <dt className="font-semibold text-ink-600">Travel mode</dt>
                          <dd className="font-medium text-ink-900">
                            {travelGroups
                              .map((g) => `${g.transportMode} (${g.travellersCount})`)
                              .join(', ')}
                          </dd>
                        </div>
                      )}
                      {(effectiveRsvpCfg.travelCollectionMode === 'arrival_date_note' ||
                        effectiveRsvpCfg.travelCollectionMode === 'detailed') &&
                        travelNote.trim() && (
                        <div className="sm:col-span-2">
                          <dt className="font-semibold text-ink-600">Arrival note</dt>
                          <dd className="font-medium text-ink-900">{travelNote.trim()}</dd>
                        </div>
                      )}
                    </>
                  )}
                  {effectiveRsvpCfg.collectHospitality && effectiveRsvpCfg.collectAccommodation && (
                    <div>
                      <dt className="font-semibold text-ink-600">Accommodation</dt>
                      <dd className="font-medium text-ink-900">
                        {needsAccommodation ? 'Required' : 'Not required'}
                      </dd>
                    </div>
                  )}
                  {effectiveRsvpCfg.collectHospitality &&
                    (effectiveRsvpCfg.collectPickupRequired || effectiveRsvpCfg.collectDropRequired) && (
                      <div>
                        <dt className="font-semibold text-ink-600">Pickup / Drop</dt>
                        <dd className="font-medium text-ink-900">
                          {needsPickup || needsDrop ? 'Requested' : 'Not needed'}
                        </dd>
                      </div>
                    )}
                  {effectiveRsvpCfg.collectFunctionAttendance && attendingFnSummary.length > 0 && (
                    <div className="sm:col-span-2">
                      <dt className="font-semibold text-ink-600">Functions attending</dt>
                      <dd className="font-medium text-ink-900">{attendingFnSummary.join(' • ')}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )}

            {error && (
              <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              <Sparkles className="h-4 w-4" />
              {busy ? 'Saving RSVP...' : 'Confirm RSVP'}
            </Button>
          </form>
        )
      )}
    </div>
  );
}
