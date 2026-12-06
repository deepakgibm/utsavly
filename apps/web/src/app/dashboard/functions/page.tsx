'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DEFAULT_GUEST_GROUPS } from '@utsavly/shared';
import { Calendar, Clock, Edit3, MapPin, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, ModalDialog, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface EventFunctionRow {
  id: string;
  title: string;
  description?: string | null;
  functionDate: string;
  startTime: string;
  endTime?: string | null;
  venueName?: string | null;
  address?: string | null;
  googleMapsUrl?: string | null;
  dressCode?: string | null;
  audienceGroups?: string[];
  publishedNotes?: string | null;
  isPublished: boolean;
}

export default function FunctionsPage() {
  const { activeEventId, activeEvent } = useDashboardEvent();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [functionDate, setFunctionDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  );
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('22:00');
  const [venueName, setVenueName] = useState('');
  const [address, setAddress] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [dressCode, setDressCode] = useState('');
  const [description, setDescription] = useState('');
  const [publishedNotes, setPublishedNotes] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [audienceGroups, setAudienceGroups] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const { data: functions = [], refetch } = useQuery({
    queryKey: ['event-functions', activeEventId],
    queryFn: () => apiFetch<EventFunctionRow[]>(`/events/${activeEventId}/functions`),
    enabled: Boolean(activeEventId),
  });

  if (!activeEventId) {
    return (
      <Card className="p-8 text-center">
        <p className="font-serif text-2xl text-maroon-900">Select an event first</p>
      </Card>
    );
  }

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setFunctionDate(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
    setStartTime('18:00');
    setEndTime('22:00');
    setVenueName('');
    setAddress('');
    setGoogleMapsUrl('');
    setDressCode('');
    setDescription('');
    setPublishedNotes('');
    setIsPublished(true);
    setAudienceGroups([]);
    setModalOpen(true);
  };

  const openEdit = (fn: EventFunctionRow) => {
    setEditingId(fn.id);
    setTitle(fn.title);
    setFunctionDate(new Date(fn.functionDate).toISOString().slice(0, 10));
    setStartTime(fn.startTime);
    setEndTime(fn.endTime || '');
    setVenueName(fn.venueName || '');
    setAddress(fn.address || '');
    setGoogleMapsUrl(fn.googleMapsUrl || '');
    setDressCode(fn.dressCode || '');
    setDescription(fn.description || '');
    setPublishedNotes(fn.publishedNotes || '');
    setIsPublished(fn.isPublished);
    setAudienceGroups(fn.audienceGroups || []);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        title,
        functionDate: new Date(`${functionDate}T${startTime || '12:00'}:00`).toISOString(),
        startTime,
        endTime: endTime || undefined,
        venueName: venueName || undefined,
        address: address || undefined,
        googleMapsUrl: googleMapsUrl || undefined,
        dressCode: dressCode || undefined,
        description: description || undefined,
        publishedNotes: publishedNotes || undefined,
        isPublished,
        audienceGroups,
      };
      if (editingId) {
        await apiFetch(`/events/${activeEventId}/functions/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(`/events/${activeEventId}/functions`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await refetch();
    } finally {
      setBusy(false);
    }
  };

  const handleAddPresets = async () => {
    setBusy(true);
    try {
      await apiFetch(`/events/${activeEventId}/functions/presets/wedding`, { method: 'POST' });
      await refetch();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this function?')) return;
    await apiFetch(`/events/${activeEventId}/functions/${id}`, { method: 'DELETE' });
    await refetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-maroon-900">
            Functions &amp; Schedule
          </h1>
          <p className="mt-1 text-sm text-ink-700">
            Chronological ceremonies and timings for {activeEvent?.title}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleAddPresets} disabled={busy}>
            <Sparkles className="h-4 w-4" /> Add Wedding Presets
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add Function
          </Button>
        </div>
      </div>

      {functions.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="font-serif text-2xl text-maroon-900">No functions scheduled yet</p>
          <p className="mt-1 text-sm text-ink-600">
            Add custom functions or populate Haldi, Mehendi, Sangeet, Wedding, and Reception in one click.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {functions.map((fn) => (
            <Card key={fn.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-serif text-2xl font-semibold text-maroon-900">
                      {fn.title}
                    </h2>
                    <Badge variant={fn.isPublished ? 'success' : 'default'}>
                      {fn.isPublished ? 'Published' : 'Private'}
                    </Badge>
                    {fn.audienceGroups && fn.audienceGroups.length > 0 && (
                      <Badge variant="gold">Audience: {fn.audienceGroups.join(', ')}</Badge>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-700">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-maroon-700" />
                      {new Date(fn.functionDate).toLocaleDateString('en-IN', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-maroon-700" />
                      {fn.startTime}
                      {fn.endTime ? ` – ${fn.endTime}` : ''}
                    </span>
                    {fn.venueName && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-maroon-700" />
                        {fn.venueName}
                      </span>
                    )}
                  </div>
                  {fn.description && (
                    <p className="mt-2 text-sm text-ink-700">{fn.description}</p>
                  )}
                  {fn.dressCode && (
                    <p className="mt-1 text-xs text-gold-700">Dress Code: {fn.dressCode}</p>
                  )}
                  {fn.publishedNotes && (
                    <p className="mt-1 text-xs italic text-ink-500">Guest note: {fn.publishedNotes}</p>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Edit ${fn.title}`}
                    onClick={() => openEdit(fn)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-maroon-800 hover:bg-ivory-200"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${fn.title}`}
                    onClick={() => handleDelete(fn.id)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Function' : 'Add Function'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Function title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-3 gap-3">
            <Input label="Date" type="date" required value={functionDate} onChange={(e) => setFunctionDate(e.target.value)} />
            <Input label="Start time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            <Input label="End time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
          <Input label="Venue name" value={venueName} onChange={(e) => setVenueName(e.target.value)} />
          <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
          <Input label="Google Maps URL" value={googleMapsUrl} onChange={(e) => setGoogleMapsUrl(e.target.value)} />
          <Input label="Dress code" value={dressCode} onChange={(e) => setDressCode(e.target.value)} />
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <Input label="Published guest instructions" value={publishedNotes} onChange={(e) => setPublishedNotes(e.target.value)} />

          <div>
            <p className="text-xs font-medium text-ink-900">Restrict to Guest Groups (leave unchecked for all)</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {DEFAULT_GUEST_GROUPS.map((g) => (
                <label key={g} className="flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={audienceGroups.includes(g)}
                    onChange={(e) =>
                      setAudienceGroups((prev) =>
                        e.target.checked ? [...prev, g] : prev.filter((x) => x !== g),
                      )
                    }
                    className="h-3.5 w-3.5 accent-maroon-800"
                  />
                  {g}
                </label>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 accent-maroon-800"
            />
            Visible on published guest invitation
          </label>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>
              {editingId ? 'Save Changes' : 'Save Function'}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
