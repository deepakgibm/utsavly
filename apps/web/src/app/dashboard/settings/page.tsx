'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EventGuestExperienceConfig,
  getDefaultGuestExperienceConfig,
  isValidHttpUrl,
  normalizeCustomSlug,
  normalizeGuestExperienceConfig,
} from '@utsavly/shared';
import { Check, Edit3, ExternalLink, Eye, EyeOff, Link2, Megaphone, Monitor, Plus, Save, Smartphone, Trash2, X } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { GuestExperienceConfigPanel } from '@/components/dashboard/GuestExperienceConfigPanel';
import { GuestRsvpFlow, GuestRsvpState, GuestRsvpSubmitInput } from '@/components/guest/GuestRsvpFlow';
import { InvitationRenderData, InvitationRenderer } from '@/components/themes/InvitationRenderer';
import { Badge, Button, Card, Input, ModalDialog, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';
import { getConfiguredAppHost } from '@/lib/app-url';

interface EventDetails {
  id: string;
  slug: string;
  title: string;
  eventType?: string;
  subtitle?: string | null;
  hostNames?: string;
  honoreePrimaryName?: string | null;
  honoreeSecondaryName?: string | null;
  familyNames?: string | null;
  description?: string | null;
  startDate?: string;
  mainEventDate?: string | null;
  endDate?: string;
  city?: string | null;
  primaryVenueName?: string | null;
  directionsUrl?: string | null;
  directionsLabel?: string | null;
  directionsNotes?: string | null;
  parkingNotes?: string | null;
  timezone: string;
  rsvpEnabled: boolean;
  maybeResponseEnabled: boolean;
  collectTravelDetails?: boolean;
  collectAccommodation?: boolean;
  collectPickupDrop?: boolean;
  collectDepartureDetails?: boolean;
  guestExperienceConfig?: Partial<EventGuestExperienceConfig>;
  travelNotes?: string | null;
  guestContactPhone?: string | null;
  guestContactEmail?: string | null;
  invitationDesign?: InvitationRenderData['design'] | null;
  functions?: InvitationRenderData['functions'];
  venues?: InvitationRenderData['venues'];
}

interface AnnouncementRow {
  id: string;
  title: string;
  message: string;
  isPublished: boolean;
  publishedAt?: string | null;
}

export default function SettingsAndAnnouncementsPage() {
  const { activeEventId, refetchEvents } = useDashboardEvent();
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugStatus, setSlugStatus] = useState<{
    slug?: string;
    checking?: boolean;
    available?: boolean;
    valid?: boolean;
    reason?: string;
  } | null>(null);
  const [city, setCity] = useState('');
  const [primaryVenueName, setPrimaryVenueName] = useState('');
  const [mainEventDate, setMainEventDate] = useState('');
  const [directionsUrl, setDirectionsUrl] = useState('');
  const [directionsLabel, setDirectionsLabel] = useState('Get Directions');
  const [directionsNotes, setDirectionsNotes] = useState('');
  const [parkingNotes, setParkingNotes] = useState('');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [travelNotes, setTravelNotes] = useState('');
  const [guestContactPhone, setGuestContactPhone] = useState('');
  const [guestContactEmail, setGuestContactEmail] = useState('');
  const [rsvpEnabled, setRsvpEnabled] = useState(true);
  const [maybeResponseEnabled, setMaybeResponseEnabled] = useState(true);
  const [guestConfig, setGuestConfig] = useState<EventGuestExperienceConfig>(() =>
    getDefaultGuestExperienceConfig('WEDDING'),
  );
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<'mobile' | 'desktop'>('mobile');
  const [previewRsvp, setPreviewRsvp] = useState<GuestRsvpState | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [editingAnn, setEditingAnn] = useState<AnnouncementRow | null>(null);
  const [editAnnTitle, setEditAnnTitle] = useState('');
  const [editAnnMessage, setEditAnnMessage] = useState('');

  const { data: eventData, refetch } = useQuery({
    queryKey: ['event-settings', activeEventId],
    queryFn: () => apiFetch<EventDetails>(`/events/${activeEventId}`),
    enabled: Boolean(activeEventId),
  });

  const { data: announcements = [], refetch: refetchAnn } = useQuery({
    queryKey: ['event-announcements', activeEventId],
    queryFn: () => apiFetch<AnnouncementRow[]>(`/events/${activeEventId}/announcements`),
    enabled: Boolean(activeEventId),
  });

  useEffect(() => {
    if (!eventData) return;
    setTitle(eventData.title);
    setSlug(eventData.slug || '');
    setSlugStatus(null);
    setCity(eventData.city || '');
    setPrimaryVenueName(eventData.primaryVenueName || '');
    const effectiveMainIso = eventData.mainEventDate || eventData.startDate;
    setMainEventDate(effectiveMainIso ? new Date(effectiveMainIso).toISOString().slice(0, 10) : '');
    setDirectionsUrl(eventData.directionsUrl || '');
    setDirectionsLabel(eventData.directionsLabel || 'Get Directions');
    setDirectionsNotes(eventData.directionsNotes || '');
    setParkingNotes(eventData.parkingNotes || '');
    setTimezone(eventData.timezone);
    setTravelNotes(eventData.travelNotes || '');
    setGuestContactPhone(eventData.guestContactPhone || '');
    setGuestContactEmail(eventData.guestContactEmail || '');
    setRsvpEnabled(eventData.rsvpEnabled);
    setMaybeResponseEnabled(eventData.maybeResponseEnabled);
    setGuestConfig(
      normalizeGuestExperienceConfig(
        eventData.guestExperienceConfig || {
          sections: {
            showTravel: Boolean(eventData.collectTravelDetails),
            showAccommodation: Boolean(eventData.collectAccommodation),
            showPickupDrop: Boolean(eventData.collectPickupDrop),
          },
          rsvp: {
            collectTravelInfo: Boolean(eventData.collectTravelDetails),
            collectHospitality: Boolean(
              eventData.collectAccommodation || eventData.collectPickupDrop,
            ),
            collectAccommodation: Boolean(eventData.collectAccommodation),
            collectPickupRequired: Boolean(eventData.collectPickupDrop),
            collectDepartureDate: Boolean(eventData.collectDepartureDetails),
            collectDepartureTime: Boolean(eventData.collectDepartureDetails),
          },
        },
        eventData.eventType,
      ),
    );
  }, [eventData]);

  if (!activeEventId) {
    return (
      <Card className="p-8 text-center">
        <p className="font-serif text-2xl text-maroon-900">Select an event first</p>
      </Card>
    );
  }

  const handleCheckSlug = async (candidate: string) => {
    const cleaned = normalizeCustomSlug(candidate);
    setSlug(cleaned);
    if (!cleaned || cleaned.length < 3) {
      setSlugStatus({ valid: false, available: false, reason: 'Minimum 3 characters required.' });
      return;
    }
    setSlugStatus({ checking: true });
    try {
      const res = await apiFetch<{ slug: string; valid: boolean; available: boolean; reason?: string }>(
        `/events/slug-availability?slug=${encodeURIComponent(cleaned)}&excludeEventId=${encodeURIComponent(activeEventId)}`,
      );
      setSlugStatus(res);
    } catch {
      setSlugStatus(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setSaveError(null);
    if (directionsUrl.trim() && !isValidHttpUrl(directionsUrl)) {
      setSaveError(
        'Please enter a valid Google Maps / directions URL starting with http:// or https://.',
      );
      setSaving(false);
      return;
    }
    try {
      await apiFetch(`/events/${activeEventId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title,
          ...(slug.trim() ? { slug: slug.trim() } : {}),
          ...(mainEventDate ? { mainEventDate: `${mainEventDate}T12:00:00.000Z` } : { mainEventDate: null }),
          city,
          primaryVenueName,
          directionsUrl: directionsUrl.trim() || null,
          directionsLabel: directionsLabel.trim() || 'Get Directions',
          directionsNotes: directionsNotes.trim() || null,
          parkingNotes: parkingNotes.trim() || null,
          timezone,
          travelNotes,
          guestContactPhone,
          guestContactEmail,
          rsvpEnabled,
          maybeResponseEnabled,
          guestExperienceConfig: guestConfig,
          collectTravelDetails: guestConfig.rsvp.collectTravelInfo,
          collectAccommodation:
            guestConfig.rsvp.collectHospitality && guestConfig.rsvp.collectAccommodation,
          collectPickupDrop:
            guestConfig.rsvp.collectHospitality &&
            (guestConfig.rsvp.collectPickupRequired || guestConfig.rsvp.collectDropRequired),
          collectDepartureDetails:
            guestConfig.rsvp.collectTravelInfo &&
            (guestConfig.rsvp.collectDepartureDate || guestConfig.rsvp.collectDepartureTime),
        }),
      });
      setSavedMsg('Event settings & Guest Experience configuration saved.');
      await refetch();
      refetchEvents();
    } finally {
      setSaving(false);
    }
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch(`/events/${activeEventId}/announcements`, {
      method: 'POST',
      body: JSON.stringify({
        title: annTitle,
        message: annMessage,
        isPublished: true,
      }),
    });
    setAnnTitle('');
    setAnnMessage('');
    await refetchAnn();
  };

  const handleDeleteAnnouncement = async (id: string) => {
    await apiFetch(`/events/${activeEventId}/announcements/${id}`, { method: 'DELETE' });
    await refetchAnn();
  };

  const handleToggleAnnouncement = async (a: AnnouncementRow) => {
    await apiFetch(`/events/${activeEventId}/announcements/${a.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublished: !a.isPublished }),
    });
    await refetchAnn();
  };

  const handleUpdateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnn) return;
    await apiFetch(`/events/${activeEventId}/announcements/${editingAnn.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: editAnnTitle, message: editAnnMessage }),
    });
    setEditingAnn(null);
    await refetchAnn();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-maroon-900">
          Settings &amp; Announcements
        </h1>
        <p className="mt-1 text-sm text-ink-700">
          Configure event logistics, guest-approved contacts, RSVP preferences, and live guest updates.
        </p>
      </div>

      {savedMsg && (
        <div role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {savedMsg}
        </div>
      )}
      {saveError && (
        <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {saveError}
        </div>
      )}

      <Card className="p-6">
        <h2 className="font-serif text-2xl font-semibold text-maroon-900">Event Settings</h2>
        <form onSubmit={handleSaveSettings} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Event title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            <div>
              <Input
                label="Personalized Invitation Link (Slug)"
                required
                placeholder="e.g., yashanjali"
                value={slug}
                onChange={(e) => {
                  const cleaned = normalizeCustomSlug(e.target.value);
                  setSlug(cleaned);
                  setSlugStatus(null);
                }}
                onBlur={() => void handleCheckSlug(slug)}
                hint={
                  slug
                    ? `Branded URL: /${slug} (e.g., ${getConfiguredAppHost()}/${slug})`
                    : 'Choose a unique name like yashanjali'
                }
              />
              {slugStatus && !slugStatus.checking && (
                <p
                  className={`mt-1 flex items-center gap-1 text-xs font-medium ${
                    slugStatus.valid && slugStatus.available ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {slugStatus.valid && slugStatus.available ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> /{slugStatus.slug} is available!
                    </>
                  ) : (
                    slugStatus.reason || 'Unavailable link name.'
                  )}
                </p>
              )}
              {slug && typeof window !== 'undefined' && (
                <a
                  href={`/${slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-maroon-800 hover:underline"
                >
                  <Link2 className="h-3 w-3" /> Open /{slug} <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
            <Input
              label="Primary venue"
              value={primaryVenueName}
              onChange={(e) => setPrimaryVenueName(e.target.value)}
            />
            <Input
              label="Main Event Date"
              type="date"
              value={mainEventDate}
              onChange={(e) => setMainEventDate(e.target.value)}
              hint="Primary date displayed on the envelope, hero cover, countdown, and shared preview."
            />
            <Input label="Timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
            <Input
              label="Event Directions / Google Maps URL"
              type="url"
              value={directionsUrl}
              onChange={(e) => setDirectionsUrl(e.target.value)}
              placeholder="https://maps.google.com/?q=..."
              hint="Displays a Get Directions button in the venue section only when provided."
            />
            <Input
              label="Directions Button Label"
              value={directionsLabel}
              onChange={(e) => setDirectionsLabel(e.target.value)}
              placeholder="Get Directions"
            />
            <Input
              label="Location / Arrival Instructions (optional)"
              value={directionsNotes}
              onChange={(e) => setDirectionsNotes(e.target.value)}
              placeholder="Enter via the East Courtyard Gate"
            />
            <Input
              label="Parking Information (optional)"
              value={parkingNotes}
              onChange={(e) => setParkingNotes(e.target.value)}
              placeholder="Complimentary valet parking at Main Gate"
            />
            <Input
              label="Guest support phone (approved for invitation)"
              value={guestContactPhone}
              onChange={(e) => setGuestContactPhone(e.target.value)}
            />
            <Input
              label="Guest support email (approved for invitation)"
              type="email"
              value={guestContactEmail}
              onChange={(e) => setGuestContactEmail(e.target.value)}
            />
          </div>

          <Textarea
            label="Accommodation & Travel Information (shown when Travel section is enabled)"
            value={travelNotes}
            onChange={(e) => setTravelNotes(e.target.value)}
          />

          <div className="pt-2">
            <GuestExperienceConfigPanel
              eventId={activeEventId}
              eventType={eventData?.eventType}
              config={guestConfig}
              onChange={setGuestConfig}
              onOpenPreview={() => setPreviewOpen(true)}
              rsvpEnabled={rsvpEnabled}
              onToggleRsvpEnabled={setRsvpEnabled}
              maybeResponseEnabled={maybeResponseEnabled}
              onToggleMaybeResponse={setMaybeResponseEnabled}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Event Configuration'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setPreviewOpen(true)}>
              <Eye className="h-4 w-4" /> Preview as Guest
            </Button>
          </div>
        </form>
      </Card>

      {previewOpen && eventData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Preview Invitation as Guest"
          className="fixed inset-0 z-50 flex flex-col bg-black/75 p-2 sm:p-5"
        >
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 rounded-t-2xl border-b border-ivory-300 bg-white px-4 py-3">
            <div>
              <p className="font-serif text-lg font-semibold text-maroon-900">
                Guest Experience Preview — {title || eventData.title}
              </p>
              <p className="text-xs text-ink-600">
                Simulated guest view for <strong>Sharma Family</strong> (all admin controls hidden)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewViewport('mobile')}
                aria-pressed={previewViewport === 'mobile'}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  previewViewport === 'mobile'
                    ? 'border-maroon-800 bg-maroon-800 text-white'
                    : 'border-ivory-300 bg-ivory-50 text-ink-800'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" /> Mobile
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                aria-pressed={previewViewport === 'desktop'}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  previewViewport === 'desktop'
                    ? 'border-maroon-800 bg-maroon-800 text-white'
                    : 'border-ivory-300 bg-ivory-50 text-ink-800'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" /> Desktop
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-ivory-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink-900 hover:bg-ivory-100"
              >
                <X className="h-4 w-4" /> Close
              </button>
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-6xl flex-1 justify-center overflow-y-auto rounded-b-2xl bg-ivory-200 p-3 sm:p-6">
            <div
              className={`w-full overflow-x-hidden rounded-2xl border border-ivory-300 bg-white shadow-2xl transition-all ${
                previewViewport === 'mobile' ? 'max-w-[390px]' : 'max-w-full'
              }`}
            >
              <InvitationRenderer
                data={{
                  event: {
                    eventType: eventData.eventType || 'WEDDING',
                    title: title || eventData.title,
                    subtitle: eventData.subtitle,
                    hostNames: eventData.hostNames || 'The Host Family',
                    honoreePrimaryName: eventData.honoreePrimaryName,
                    honoreeSecondaryName: eventData.honoreeSecondaryName,
                    familyNames: eventData.familyNames,
                    description: eventData.description,
                    startDate: eventData.startDate || new Date().toISOString(),
                    mainEventDate: mainEventDate
                      ? `${mainEventDate}T12:00:00.000Z`
                      : eventData.mainEventDate || eventData.startDate || new Date().toISOString(),
                    endDate: eventData.endDate || new Date().toISOString(),
                    timezone: timezone || eventData.timezone,
                    city,
                    primaryVenueName,
                    directionsUrl: directionsUrl.trim() || null,
                    directionsLabel: directionsLabel.trim() || 'Get Directions',
                    directionsNotes: directionsNotes.trim() || null,
                    parkingNotes: parkingNotes.trim() || null,
                    travelNotes,
                    guestContactPhone,
                    guestContactEmail,
                  },
                  design: eventData.invitationDesign || {
                    themeSlug: 'royal-indian-wedding',
                    headline: 'Shubh Vivah',
                    invitationMessage: 'With warmth and joy, we invite you to celebrate with us.',
                    coupleOrHostNames: eventData.hostNames || title || eventData.title,
                  },
                  household: guestConfig.sections.showEnvelopeFamilyName
                    ? {
                        householdName:
                          guestConfig.sections.envelopeFamilyNameText.trim() || 'Sharma Family',
                      }
                    : undefined,
                  functions: eventData.functions || [],
                  venues: eventData.venues || [],
                  announcements: announcements.filter((a) => a.isPublished),
                  gifts: [],
                }}
                guestConfigOverride={guestConfig}
                introKey={`admin-preview-${activeEventId}`}
                rsvpSlot={
                  rsvpEnabled ? (
                    <GuestRsvpFlow
                      eventType={eventData.eventType}
                      eventTitle={title || eventData.title}
                      coupleOrHostNames={
                        eventData.invitationDesign?.coupleOrHostNames ||
                        eventData.hostNames ||
                        title ||
                        eventData.title
                      }
                      startDate={
                        mainEventDate
                          ? `${mainEventDate}T12:00:00.000Z`
                          : eventData.mainEventDate || eventData.startDate || new Date().toISOString()
                      }
                      endDate={eventData.endDate || new Date().toISOString()}
                      primaryVenueName={primaryVenueName}
                      city={city}
                      canSubmitRsvp
                      allowAdultsChildren
                      attendeeNamesOptional
                      maybeResponseEnabled={maybeResponseEnabled}
                      guestConfig={guestConfig}
                      household={{
                        householdName: 'Sharma Family',
                        members: [
                          { id: 'prev-1', fullName: 'Raj Sharma', isChild: false },
                          { id: 'prev-2', fullName: 'Neha Sharma', isChild: false },
                        ],
                      }}
                      functions={eventData.functions || []}
                      rsvp={previewRsvp}
                      isDemoPreview
                      onSubmit={async (payload: GuestRsvpSubmitInput) => {
                        setPreviewRsvp({
                          ...payload,
                          respondedAt: new Date().toISOString(),
                        });
                      }}
                      primaryColor={eventData.invitationDesign?.customPalette?.primary}
                      accentColor={eventData.invitationDesign?.customPalette?.accent}
                    />
                  ) : undefined
                }
              />
            </div>
          </div>
        </div>
      )}

      <Card className="p-6">
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-maroon-700" />
          <h2 className="font-serif text-2xl font-semibold text-maroon-900">
            Publish Guest Announcements
          </h2>
        </div>
        <p className="mt-1 text-xs text-ink-600">
          Announce venue changes, shuttle timings, or updated ceremony instructions directly onto your published invitation page.
        </p>

        <form onSubmit={handleAddAnnouncement} className="mt-4 space-y-3">
          <Input
            label="Announcement title"
            required
            placeholder="e.g., Sangeet Venue Shifted to Courtyard Lawn"
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
          />
          <Textarea
            label="Announcement message"
            required
            value={annMessage}
            onChange={(e) => setAnnMessage(e.target.value)}
          />
          <Button type="submit" size="sm">
            <Plus className="h-4 w-4" /> Publish Announcement
          </Button>
        </form>

        <div className="mt-6 space-y-3">
          {announcements.map((a) => (
            <div
              key={a.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-ivory-200 bg-ivory-50 p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-maroon-900">{a.title}</h3>
                  <Badge variant={a.isPublished ? 'success' : 'default'}>
                    {a.isPublished ? 'Published' : 'Draft'}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-ink-700">{a.message}</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title={a.isPublished ? 'Unpublish announcement' : 'Publish announcement'}
                  aria-label={a.isPublished ? `Unpublish ${a.title}` : `Publish ${a.title}`}
                  onClick={() => handleToggleAnnouncement(a)}
                  className="rounded-lg p-2 text-ink-700 hover:bg-ivory-200"
                >
                  {a.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  aria-label={`Edit announcement ${a.title}`}
                  onClick={() => {
                    setEditingAnn(a);
                    setEditAnnTitle(a.title);
                    setEditAnnMessage(a.message);
                  }}
                  className="rounded-lg p-2 text-maroon-800 hover:bg-ivory-200"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete announcement ${a.title}`}
                  onClick={() => handleDeleteAnnouncement(a.id)}
                  className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <ModalDialog
        open={Boolean(editingAnn)}
        onClose={() => setEditingAnn(null)}
        title="Edit Announcement"
      >
        <form onSubmit={handleUpdateAnnouncement} className="space-y-4">
          <Input
            label="Announcement title"
            required
            value={editAnnTitle}
            onChange={(e) => setEditAnnTitle(e.target.value)}
          />
          <Textarea
            label="Announcement message"
            required
            value={editAnnMessage}
            onChange={(e) => setEditAnnMessage(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditingAnn(null)}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
