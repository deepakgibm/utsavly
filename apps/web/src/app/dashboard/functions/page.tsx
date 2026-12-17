'use client';

import { FunctionRequirementsTrigger } from '@/components/dashboard/FunctionRequirementsModal';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DEFAULT_GUEST_GROUPS, isValidHttpUrl } from '@utsavly/shared';
import { Calendar, Clock, Edit3, Image as ImageIcon, MapPin, Plus, Sparkles, Trash2, Upload, X } from 'lucide-react';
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
  dressCodeTitle?: string | null;
  dressCodeColors?: string | null;
  dressCodeDescription?: string | null;
  dressCodeImages?: string[];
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
  const [dressCodeTitle, setDressCodeTitle] = useState('');
  const [dressCodeColors, setDressCodeColors] = useState('');
  const [dressCodeDescription, setDressCodeDescription] = useState('');
  const [dressCodeImages, setDressCodeImages] = useState<string[]>([]);
  const [newDressImageUrl, setNewDressImageUrl] = useState('');
  const [dressImageUploading, setDressImageUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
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
    setDressCodeTitle('');
    setDressCodeColors('');
    setDressCodeDescription('');
    setDressCodeImages([]);
    setNewDressImageUrl('');
    setFormError(null);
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
    setDressCodeTitle(fn.dressCodeTitle || fn.dressCode || '');
    setDressCodeColors(fn.dressCodeColors || '');
    setDressCodeDescription(fn.dressCodeDescription || '');
    setDressCodeImages(Array.isArray(fn.dressCodeImages) ? fn.dressCodeImages : []);
    setNewDressImageUrl('');
    setFormError(null);
    setDescription(fn.description || '');
    setPublishedNotes(fn.publishedNotes || '');
    setIsPublished(fn.isPublished);
    setAudienceGroups(fn.audienceGroups || []);
    setModalOpen(true);
  };

  const handleUploadDressImage = async (file: File) => {
    setFormError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFormError('Dress code image must be JPG, PNG, or WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Dress code image must be 5 MB or smaller.');
      return;
    }
    setDressImageUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('eventId', activeEventId);
      fd.append('purpose', 'dress-code');
      const res = await apiFetch<{ publicUrl: string }>('/media/upload', {
        method: 'POST',
        isFormData: true,
        body: fd,
      });
      setDressCodeImages((prev) => [...prev, res.publicUrl].slice(0, 6));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to upload dress code photo');
    } finally {
      setDressImageUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (googleMapsUrl.trim() && !isValidHttpUrl(googleMapsUrl)) {
      setFormError('Google Maps URL must start with http:// or https://');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        title,
        functionDate: new Date(`${functionDate}T${startTime || '12:00'}:00`).toISOString(),
        startTime,
        endTime: endTime || undefined,
        venueName: venueName || undefined,
        address: address || undefined,
        googleMapsUrl: googleMapsUrl.trim() || undefined,
        dressCode: (dressCodeTitle || dressCode).trim() || undefined,
        dressCodeTitle: dressCodeTitle.trim() || dressCode.trim() || undefined,
        dressCodeColors: dressCodeColors.trim() || undefined,
        dressCodeDescription: dressCodeDescription.trim() || undefined,
        dressCodeImages,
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
                  {(fn.dressCodeTitle || fn.dressCode) && (
                    <p className="mt-1 text-xs text-gold-700">
                      Dress Code: {fn.dressCodeTitle || fn.dressCode}
                      {fn.dressCodeColors ? ` • Colours: ${fn.dressCodeColors}` : ''}
                    </p>
                  )}
                  {fn.dressCodeImages && fn.dressCodeImages.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {fn.dressCodeImages.map((img, i) => (
                        <img
                          key={`${fn.id}-thumb-${i}`}
                          src={img}
                          alt={`${fn.title} attire reference ${i + 1}`}
                          className="h-12 w-12 rounded-lg border border-ivory-300 object-cover"
                        />
                      ))}
                    </div>
                  )}
                  {fn.publishedNotes && (
                    <p className="mt-1 text-xs italic text-ink-500">Guest note: {fn.publishedNotes}</p>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {activeEventId && (
                    <FunctionRequirementsTrigger
                      eventId={activeEventId}
                      fn={{ id: fn.id, title: fn.title }}
                    />
                  )}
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
          <Input label="Google Maps URL" type="url" value={googleMapsUrl} onChange={(e) => setGoogleMapsUrl(e.target.value)} placeholder="https://maps.google.com/?q=..." />

          <div className="space-y-3 rounded-2xl border border-ivory-300 bg-ivory-50/70 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-maroon-900">
              Dress Code &amp; Outfit Reference Visuals
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Dress code title"
                value={dressCodeTitle}
                onChange={(e) => {
                  setDressCodeTitle(e.target.value);
                  setDressCode(e.target.value);
                }}
                placeholder="e.g., Traditional / Yellow Ethnic"
              />
              <Input
                label="Recommended colours"
                value={dressCodeColors}
                onChange={(e) => setDressCodeColors(e.target.value)}
                placeholder="e.g., Marigold Yellow, Ivory"
              />
            </div>
            <Textarea
              label="Dress code description / guidance (optional)"
              value={dressCodeDescription}
              onChange={(e) => setDressCodeDescription(e.target.value)}
              placeholder="Flowy kurtas, sarees, or comfortable daytime ethnic silhouettes..."
            />

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-800">
                  Reference Clothing Graphics ({dressCodeImages.length}/6)
                </span>
                <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 py-1 text-xs font-semibold text-maroon-900 hover:bg-ivory-100">
                  <Upload className="h-3.5 w-3.5" />
                  {dressImageUploading ? 'Uploading...' : 'Upload Attire Photo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="visually-hidden"
                    disabled={dressImageUploading || dressCodeImages.length >= 6}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) void handleUploadDressImage(f);
                    }}
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <Input
                  label="Or paste reference image URL"
                  value={newDressImageUrl}
                  onChange={(e) => setNewDressImageUrl(e.target.value)}
                  placeholder="https://..."
                />
                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const trimmed = newDressImageUrl.trim();
                      if (!trimmed) return;
                      if (!isValidHttpUrl(trimmed) && !trimmed.startsWith('/')) {
                        setFormError('Image URL must start with http://, https://, or /');
                        return;
                      }
                      setDressCodeImages((prev) => [...prev, trimmed].slice(0, 6));
                      setNewDressImageUrl('');
                    }}
                  >
                    <ImageIcon className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>
              </div>

              {dressCodeImages.length > 0 && (
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {dressCodeImages.map((img, i) => (
                    <div key={`${img}-${i}`} className="relative h-16 w-16 overflow-hidden rounded-xl border border-ivory-300 bg-white">
                      <img src={img} alt={`Reference ${i + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        aria-label={`Remove attire image ${i + 1}`}
                        onClick={() =>
                          setDressCodeImages((prev) => prev.filter((_, idx) => idx !== i))
                        }
                        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <Input label="Published guest instructions" value={publishedNotes} onChange={(e) => setPublishedNotes(e.target.value)} />
          {formError && (
            <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
              {formError}
            </div>
          )}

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
