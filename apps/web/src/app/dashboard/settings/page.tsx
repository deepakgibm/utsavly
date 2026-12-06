'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Edit3, Eye, EyeOff, Megaphone, Plus, Save, Trash2 } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, ModalDialog, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface EventDetails {
  id: string;
  title: string;
  city?: string | null;
  primaryVenueName?: string | null;
  timezone: string;
  rsvpEnabled: boolean;
  maybeResponseEnabled: boolean;
  defaultMaxGuests: number;
  travelNotes?: string | null;
  guestContactPhone?: string | null;
  guestContactEmail?: string | null;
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
  const [city, setCity] = useState('');
  const [primaryVenueName, setPrimaryVenueName] = useState('');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [travelNotes, setTravelNotes] = useState('');
  const [guestContactPhone, setGuestContactPhone] = useState('');
  const [guestContactEmail, setGuestContactEmail] = useState('');
  const [rsvpEnabled, setRsvpEnabled] = useState(true);
  const [maybeResponseEnabled, setMaybeResponseEnabled] = useState(true);
  const [defaultMaxGuests, setDefaultMaxGuests] = useState(4);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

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
    setCity(eventData.city || '');
    setPrimaryVenueName(eventData.primaryVenueName || '');
    setTimezone(eventData.timezone);
    setTravelNotes(eventData.travelNotes || '');
    setGuestContactPhone(eventData.guestContactPhone || '');
    setGuestContactEmail(eventData.guestContactEmail || '');
    setRsvpEnabled(eventData.rsvpEnabled);
    setMaybeResponseEnabled(eventData.maybeResponseEnabled);
    setDefaultMaxGuests(eventData.defaultMaxGuests);
  }, [eventData]);

  if (!activeEventId) {
    return (
      <Card className="p-8 text-center">
        <p className="font-serif text-2xl text-maroon-900">Select an event first</p>
      </Card>
    );
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    await apiFetch(`/events/${activeEventId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title,
        city,
        primaryVenueName,
        timezone,
        travelNotes,
        guestContactPhone,
        guestContactEmail,
        rsvpEnabled,
        maybeResponseEnabled,
        defaultMaxGuests,
      }),
    });
    setSavedMsg('Event settings updated.');
    await refetch();
    refetchEvents();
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

      <Card className="p-6">
        <h2 className="font-serif text-2xl font-semibold text-maroon-900">Event Settings</h2>
        <form onSubmit={handleSaveSettings} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Event title" required value={title} onChange={(e) => setTitle(e.target.value)} />
            <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
            <Input
              label="Primary venue"
              value={primaryVenueName}
              onChange={(e) => setPrimaryVenueName(e.target.value)}
            />
            <Input label="Timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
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
            <Input
              label="Default max guests per household"
              type="number"
              min={1}
              max={30}
              value={defaultMaxGuests}
              onChange={(e) => setDefaultMaxGuests(Number(e.target.value) || 1)}
            />
          </div>

          <Textarea
            label="Accommodation & Travel Information (shown on guest invitation)"
            value={travelNotes}
            onChange={(e) => setTravelNotes(e.target.value)}
          />

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={rsvpEnabled}
                onChange={(e) => setRsvpEnabled(e.target.checked)}
                className="h-4 w-4 accent-maroon-800"
              />
              RSVP enabled
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={maybeResponseEnabled}
                onChange={(e) => setMaybeResponseEnabled(e.target.checked)}
                className="h-4 w-4 accent-maroon-800"
              />
              Maybe response enabled
            </label>
          </div>

          <Button type="submit">
            <Save className="h-4 w-4" /> Save Settings
          </Button>
        </form>
      </Card>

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
