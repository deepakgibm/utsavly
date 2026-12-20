'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cloneSaveTheDateConfig,
  formatSaveTheDateParts,
  getDefaultSaveTheDateCustomization,
  INVITATION_HOST_SIDES,
  INVITATION_HOST_SIDE_LABELS,
  resolveEffectiveCoupleNameOrder,
  resolveOrderedCoupleNames,
  toggleCoupleNameOrder,
  type InvitationHostSide,
  type SaveTheDateCustomizationConfig,
  type SaveTheDateTemplateSlug,
} from '@utsavly/shared';
import { ArrowLeft, ArrowLeftRight, ArrowRight, Check, Globe, Sparkles } from 'lucide-react';
import { Button, Card, Input, Textarea } from '@/components/ui';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { SaveTheDateDesigner } from '@/features/wedding/save-the-date/components/SaveTheDateDesigner';
import { SaveTheDatePreview } from '@/features/wedding/save-the-date/components/SaveTheDatePreview';
import { SaveTheDateTemplateGallery } from '@/features/wedding/save-the-date/components/SaveTheDateTemplateGallery';
import { useSaveTheDateFlag } from '@/features/wedding/save-the-date/hooks/useSaveTheDateFlag';
import { saveTheDateApi } from '@/features/wedding/save-the-date/services/saveTheDateApi';
import {
  EMPTY_SAVE_THE_DATE_FORM,
  type PublicSaveTheDatePayload,
  type SaveTheDateFormData,
  type SaveTheDateRecord,
} from '@/features/wedding/save-the-date/types';
import { apiFetch } from '@/lib/api';

const STEPS = [
  'Basic Details',
  'Select Template',
  'Customize Design',
  'Preview',
  'Review & Publish',
];

export default function NewSaveTheDatePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { enabled, isLoading: loadingFlag } = useSaveTheDateFlag();
  const { events, setActiveEventId, refetchEvents } = useDashboardEvent();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState<SaveTheDateFormData>(EMPTY_SAVE_THE_DATE_FORM);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const qs = new URLSearchParams(window.location.search);
    const paramEventId = qs.get('eventId');
    if (!paramEventId) return;
    apiFetch<{
      id: string;
      honoreePrimaryName?: string | null;
      honoreeSecondaryName?: string | null;
      mainEventDate?: string | null;
      startDate: string;
      mainWeddingTime?: string | null;
      primaryVenueName?: string | null;
      venueAddress?: string | null;
      city?: string | null;
      defaultHostSide?: InvitationHostSide | null;
      defaultCoupleNameOrder?: 'BRIDE_FIRST' | 'GROOM_FIRST' | null;
    }>(`/events/${paramEventId}`)
      .then((ev) => {
        setForm((prev) => ({
          ...prev,
          eventId: ev.id,
          groomName: prev.groomName || ev.honoreePrimaryName || '',
          brideName: prev.brideName || ev.honoreeSecondaryName || '',
          weddingDate:
            prev.weddingDate ||
            (ev.mainEventDate || ev.startDate || '').slice(0, 10),
          weddingTime: prev.weddingTime || ev.mainWeddingTime || '',
          venueName: prev.venueName || ev.primaryVenueName || '',
          venueAddress: prev.venueAddress || ev.venueAddress || '',
          city: prev.city || ev.city || '',
          hostSide: ev.defaultHostSide || prev.hostSide,
          coupleNameOrder: ev.defaultCoupleNameOrder || prev.coupleNameOrder,
        }));
        setActiveEventId(ev.id);
      })
      .catch(() => undefined);
  }, [setActiveEventId]);
  const [selectedSlug, setSelectedSlug] = useState<SaveTheDateTemplateSlug>('floral-romance');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [designConfig, setDesignConfig] = useState<SaveTheDateCustomizationConfig>(() =>
    getDefaultSaveTheDateCustomization('floral-romance'),
  );
  const [savedRecord, setSavedRecord] = useState<SaveTheDateRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: templates = [] } = useQuery({
    queryKey: ['save-the-date-templates'],
    queryFn: () => saveTheDateApi.listTemplates(),
    enabled,
  });

  const { data: subSummary } = useQuery({
    queryKey: ['subscriptions-me'],
    queryFn: () => apiFetch<{ limits?: { allowPremiumThemes?: boolean } }>('/subscriptions/me'),
    retry: false,
    enabled,
  });

  const selectedTpl = useMemo(
    () => templates.find((t) => t.slug === selectedSlug),
    [templates, selectedSlug],
  );
  const canDownload = !selectedTpl?.isPremium || (subSummary?.limits?.allowPremiumThemes ?? true);

  const guestPreviewCard: PublicSaveTheDatePayload = useMemo(
    () => ({
      id: savedRecord?.id || 'wizard-preview',
      slug: savedRecord?.slug || null,
      groomName: form.groomName || null,
      brideName: form.brideName || null,
      hostSide: form.hostSide,
      coupleNameOrder: form.coupleNameOrder,
      orderedCoupleNames: resolveOrderedCoupleNames({
        brideName: form.brideName,
        groomName: form.groomName,
        hostSide: form.hostSide,
        coupleNameOrder: form.coupleNameOrder,
      }),
      introMessage: form.introMessage || null,
      weddingDate: form.weddingDate || null,
      weddingTime: form.weddingTime || null,
      showTime: form.showTime,
      venueName: form.venueName || null,
      venueAddress: form.venueAddress || null,
      city: form.city || null,
      state: form.state || null,
      pinCode: form.pinCode || null,
      message: form.message || null,
      familyNames: form.familyNames || null,
      contactDetails: form.contactDetails || null,
      backgroundMusicUrl: form.backgroundMusicUrl || null,
      rsvpEnabled: form.rsvpEnabled,
      rsvpConfig: form.rsvpConfig,
      showFormalInviteLink: form.showFormalInviteLink,
      formalInvitation: null,
      household: null,
      earlyRsvp: null,
      selectedTemplateSlug: selectedSlug,
      selectedTemplateName: selectedTpl?.templateName || selectedSlug,
      customizationConfig: designConfig,
      publishedUrl: savedRecord?.publishedUrl || null,
      publishedAt: savedRecord?.publishedAt || null,
    }),
    [savedRecord, form, selectedSlug, selectedTpl, designConfig],
  );

  const weddingEvents = useMemo(
    () => events.filter((ev) => ev.eventType === 'WEDDING'),
    [events],
  );

  const dateParts = formatSaveTheDateParts(form.weddingDate);

  const handleSelectTemplate = (tpl: {
    id: string;
    slug: SaveTheDateTemplateSlug;
    templateName: string;
    templateConfig: SaveTheDateCustomizationConfig;
  }) => {
    setSelectedSlug(tpl.slug);
    setSelectedTemplateId(tpl.id.startsWith('std-tpl-') ? null : tpl.id);
    setDesignConfig(cloneSaveTheDateConfig(tpl.templateConfig));
  };

  const persistDraft = async (override?: {
    form: SaveTheDateFormData;
    templateSlug: SaveTheDateTemplateSlug;
    templateId?: string | null;
    config: SaveTheDateCustomizationConfig;
  }): Promise<SaveTheDateRecord> => {
    const f = override?.form ?? form;
    const slug = override?.templateSlug ?? selectedSlug;
    const tplId = override?.templateId ?? selectedTemplateId;
    const cfg = override?.config ?? designConfig;

    let ensuredEventId = f.eventId || null;
    if (!savedRecord && !ensuredEventId) {
      const ordered = resolveOrderedCoupleNames({
        brideName: f.brideName,
        groomName: f.groomName,
        hostSide: f.hostSide,
        coupleNameOrder: f.coupleNameOrder,
      });
      const eventTitle =
        f.groomName.trim() || f.brideName.trim()
          ? `${ordered.combined} Wedding`
          : 'Wedding Celebration';
      const fallbackDate = f.weddingDate
        ? new Date(`${f.weddingDate}T12:00:00`).toISOString()
        : new Date(Date.now() + 30 * 86400000).toISOString();
      try {
        const createdEvent = await apiFetch<{ id: string }>('/events', {
          method: 'POST',
          body: JSON.stringify({
            eventType: 'WEDDING',
            title: eventTitle,
            hostNames: f.familyNames.trim() || `${ordered.combined} Families`,
            honoreePrimaryName: f.groomName.trim() || undefined,
            honoreeSecondaryName: f.brideName.trim() || undefined,
            defaultHostSide: f.hostSide,
            defaultCoupleNameOrder: f.coupleNameOrder,
            mainEventDate: fallbackDate,
            mainWeddingTime: f.weddingTime.trim() || undefined,
            primaryVenueName: f.venueName.trim() || undefined,
            city: f.city.trim() || undefined,
            rsvpEnabled: true,
            functions: [],
          }),
        });
        ensuredEventId = createdEvent.id;
        setActiveEventId(createdEvent.id);
        await refetchEvents();
      } catch {
        // Fallback: allow standalone draft creation if event creation is blocked (e.g. plan limit)
      }
    }

    const nextForm = ensuredEventId ? { ...f, eventId: ensuredEventId } : f;
    setForm(nextForm);
    setSelectedSlug(slug);
    if (tplId !== undefined) setSelectedTemplateId(tplId);
    setDesignConfig(cfg);

    const payload = {
      ...nextForm,
      selectedTemplateId: tplId && !tplId.startsWith('std-tpl-') ? tplId : undefined,
      selectedTemplateSlug: slug,
      customizationConfig: cfg,
    };

    const result = savedRecord
      ? await saveTheDateApi.update(savedRecord.id, payload)
      : await saveTheDateApi.create(payload);

    setSavedRecord(result);
    await queryClient.invalidateQueries({ queryKey: ['save-the-date-list'] });
    await refetchEvents();
    return result;
  };

  const handleSaveDraft = async (override?: {
    form: SaveTheDateFormData;
    templateSlug: SaveTheDateTemplateSlug;
    templateId?: string | null;
    config: SaveTheDateCustomizationConfig;
  }) => {
    setError(null);
    setSaving(true);
    try {
      return await persistDraft(override);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save draft';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (override?: {
    form: SaveTheDateFormData;
    templateSlug: SaveTheDateTemplateSlug;
    templateId?: string | null;
    config: SaveTheDateCustomizationConfig;
  }) => {
    setError(null);
    setPublishing(true);
    try {
      const current = await persistDraft(override);
      const published = await saveTheDateApi.publish(current.id);
      setSavedRecord(published);
      await queryClient.invalidateQueries({ queryKey: ['save-the-date-list'] });
      setStep(5);
      return published;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to publish card';
      setError(msg);
      throw err;
    } finally {
      setPublishing(false);
    }
  };

  if (loadingFlag) {
    return (
      <Card className="p-8 text-center text-sm text-ink-600">
        Loading Save the Date creator...
      </Card>
    );
  }

  if (!enabled) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <h1 className="font-serif text-2xl font-semibold text-maroon-900">
          Save the Date is Currently Disabled
        </h1>
        <p className="mt-2 text-sm text-ink-600">
          Enable <code>SAVE_THE_DATE_ENABLED=true</code> on the backend API to access the new Save the Date creation workflow.
        </p>
        <Link
          href="/dashboard/events/new"
          className="mt-5 inline-flex min-h-[42px] items-center rounded-xl bg-maroon-800 px-5 text-sm font-medium text-white"
        >
          Go to Wedding Wizard
        </Link>
      </Card>
    );
  }

  return (
    <div className={`mx-auto space-y-6 ${step === 3 ? 'max-w-[1400px]' : 'max-w-5xl'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
            Save the Date · Step {step} of 5
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
            Create Save the Date
          </h1>
        </div>
        <Link
          href="/dashboard/save-the-date"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon-800 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All Save the Date Cards
        </Link>
      </div>

      {/* Independent Stepper */}
      <nav aria-label="Save the Date progress">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {STEPS.map((label, idx) => {
            const num = idx + 1;
            const current = step === num;
            const done = step > num;
            return (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => setStep(num)}
                  aria-current={current ? 'step' : undefined}
                  className={`w-full rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                    current
                      ? 'border-maroon-800 bg-maroon-800 text-white'
                      : done
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : 'border-ivory-300 bg-white text-ink-600 hover:bg-ivory-50'
                  }`}
                >
                  {num}. {label}
                </button>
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

      {step === 1 && (
        <Card className="p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              Basic Details
            </h2>
            <p className="mt-1 text-xs text-ink-600">
              Everything is optional while drafting. To publish, provide at least one name and a wedding date.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Groom's Full Name"
              placeholder="e.g., Aarav Sharma"
              value={form.groomName}
              onChange={(e) => setForm((p) => ({ ...p, groomName: e.target.value }))}
            />
            <Input
              label="Bride's Full Name"
              placeholder="e.g., Meera Kapoor"
              value={form.brideName}
              onChange={(e) => setForm((p) => ({ ...p, brideName: e.target.value }))}
            />
            <div className="sm:col-span-2 grid gap-3 rounded-xl border border-ivory-200 bg-ivory-50 p-4 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-maroon-900">
                  Who is sending this invitation?
                </span>
                <select
                  aria-label="Who is sending this invitation?"
                  value={form.hostSide}
                  onChange={(e) => {
                    const nextSide = e.target.value as InvitationHostSide;
                    setForm((p) => ({
                      ...p,
                      hostSide: nextSide,
                      coupleNameOrder: resolveEffectiveCoupleNameOrder({
                        hostSide: nextSide,
                        coupleNameOrder: p.coupleNameOrder,
                      }),
                    }));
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
                      brideName: form.brideName || 'Bride',
                      groomName: form.groomName || 'Groom',
                      hostSide: form.hostSide,
                      coupleNameOrder: form.coupleNameOrder,
                    }).combined}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      hostSide:
                        p.hostSide === 'BRIDE_FAMILY' || p.hostSide === 'GROOM_FAMILY'
                          ? 'CUSTOM'
                          : p.hostSide,
                      coupleNameOrder: toggleCoupleNameOrder(p.coupleNameOrder),
                    }))
                  }
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" /> Swap Names
                </Button>
              </div>
            </div>
            <div className="sm:col-span-2">
              <Input
                label="Introductory Message (optional)"
                placeholder="Together with their families"
                value={form.introMessage}
                onChange={(e) => setForm((p) => ({ ...p, introMessage: e.target.value }))}
              />
            </div>
            <Input
              label="Wedding Date"
              type="date"
              value={form.weddingDate}
              onChange={(e) => setForm((p) => ({ ...p, weddingDate: e.target.value }))}
            />
            <Input
              label="Event Time (optional)"
              placeholder="e.g., 6:30 PM onwards"
              value={form.weddingTime}
              onChange={(e) => setForm((p) => ({ ...p, weddingTime: e.target.value }))}
            />
            {dateParts && (
              <div className="sm:col-span-2 rounded-xl border border-gold-300/70 bg-ivory-100 px-4 py-2.5 text-xs font-medium text-maroon-900">
                <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-gold-600" />
                Day &amp; Month calculated automatically: <strong>{dateParts.fullDisplay}</strong>
              </div>
            )}
            <label className="sm:col-span-2 flex items-center gap-2 text-xs text-ink-700">
              <input
                type="checkbox"
                checked={form.showTime}
                onChange={(e) => setForm((p) => ({ ...p, showTime: e.target.checked }))}
                className="h-4 w-4 accent-maroon-800"
              />
              Display event time on the Save the Date card
            </label>

            <Input
              label="Venue Name"
              placeholder="e.g., Rambagh Palace Lawns"
              value={form.venueName}
              onChange={(e) => setForm((p) => ({ ...p, venueName: e.target.value }))}
            />
            <Input
              label="Address"
              placeholder="Street / Landmark"
              value={form.venueAddress}
              onChange={(e) => setForm((p) => ({ ...p, venueAddress: e.target.value }))}
            />
            <Input
              label="City"
              placeholder="Jaipur"
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="State"
                placeholder="Rajasthan"
                value={form.state}
                onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
              />
              <Input
                label="PIN Code (optional)"
                placeholder="302005"
                value={form.pinCode}
                onChange={(e) => setForm((p) => ({ ...p, pinCode: e.target.value }))}
              />
            </div>

            <div className="sm:col-span-2">
              <Textarea
                label="Announcement Message"
                rows={3}
                value={form.message}
                onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              />
            </div>
            <Input
              label="Family Names (optional)"
              placeholder="With love, Sharma & Kapoor Families"
              value={form.familyNames}
              onChange={(e) => setForm((p) => ({ ...p, familyNames: e.target.value }))}
            />
            <Input
              label="Contact Details (optional)"
              placeholder="+91 98765 43210"
              value={form.contactDetails}
              onChange={(e) => setForm((p) => ({ ...p, contactDetails: e.target.value }))}
            />

            {weddingEvents.length > 0 && (
              <label className="sm:col-span-2 block space-y-1">
                <span className="text-xs font-medium text-ink-700">
                  Optional: Link to an existing Wedding Event (read-only link; never alters the invitation)
                </span>
                <select
                  value={form.eventId || ''}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, eventId: e.target.value || null }))
                  }
                  className="h-11 w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm text-ink-900"
                >
                  <option value="">Standalone (not linked)</option>
                  {weddingEvents.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="sm:col-span-2 rounded-xl border border-ivory-200 bg-ivory-50 p-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-maroon-900">
                  Optional Early RSVP on Save the Date
                </p>
                <p className="text-[11px] text-ink-600">
                  Collect preliminary headcounts now (kept separate from formal wedding RSVPs).
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-maroon-900">
                <input
                  type="checkbox"
                  checked={form.rsvpEnabled}
                  onChange={(e) => setForm((p) => ({ ...p, rsvpEnabled: e.target.checked }))}
                  className="h-4 w-4 accent-maroon-800"
                />
                Enable Early RSVP
              </label>
            </div>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card className="p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              Select Your Template
            </h2>
            <p className="mt-1 text-xs text-ink-600">
              All 8 templates preview live with your entered names and date. Switch anytime without losing your details.
            </p>
          </div>
          <SaveTheDateTemplateGallery
            templates={templates}
            selectedSlug={selectedSlug}
            onSelect={handleSelectTemplate}
            formData={form}
          />
        </Card>
      )}

      {step === 3 && (
        <SaveTheDateDesigner
          templates={templates}
          initialForm={form}
          initialTemplateSlug={selectedSlug}
          initialTemplateId={selectedTemplateId}
          initialConfig={designConfig}
          record={savedRecord}
          onSaveDraft={handleSaveDraft}
          onPublish={handlePublish}
          saving={saving}
          publishing={publishing}
        />
      )}

      {step === 4 && (
        <Card className="p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              Preview &amp; Share Save the Date
            </h2>
            <p className="mt-1 text-xs text-ink-600">
              Preview desktop, mobile, or exact guest view, save your draft to download PNG/JPEG/PDF, and publish to share.
            </p>
          </div>
          <SaveTheDatePreview
            data={form}
            config={designConfig}
            shareUrl={savedRecord?.publishedUrl}
            isSaved={Boolean(savedRecord?.id)}
            isPublished={savedRecord?.status === 'PUBLISHED'}
            showShareActions={Boolean(savedRecord?.publishedUrl)}
            fileNameBase={[form.groomName, form.brideName].filter(Boolean).join('-').toLowerCase() || 'save-the-date'}
            canDownload={canDownload}
            downloadLockedReason="Upgrade your plan to download cards using Premium templates."
            guestPreviewCard={guestPreviewCard}
            onEditDesign={() => setStep(3)}
            onSaveDraft={async () => {
              await handleSaveDraft();
            }}
            onPublish={async () => {
              await handlePublish();
            }}
            saving={saving}
            publishing={publishing}
          />
        </Card>
      )}

      {step === 5 && (
        <Card className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-maroon-900">
                {savedRecord?.status === 'PUBLISHED'
                  ? 'Your Save the Date is Live!'
                  : 'Review & Publish'}
              </h2>
              <p className="mt-1 text-sm text-ink-600">
                {savedRecord?.status === 'PUBLISHED'
                  ? 'Share your invitation link with family and friends via WhatsApp, copy link, or download high-resolution copies.'
                  : 'Save as a draft to unlock PNG/JPEG/PDF downloads, or publish to generate a shareable guest link.'}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${
                savedRecord?.status === 'PUBLISHED'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-ivory-200 text-ink-700'
              }`}
            >
              {savedRecord?.status || 'DRAFT'}
            </span>
          </div>

          <dl className="grid gap-3 rounded-2xl border border-ivory-200 bg-ivory-50 p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-ink-500">Couple</dt>
              <dd className="font-semibold text-maroon-900">
                {form.groomName || form.brideName
                  ? resolveOrderedCoupleNames({
                      brideName: form.brideName,
                      groomName: form.groomName,
                      hostSide: form.hostSide,
                      coupleNameOrder: form.coupleNameOrder,
                    }).combined
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-500">Wedding Date</dt>
              <dd className="font-semibold text-maroon-900">
                {dateParts ? dateParts.fullDisplay : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-500">Venue</dt>
              <dd className="font-semibold text-maroon-900">
                {[form.venueName, form.city, form.state].filter(Boolean).join(', ') || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-500">Template</dt>
              <dd className="font-semibold text-maroon-900">{selectedSlug}</dd>
            </div>
          </dl>

          {savedRecord?.status === 'PUBLISHED' && savedRecord.publishedUrl ? (
            <SaveTheDatePreview
              data={form}
              config={designConfig}
              shareUrl={savedRecord.publishedUrl}
              isSaved={true}
              isPublished={true}
              showShareActions
              fileNameBase={[form.groomName, form.brideName].filter(Boolean).join('-').toLowerCase() || 'save-the-date'}
              canDownload={canDownload}
              downloadLockedReason="Upgrade your plan to download cards using Premium templates."
              guestPreviewCard={guestPreviewCard}
              onEditDesign={() => setStep(3)}
            />
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" onClick={() => handleSaveDraft()} disabled={saving}>
                <Check className="h-4 w-4" />
                {saving ? 'Saving Draft...' : 'Save as Draft'}
              </Button>
              <Button onClick={() => handlePublish()} disabled={publishing}>
                <Globe className="h-4 w-4" />
                {publishing ? 'Publishing...' : 'Publish Save the Date'}
              </Button>
            </div>
          )}

          {savedRecord && (
            <div className="flex items-center gap-3 border-t border-ivory-200 pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/dashboard/save-the-date/${savedRecord.id}`)}
              >
                Open in Designer
              </Button>
              <Link
                href="/dashboard/save-the-date"
                className="text-xs font-semibold text-maroon-800 hover:underline"
              >
                Go to Save the Date Library
              </Link>
            </div>
          )}
        </Card>
      )}

      {/* Wizard Nav Footer */}
      {step !== 3 && (
        <div className="flex items-center justify-between border-t border-ivory-300 pt-4">
          <Button
            variant="outline"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            <ArrowLeft className="h-4 w-4" /> Previous
          </Button>
          {step < 5 ? (
            <Button onClick={() => setStep((s) => Math.min(5, s + 1))}>
              Next Step <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/save-the-date')}
            >
              Done
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
