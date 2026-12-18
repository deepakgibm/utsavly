'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  Plane,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card } from '@/components/ui';
import { apiFetch, getStoredTokens } from '@/lib/api';
import { useV2FeatureFlags } from '@/lib/v2-flags';

type HostReportType =
  | 'COMPLETE'
  | 'SUMMARY'
  | 'MASTER_GUEST_LIST'
  | 'RSVP'
  | 'FUNCTION_ATTENDANCE'
  | 'TRAVEL'
  | 'HOSPITALITY'
  | 'PENDING_RSVP'
  | 'DECLINED_RSVP'
  | 'BUDGET_AND_EXPENSES'
  | 'CUSTOM';

type ExportFormat = 'xlsx' | 'pdf' | 'csv';

interface CustomColumnDef {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date';
  category?: string;
}

interface HostReportsMetadata {
  events: Array<{
    id: string;
    title: string;
    slug: string;
    eventType: string;
    status: string;
    mainEventDate: string;
    city?: string | null;
  }>;
  functions: Array<{
    id: string;
    eventId: string;
    eventTitle: string;
    title: string;
  }>;
  featureFlags: Record<string, boolean>;
  summary: {
    totalInvitedHouseholds: number;
    totalInvitedIndividuals: number | null;
    acceptedRsvps: number;
    declinedRsvps: number;
    pendingRsvps: number;
    maybeRsvps: number;
    rsvpResponseRate: number;
    confirmedAdults: number;
    confirmedChildren: number;
    totalExpectedAttendees: number;
    functionAttendance: Array<{
      functionId: string;
      eventTitle: string;
      title: string;
      functionDate: string;
      startTime: string;
      venueName: string;
      isCollected: boolean;
      attendingHouseholds: number;
      adultsCount: number | null;
      childrenCount: number | null;
      totalAttendees: number | null;
    }>;
    guestsWithTravel: number | null;
    pickupRequired: number | null;
    accommodationRequired: number | null;
  };
  customColumns: CustomColumnDef[];
}

interface PreviewResponse {
  reportType: HostReportType;
  title: string;
  eventTitle: string;
  totalMatchingRecords: number;
  columns: CustomColumnDef[];
  rows: Array<Record<string, unknown>>;
  totals: Record<string, unknown> | null;
  notes: string[];
  worksheetsIncluded: Array<{ sheetName: string; title: string; recordCount: number }>;
}

const REPORT_CARDS: Array<{
  type: HostReportType;
  label: string;
  description: string;
  requiresFlag?: string;
}> = [
  {
    type: 'COMPLETE',
    label: 'Complete Event Report',
    description: 'Multi-sheet workbook combining summary, master guests, RSVPs, functions, travel, and follow-up.',
  },
  {
    type: 'MASTER_GUEST_LIST',
    label: 'Master Guest List',
    description: 'One consolidated row per household across invitations, RSVPs, travel, and notes.',
  },
  {
    type: 'SUMMARY',
    label: 'Event Summary',
    description: 'Overview statistics, event details, functions, and expected attendance counts.',
  },
  {
    type: 'RSVP',
    label: 'RSVP Responses',
    description: 'Detailed RSVP responses with adults, children, status filters, and response source.',
  },
  {
    type: 'FUNCTION_ATTENDANCE',
    label: 'Function-wise Attendance',
    description: 'Actual collected attendance per ceremony/function and expected headcounts.',
    requiresFlag: 'hasFunctions',
  },
  {
    type: 'TRAVEL',
    label: 'Travel Report',
    description: 'Arrival dates, approximate times, transport modes, and pickup assistance.',
    requiresFlag: 'collectTravelInfo',
  },
  {
    type: 'HOSPITALITY',
    label: 'Hospitality Report',
    description: 'Accommodation requests, check-in/out dates, pickup/drop, and special requirements.',
    requiresFlag: 'collectHospitality',
  },
  {
    type: 'PENDING_RSVP',
    label: 'Pending RSVP',
    description: 'Follow-up list of households that have not yet submitted an RSVP response.',
  },
  {
    type: 'DECLINED_RSVP',
    label: 'Declined RSVP',
    description: 'Households who explicitly declined along with their response date and notes.',
  },
  {
    type: 'BUDGET_AND_EXPENSES',
    label: 'Budget & Expenses',
    description: 'Planned vs committed totals, vendor contracts, partial payments, and outstanding balances.',
  },
  {
    type: 'CUSTOM',
    label: 'Custom Report',
    description: 'Pick specific columns across guest, invitation, RSVP, travel, and hospitality fields.',
  },
];

function getApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const isLocalHost = host === 'localhost' || host === '127.0.0.1';
    if (!isLocalHost && configured.includes('localhost')) {
      return '/api/v1';
    }
  }
  return configured;
}

export default function HostReportsPage() {
  const { activeEventId } = useDashboardEvent();
  const v2Flags = useV2FeatureFlags();
  const [selectedEventId, setSelectedEventId] = useState<string>(activeEventId || 'all');
  const [reportType, setReportType] = useState<HostReportType>('COMPLETE');
  const [format, setFormat] = useState<ExportFormat>('xlsx');
  const [scope, setScope] = useState<'filtered' | 'all'>('filtered');

  // Privacy & vendor controls
  const [includeContactDetails, setIncludeContactDetails] = useState(true);
  const [includeInviteLinks, setIncludeInviteLinks] = useState(false);

  // Filters
  const [functionId, setFunctionId] = useState('');
  const [guestName, setGuestName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState('');
  const [invitationStatus, setInvitationStatus] = useState('');
  const [rsvpFrom, setRsvpFrom] = useState('');
  const [rsvpTo, setRsvpTo] = useState('');
  const [arrivalFrom, setArrivalFrom] = useState('');
  const [arrivalTo, setArrivalTo] = useState('');
  const [transportMode, setTransportMode] = useState('');
  const [pickupRequired, setPickupRequired] = useState(false);
  const [accommodationRequired, setAccommodationRequired] = useState(false);
  const [sortBy, setSortBy] = useState<
    'householdName' | 'rsvpStatus' | 'arrivalDate' | 'arrivalTime' | 'respondedAt' | 'updatedAt'
  >('householdName');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Custom columns & multi-report CSV/XLSX selection
  const [selectedColumns, setSelectedColumns] = useState<string[]>([
    'guestName',
    'householdName',
    'phone',
    'rsvpStatus',
    'adultsCount',
    'childrenCount',
    'confirmedAttendees',
  ]);
  const [multiReportSelection, setMultiReportSelection] = useState<HostReportType[]>([]);

  const [downloading, setDownloading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (activeEventId && selectedEventId === 'all') {
      setSelectedEventId(activeEventId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEventId]);

  const {
    data: metadata,
    isLoading: loadingMeta,
    refetch: refetchMeta,
  } = useQuery({
    queryKey: ['host-reports-metadata', selectedEventId],
    queryFn: () =>
      apiFetch<HostReportsMetadata>(
        `/reports/host/metadata?eventId=${encodeURIComponent(selectedEventId)}`,
      ),
  });

  const filtersPayload = useMemo(
    () => ({
      ...(functionId ? { functionId } : {}),
      ...(guestName.trim() ? { guestName: guestName.trim() } : {}),
      ...(familyName.trim() ? { familyName: familyName.trim() } : {}),
      ...(rsvpStatus ? { rsvpStatus } : {}),
      ...(invitationStatus ? { invitationStatus } : {}),
      ...(rsvpFrom ? { rsvpFrom } : {}),
      ...(rsvpTo ? { rsvpTo } : {}),
      ...(arrivalFrom ? { arrivalFrom } : {}),
      ...(arrivalTo ? { arrivalTo } : {}),
      ...(transportMode ? { transportMode } : {}),
      ...(pickupRequired ? { pickupRequired: true } : {}),
      ...(accommodationRequired ? { accommodationRequired: true } : {}),
    }),
    [
      functionId,
      guestName,
      familyName,
      rsvpStatus,
      invitationStatus,
      rsvpFrom,
      rsvpTo,
      arrivalFrom,
      arrivalTo,
      transportMode,
      pickupRequired,
      accommodationRequired,
    ],
  );

  const {
    data: preview,
    isLoading: loadingPreview,
    error: previewError,
  } = useQuery({
    queryKey: [
      'host-reports-preview',
      selectedEventId,
      reportType,
      filtersPayload,
      selectedColumns,
      includeContactDetails,
      includeInviteLinks,
      sortBy,
      sortOrder,
    ],
    queryFn: () =>
      apiFetch<PreviewResponse>('/reports/host/preview', {
        method: 'POST',
        body: JSON.stringify({
          eventId: selectedEventId,
          reportType,
          filters: filtersPayload,
          selectedColumns: reportType === 'CUSTOM' ? selectedColumns : undefined,
          includeContactDetails,
          includeInviteLinks,
          sortBy,
          sortOrder,
          previewLimit: 50,
        }),
      }),
    enabled: Boolean(metadata),
  });

  const featureFlags = metadata?.featureFlags || {};

  const triggerDownload = async (
    overrideTypes?: HostReportType[],
    overrideFormat?: ExportFormat,
  ) => {
    if (downloading) return;
    setDownloading(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const targetFormat = overrideFormat || format;
      const targetTypes =
        overrideTypes && overrideTypes.length > 0
          ? overrideTypes
          : multiReportSelection.length > 0
            ? multiReportSelection
            : [reportType];

      const { accessToken } = getStoredTokens();
      const res = await fetch(`${getApiBase()}/reports/host/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          eventId: selectedEventId,
          reportTypes: targetTypes,
          format: targetFormat,
          scope,
          filters: filtersPayload,
          selectedColumns: targetTypes.includes('CUSTOM') ? selectedColumns : undefined,
          includeContactDetails,
          includeInviteLinks,
          sortBy,
          sortOrder,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Export failed with status ${res.status}`);
      }

      const disposition = res.headers.get('Content-Disposition') || '';
      const filenameMatch = disposition.match(/filename="([^"]+)"/i);
      const fallbackExt =
        targetFormat === 'csv' &&
        (targetTypes.includes('COMPLETE') || targetTypes.length > 1)
          ? 'zip'
          : targetFormat;
      const filename =
        filenameMatch?.[1] || `HamaraUtsav_Report.${fallbackExt}`;

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      setStatusMessage(`Downloaded ${filename}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to generate report download.',
      );
    } finally {
      setDownloading(false);
    }
  };

  const resetFilters = () => {
    setFunctionId('');
    setGuestName('');
    setFamilyName('');
    setRsvpStatus('');
    setInvitationStatus('');
    setRsvpFrom('');
    setRsvpTo('');
    setArrivalFrom('');
    setArrivalTo('');
    setTransportMode('');
    setPickupRequired(false);
    setAccommodationRequired(false);
  };

  const columnsByCategory = useMemo(() => {
    const groups: Record<string, CustomColumnDef[]> = {};
    for (const col of metadata?.customColumns || []) {
      const cat = col.category || 'other';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(col);
    }
    return groups;
  }, [metadata?.customColumns]);

  const appliedFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (functionId) parts.push('Function selected');
    if (guestName.trim()) parts.push(`Guest: "${guestName.trim()}"`);
    if (familyName.trim()) parts.push(`Family: "${familyName.trim()}"`);
    if (rsvpStatus) parts.push(`RSVP: ${rsvpStatus}`);
    if (invitationStatus) parts.push(`Invite: ${invitationStatus}`);
    if (rsvpFrom || rsvpTo) parts.push(`RSVP Dates: ${rsvpFrom || '...'} to ${rsvpTo || '...'}`);
    if (arrivalFrom || arrivalTo) parts.push(`Arrival Dates: ${arrivalFrom || '...'} to ${arrivalTo || '...'}`);
    if (transportMode) parts.push(`Mode: ${transportMode}`);
    if (pickupRequired) parts.push('Pickup/Drop required');
    if (accommodationRequired) parts.push('Accommodation required');
    return parts.length > 0 ? parts.join(' • ') : 'None (All event records)';
  }, [
    functionId,
    guestName,
    familyName,
    rsvpStatus,
    invitationStatus,
    rsvpFrom,
    rsvpTo,
    arrivalFrom,
    arrivalTo,
    transportMode,
    pickupRequired,
    accommodationRequired,
  ]);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-maroon-900 sm:text-3xl">
            Reports & Downloads
          </h1>
          <p className="mt-1 text-sm text-ink-600">
            Consolidate guest lists, RSVPs, function attendance, travel plans, and hospitality into Excel, PDF, or CSV reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select event for reports"
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              resetFilters();
            }}
            className="min-h-[42px] rounded-xl border border-ivory-300 bg-white px-3.5 py-2 text-sm font-semibold text-maroon-900 shadow-sm"
          >
            <option value="all">All Authorised Events</option>
            {(metadata?.events || []).map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.status})
              </option>
            ))}
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetchMeta()}
            className="min-h-[42px]"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>

          <Button
            onClick={() => void triggerDownload(['COMPLETE'], 'xlsx')}
            disabled={downloading || loadingMeta}
            className="min-h-[42px] bg-maroon-800 text-white hover:bg-maroon-700"
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-4 w-4" />
            )}
            Download Complete Event Report
          </Button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {errorMessage}
        </div>
      )}

      {/* Event Summary KPIs */}
      {metadata && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-ink-500">
              <span>Invited Households & Guests</span>
              <Users className="h-4 w-4 text-maroon-700" />
            </div>
            <div className="mt-2 text-2xl font-bold text-maroon-900">
              {metadata.summary.totalInvitedHouseholds}
              <span className="ml-1.5 text-xs font-normal text-ink-500">households</span>
            </div>
            <div className="mt-1 text-xs text-ink-600">
              Individual guests:{' '}
              <strong>
                {metadata.summary.totalInvitedIndividuals !== null
                  ? metadata.summary.totalInvitedIndividuals
                  : 'Not Provided'}
              </strong>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-ink-500">
              <span>RSVP Breakdown ({metadata.summary.rsvpResponseRate}% rate)</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2 text-lg font-bold text-maroon-900">
              <span className="text-emerald-700">{metadata.summary.acceptedRsvps} Accepted</span>
              <span className="text-xs font-normal text-ink-400">•</span>
              <span className="text-rose-700">{metadata.summary.declinedRsvps} Declined</span>
            </div>
            <div className="mt-1 text-xs text-ink-600">
              Pending follow-up: <strong>{metadata.summary.pendingRsvps}</strong>
              {metadata.summary.maybeRsvps > 0 ? ` • Maybe: ${metadata.summary.maybeRsvps}` : ''}
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-ink-500">
              <span>Expected Confirmed Attendees</span>
              <CalendarDays className="h-4 w-4 text-gold-700" />
            </div>
            <div className="mt-2 text-2xl font-bold text-maroon-900">
              {metadata.summary.totalExpectedAttendees}
            </div>
            <div className="mt-1 text-xs text-ink-600">
              Adults: <strong>{metadata.summary.confirmedAdults}</strong> • Children:{' '}
              <strong>{metadata.summary.confirmedChildren}</strong>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between text-xs font-medium text-ink-500">
              <span>Travel & Hospitality Demand</span>
              <Plane className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-2 space-y-1 text-xs text-ink-700">
              <div className="flex justify-between">
                <span>Travel plans submitted:</span>
                <strong>
                  {metadata.summary.guestsWithTravel !== null
                    ? metadata.summary.guestsWithTravel
                    : 'Disabled'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Pickup assistance:</span>
                <strong>
                  {metadata.summary.pickupRequired !== null
                    ? metadata.summary.pickupRequired
                    : 'Disabled'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Accommodation requested:</span>
                <strong>
                  {metadata.summary.accommodationRequired !== null
                    ? metadata.summary.accommodationRequired
                    : 'Disabled'}
                </strong>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Function-wise Attendance Summary Strip */}
      {metadata && metadata.summary.functionAttendance.length > 0 && (
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold text-maroon-900">
            Function-wise Collected Attendance
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {metadata.summary.functionAttendance.map((fn) => (
              <div
                key={fn.functionId}
                className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-3 text-xs"
              >
                <div className="font-semibold text-maroon-900">{fn.title}</div>
                <div className="text-[11px] text-ink-500">
                  {fn.functionDate} • {fn.startTime}
                </div>
                {fn.isCollected ? (
                  <div className="mt-2 font-medium text-emerald-800">
                    {fn.totalAttendees} expected ({fn.adultsCount}A, {fn.childrenCount}C •{' '}
                    {fn.attendingHouseholds} families)
                  </div>
                ) : (
                  <div className="mt-2 text-ink-500">
                    Function-wise attendance not collected
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Report Type Grid */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-ink-500">
          1. Select Report Type
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {REPORT_CARDS.filter(
            (card) => card.type !== 'BUDGET_AND_EXPENSES' || v2Flags['v2.expenseLedger'],
          ).map((card) => {
            const isDisabledByConfig = Boolean(
              card.requiresFlag && !featureFlags[card.requiresFlag],
            );
            const isSelected = reportType === card.type;
            return (
              <button
                key={card.type}
                type="button"
                disabled={isDisabledByConfig}
                onClick={() => setReportType(card.type)}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                  isDisabledByConfig
                    ? 'cursor-not-allowed border-ivory-200 bg-ivory-50 opacity-50'
                    : isSelected
                      ? 'border-maroon-700 bg-maroon-50/80 ring-2 ring-maroon-700/20'
                      : 'border-ivory-300 bg-white hover:border-maroon-300'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-maroon-900">{card.label}</span>
                  {isDisabledByConfig && (
                    <Badge className="text-[10px]">Disabled</Badge>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-ink-600">{card.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters & Export Configuration */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-4 p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-maroon-900">
              <Filter className="h-4 w-4 text-maroon-700" />
              2. Filters & Sorting
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-maroon-700 hover:underline"
            >
              Reset all filters
            </button>
          </div>

          <div className="grid gap-3 text-xs sm:grid-cols-3">
            <div>
              <label className="font-medium text-ink-700">Guest Name</label>
              <input
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Search guest or member..."
                className="mt-1 w-full rounded-lg border border-ivory-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-medium text-ink-700">Family / Household</label>
              <input
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                placeholder="Search family name..."
                className="mt-1 w-full rounded-lg border border-ivory-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-medium text-ink-700">Event Function</label>
              <select
                value={functionId}
                onChange={(e) => setFunctionId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-ivory-300 px-3 py-2"
              >
                <option value="">All Functions</option>
                {(metadata?.functions || []).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.title} {selectedEventId === 'all' ? `(${f.eventTitle})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-medium text-ink-700">RSVP Status</label>
              <select
                value={rsvpStatus}
                onChange={(e) => setRsvpStatus(e.target.value)}
                className="mt-1 w-full rounded-lg border border-ivory-300 px-3 py-2"
              >
                <option value="">All RSVP Statuses</option>
                <option value="ACCEPTED">Accepted</option>
                <option value="DECLINED">Declined</option>
                <option value="PENDING">Pending</option>
                <option value="MAYBE">Maybe</option>
              </select>
            </div>
            <div>
              <label className="font-medium text-ink-700">Invitation Status</label>
              <select
                value={invitationStatus}
                onChange={(e) => setInvitationStatus(e.target.value)}
                className="mt-1 w-full rounded-lg border border-ivory-300 px-3 py-2"
              >
                <option value="">All Invite Statuses</option>
                <option value="NOT_SENT">Not Sent</option>
                <option value="SENT">Sent</option>
                <option value="OPENED">Opened</option>
                <option value="RESPONDED">Responded</option>
              </select>
            </div>
            <div>
              <label className="font-medium text-ink-700">Sort By</label>
              <div className="mt-1 flex gap-1.5">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="w-full rounded-lg border border-ivory-300 px-2.5 py-2"
                >
                  <option value="householdName">Family Name</option>
                  <option value="rsvpStatus">RSVP Status</option>
                  <option value="respondedAt">RSVP Date</option>
                  {featureFlags.collectTravelInfo && (
                    <>
                      <option value="arrivalDate">Arrival Date</option>
                      <option value="arrivalTime">Arrival Time</option>
                    </>
                  )}
                </select>
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
                  className="rounded-lg border border-ivory-300 px-2 py-2"
                >
                  <option value="asc">Asc</option>
                  <option value="desc">Desc</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-medium text-ink-700">RSVP Date From</label>
              <input
                type="date"
                value={rsvpFrom}
                onChange={(e) => setRsvpFrom(e.target.value)}
                className="mt-1 w-full rounded-lg border border-ivory-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-medium text-ink-700">RSVP Date To</label>
              <input
                type="date"
                value={rsvpTo}
                onChange={(e) => setRsvpTo(e.target.value)}
                className="mt-1 w-full rounded-lg border border-ivory-300 px-3 py-2"
              />
            </div>

            {featureFlags.collectTravelInfo && (
              <>
                <div>
                  <label className="font-medium text-ink-700">Transport Mode</label>
                  <select
                    value={transportMode}
                    onChange={(e) => setTransportMode(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-ivory-300 px-3 py-2"
                  >
                    <option value="">All Modes</option>
                    <option value="FLIGHT">Flight</option>
                    <option value="TRAIN">Train</option>
                    <option value="BUS">Bus</option>
                    <option value="CAR">Car</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="font-medium text-ink-700">Arrival Date From</label>
                  <input
                    type="date"
                    value={arrivalFrom}
                    onChange={(e) => setArrivalFrom(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-ivory-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-medium text-ink-700">Arrival Date To</label>
                  <input
                    type="date"
                    value={arrivalTo}
                    onChange={(e) => setArrivalTo(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-ivory-300 px-3 py-2"
                  />
                </div>
              </>
            )}
          </div>

          {featureFlags.collectHospitality && (
            <div className="flex flex-wrap gap-5 border-t border-ivory-200 pt-3 text-xs text-ink-700">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={pickupRequired}
                  onChange={(e) => setPickupRequired(e.target.checked)}
                />
                <BedDouble className="h-3.5 w-3.5 text-maroon-700" />
                <span>Only Pickup / Drop Assistance Required</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={accommodationRequired}
                  onChange={(e) => setAccommodationRequired(e.target.checked)}
                />
                <span>Only Accommodation Required</span>
              </label>
            </div>
          )}

          {/* Custom Column Picker */}
          {reportType === 'CUSTOM' && (
            <div className="space-y-3 border-t border-ivory-200 pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-maroon-900">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Select Custom Report Columns</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.entries(columnsByCategory).map(([cat, cols]) => (
                  <div key={cat} className="rounded-xl border border-ivory-200 p-3 text-xs">
                    <div className="mb-2 font-semibold uppercase tracking-wide text-gold-700">
                      {cat}
                    </div>
                    <div className="space-y-1.5">
                      {cols.map((col) => (
                        <label key={col.key} className="flex items-center gap-2 text-ink-700">
                          <input
                            type="checkbox"
                            checked={selectedColumns.includes(col.key)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedColumns((prev) => [...prev, col.key]);
                              } else {
                                setSelectedColumns((prev) => prev.filter((k) => k !== col.key));
                              }
                            }}
                          />
                          <span>{col.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Download Panel */}
        <Card className="flex flex-col justify-between space-y-5 p-5">
          <div className="space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-maroon-900">
              <Download className="h-4 w-4 text-maroon-700" />
              3. Format, Privacy & Export
            </h2>

            <div className="space-y-2 text-xs">
              <div className="font-medium text-ink-700">Download Format</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'xlsx', label: 'Excel (.xlsx)', icon: FileSpreadsheet },
                    { id: 'pdf', label: 'PDF (.pdf)', icon: FileText },
                    { id: 'csv', label: 'CSV / ZIP', icon: FileText },
                  ] as const
                ).map((fmt) => {
                  const Icon = fmt.icon;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setFormat(fmt.id)}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 font-medium transition ${
                        format === fmt.id
                          ? 'border-maroon-700 bg-maroon-50 text-maroon-900'
                          : 'border-ivory-300 text-ink-600 hover:bg-ivory-50'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{fmt.label}</span>
                    </button>
                  );
                })}
              </div>
              {format === 'pdf' && (
                <p className="text-[11px] text-ink-500">
                  Tip: For very large guest lists or detailed multi-sheet analysis, Excel (.xlsx) is recommended.
                </p>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-medium text-ink-700">Export Scope</div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setScope('filtered')}
                  className={`flex-1 rounded-lg border px-2.5 py-2 font-medium ${
                    scope === 'filtered'
                      ? 'border-maroon-700 bg-maroon-50 text-maroon-900'
                      : 'border-ivory-300 text-ink-600'
                  }`}
                >
                  Filtered Records
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`flex-1 rounded-lg border px-2.5 py-2 font-medium ${
                    scope === 'all'
                      ? 'border-maroon-700 bg-maroon-50 text-maroon-900'
                      : 'border-ivory-300 text-ink-600'
                  }`}
                >
                  All Applicable
                </button>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-ivory-200 bg-ivory-50/70 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-maroon-900">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                <span>Vendor & Privacy Controls</span>
              </div>
              <label className="flex items-center gap-2 text-ink-700">
                <input
                  type="checkbox"
                  checked={includeContactDetails}
                  onChange={(e) => setIncludeContactDetails(e.target.checked)}
                />
                <span>Include Guest Email & Phone</span>
              </label>
              <label className="flex items-center gap-2 text-ink-700">
                <input
                  type="checkbox"
                  checked={includeInviteLinks}
                  onChange={(e) => setIncludeInviteLinks(e.target.checked)}
                />
                <span>Include Personalised Invitation Links</span>
              </label>
            </div>

            {/* Optional multi-report bundle */}
            <details className="rounded-xl border border-ivory-200 p-3 text-xs">
              <summary className="cursor-pointer font-medium text-maroon-900">
                Bundle Multiple Reports ({multiReportSelection.length} selected)
              </summary>
              <div className="mt-2 space-y-1.5">
                {REPORT_CARDS.filter((c) => c.type !== 'COMPLETE' && c.type !== 'CUSTOM').map(
                  (c) => (
                    <label key={c.type} className="flex items-center gap-2 text-ink-700">
                      <input
                        type="checkbox"
                        checked={multiReportSelection.includes(c.type)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setMultiReportSelection((prev) => [...prev, c.type]);
                          } else {
                            setMultiReportSelection((prev) => prev.filter((x) => x !== c.type));
                          }
                        }}
                      />
                      <span>{c.label}</span>
                    </label>
                  ),
                )}
              </div>
            </details>
          </div>

          <Button
            onClick={() => void triggerDownload()}
            disabled={downloading || loadingMeta}
            className="w-full min-h-[44px] bg-maroon-800 text-white hover:bg-maroon-700"
          >
            {downloading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating {format.toUpperCase()}...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Download Report ({format.toUpperCase()})
              </>
            )}
          </Button>
        </Card>
      </div>

      {/* Report Preview */}
      <Card className="overflow-hidden">
        <div className="border-b border-ivory-200 bg-ivory-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-maroon-900">
                Preview: {preview?.title || 'Loading...'}
              </h2>
              <p className="mt-0.5 text-xs text-ink-600">
                <strong>Event:</strong> {preview?.eventTitle || '...'} &nbsp;|&nbsp;{' '}
                <strong>Filters:</strong> {appliedFilterSummary}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge>{preview?.totalMatchingRecords ?? 0} matching records</Badge>
              <Badge>{preview?.columns.length ?? 0} columns</Badge>
            </div>
          </div>

          {preview?.worksheetsIncluded && preview.worksheetsIncluded.length > 1 && (
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
              <span className="font-semibold text-ink-600">Workbook sheets:</span>
              {preview.worksheetsIncluded.map((ws) => (
                <span
                  key={ws.sheetName}
                  className="rounded-md border border-ivory-300 bg-white px-2 py-0.5 text-ink-700"
                >
                  {ws.sheetName} ({ws.recordCount})
                </span>
              ))}
            </div>
          )}

          {preview?.notes && preview.notes.length > 0 && (
            <div className="mt-2 text-xs font-medium text-amber-800">
              {preview.notes.join(' ')}
            </div>
          )}
        </div>

        {previewError ? (
          <div className="p-8 text-center text-sm text-rose-700">
            Unable to load report preview.
          </div>
        ) : loadingPreview ? (
          <div className="flex items-center justify-center gap-2 p-10 text-sm text-ink-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Building live report preview...</span>
          </div>
        ) : !preview || preview.rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-500">
            No matching records for the current event and filter selection.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-ivory-200 bg-ivory-50 text-[11px] font-semibold uppercase tracking-wide text-ink-600">
                <tr>
                  {preview.columns.map((col) => (
                    <th key={col.key} className="whitespace-nowrap px-4 py-3">
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-100 bg-white">
                {preview.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-ivory-50/50">
                    {preview.columns.map((col) => (
                      <td key={col.key} className="max-w-[260px] truncate px-4 py-2.5 text-ink-800">
                        {String(row[col.key] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              {preview.totals && (
                <tfoot className="border-t-2 border-gold-300 bg-ivory-100/80 font-semibold text-maroon-900">
                  <tr>
                    {preview.columns.map((col, idx) => (
                      <td key={col.key} className="px-4 py-2.5">
                        {preview.totals?.[col.key] !== undefined
                          ? String(preview.totals[col.key])
                          : idx === 0
                            ? 'Totals'
                            : ''}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
