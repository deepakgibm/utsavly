'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  cloneSaveTheDateConfig,
  getDefaultSaveTheDateCustomization,
  resolveOrderedCoupleNames,
  SAVE_THE_DATE_TEMPLATES,
  type SaveTheDateCustomizationConfig,
  type SaveTheDateTemplateSlug,
} from '@utsavly/shared';
import {
  Eye,
  Globe,
  LayoutGrid,
  Redo2,
  RotateCcw,
  Save,
  Share2,
  Undo2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui';
import { useSaveTheDateHistory } from '../hooks/useSaveTheDateHistory';
import type {
  PublicSaveTheDatePayload,
  SaveTheDateFormData,
  SaveTheDateRecord,
  SaveTheDateTemplateItem,
} from '../types';
import { SaveTheDateCanvas } from './SaveTheDateCanvas';
import { SaveTheDatePreview } from './SaveTheDatePreview';
import { SaveTheDatePropertyPanel } from './SaveTheDatePropertyPanel';
import { SaveTheDateTemplateGallery } from './SaveTheDateTemplateGallery';

interface SaveTheDateDesignerProps {
  templates?: SaveTheDateTemplateItem[];
  initialForm: SaveTheDateFormData;
  initialTemplateSlug: SaveTheDateTemplateSlug;
  initialTemplateId?: string | null;
  initialConfig: SaveTheDateCustomizationConfig;
  record?: SaveTheDateRecord | null;
  onSaveDraft: (payload: {
    form: SaveTheDateFormData;
    templateSlug: SaveTheDateTemplateSlug;
    templateId?: string | null;
    config: SaveTheDateCustomizationConfig;
  }) => Promise<SaveTheDateRecord | void>;
  onPublish?: (payload: {
    form: SaveTheDateFormData;
    templateSlug: SaveTheDateTemplateSlug;
    templateId?: string | null;
    config: SaveTheDateCustomizationConfig;
  }) => Promise<SaveTheDateRecord | void>;
  onAutosave?: (payload: {
    form: SaveTheDateFormData;
    templateSlug: SaveTheDateTemplateSlug;
    templateId?: string | null;
    config: SaveTheDateCustomizationConfig;
  }) => Promise<SaveTheDateRecord | void>;
  saving?: boolean;
  publishing?: boolean;
  compactMode?: boolean;
  allowPremiumTemplates?: boolean;
  initialShowTemplateDrawer?: boolean;
}

export function SaveTheDateDesigner({
  templates,
  initialForm,
  initialTemplateSlug,
  initialTemplateId,
  initialConfig,
  record,
  onSaveDraft,
  onPublish,
  onAutosave,
  saving = false,
  publishing = false,
  allowPremiumTemplates = true,
  initialShowTemplateDrawer = false,
}: SaveTheDateDesignerProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [form, setForm] = useState<SaveTheDateFormData>(initialForm);
  const [templateSlug, setTemplateSlug] = useState<SaveTheDateTemplateSlug>(initialTemplateSlug);
  const [templateId, setTemplateId] = useState<string | null | undefined>(initialTemplateId);
  const [showTemplateDrawer, setShowTemplateDrawer] = useState(initialShowTemplateDrawer);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [autosaving, setAutosaving] = useState(false);
  const [lastAutosavedLabel, setLastAutosavedLabel] = useState<string | null>(null);
  const mountedRef = useRef(false);

  const history = useSaveTheDateHistory<SaveTheDateCustomizationConfig>(initialConfig);

  useEffect(() => {
    if (!onAutosave || !record?.id) return;
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setAutosaving(true);
        await onAutosave({
          form,
          templateSlug,
          templateId,
          config: history.state,
        });
        setLastAutosavedLabel(
          `Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        );
      } catch {
        // silent fallback — explicit Save Draft remains available
      } finally {
        setAutosaving(false);
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [form, templateSlug, templateId, history.state, onAutosave, record?.id]);

  const activeTemplateName = useMemo(() => {
    const fromDb = templates?.find((t) => t.slug === templateSlug)?.templateName;
    if (fromDb) return fromDb;
    return SAVE_THE_DATE_TEMPLATES.find((t) => t.slug === templateSlug)?.templateName || 'Floral Romance';
  }, [templates, templateSlug]);

  const handlePatchForm = (patch: Partial<SaveTheDateFormData>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const handleSwitchTemplate = (tpl: {
    id: string;
    slug: SaveTheDateTemplateSlug;
    templateName: string;
    templateConfig: SaveTheDateCustomizationConfig;
  }) => {
    setTemplateSlug(tpl.slug);
    setTemplateId(tpl.id);
    // Preserve all entered couple/date/venue details; switch only visual customization
    history.set(cloneSaveTheDateConfig(tpl.templateConfig));
    setShowTemplateDrawer(false);
    setStatusMessage(`Switched template to "${tpl.templateName}" — your details were preserved.`);
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleReset = () => {
    const fresh =
      templates?.find((t) => t.slug === templateSlug)?.templateConfig ||
      getDefaultSaveTheDateCustomization(templateSlug);
    history.set(cloneSaveTheDateConfig(fresh));
    setStatusMessage('Reset styling back to template defaults.');
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleSave = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onSaveDraft({
        form,
        templateSlug,
        templateId,
        config: history.state,
      });
      setStatusMessage('Draft saved successfully.');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to save draft.');
    }
  };

  const handlePublishClick = async () => {
    if (!onPublish) return;
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onPublish({
        form,
        templateSlug,
        templateId,
        config: history.state,
      });
      setStatusMessage('Save the Date card is now live!');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to publish card.');
    }
  };

  const renderData = {
    groomName: form.groomName,
    brideName: form.brideName,
    hostSide: form.hostSide,
    coupleNameOrder: form.coupleNameOrder,
    introMessage: form.introMessage,
    weddingDate: form.weddingDate,
    weddingTime: form.weddingTime,
    showTime: form.showTime,
    venueName: form.venueName,
    venueAddress: form.venueAddress,
    city: form.city,
    state: form.state,
    pinCode: form.pinCode,
    message: form.message,
    familyNames: form.familyNames,
    contactDetails: form.contactDetails,
    backgroundMusicUrl: form.backgroundMusicUrl,
  };

  const handleMoveElement = (id: string, x: number, y: number) => {
    history.set((prev) => ({
      ...prev,
      decorations: {
        ...prev.decorations,
        elements: prev.decorations.elements.map((el) =>
          el.id === id ? { ...el, x, y } : el,
        ),
      },
    }));
  };

  const handleMoveCustomText = (id: string, x: number, y: number) => {
    history.set((prev) => ({
      ...prev,
      customTexts: (prev.customTexts || []).map((t) => (t.id === id ? { ...t, x, y } : t)),
    }));
  };

  const fileSlug =
    [form.groomName, form.brideName]
      .filter(Boolean)
      .join('-')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-') || 'save-the-date';

  return (
    <div className="min-w-0 space-y-4">
      {/* Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-300 bg-white px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowTemplateDrawer((v) => !v)}
          >
            <LayoutGrid className="h-4 w-4" />
            Template: <span className="font-semibold text-maroon-900">{activeTemplateName}</span>
          </Button>
          <div className="flex items-center gap-1 rounded-xl border border-ivory-300 bg-ivory-50 p-0.5">
            <button
              type="button"
              onClick={history.undo}
              disabled={!history.canUndo}
              aria-label="Undo"
              title="Undo"
              className="rounded-lg p-1.5 text-ink-700 transition hover:bg-white disabled:opacity-40"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={history.redo}
              disabled={!history.canRedo}
              aria-label="Redo"
              title="Redo"
              className="rounded-lg p-1.5 text-ink-700 transition hover:bg-white disabled:opacity-40"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>
          <Button variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(autosaving || lastAutosavedLabel) && (
            <span className="text-[11px] font-medium text-ink-500">
              {autosaving ? 'Autosaving...' : lastAutosavedLabel}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={() => setShowPreviewModal(true)}>
            <Eye className="h-4 w-4" /> Preview &amp; Export
          </Button>
          {record?.id && (
            <Link
              href={`/dashboard/save-the-date/${record.id}/share`}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-gold-300 bg-white px-3 text-xs font-semibold text-maroon-900 hover:bg-ivory-50"
            >
              <Share2 className="h-3.5 w-3.5 text-gold-700" /> Guests &amp; Share
            </Link>
          )}
          <Button variant="outline" size="sm" onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Draft'}
          </Button>
          {onPublish && (
            <Button size="sm" onClick={handlePublishClick} disabled={publishing}>
              <Globe className="h-4 w-4" />
              {publishing
                ? 'Publishing...'
                : record?.status === 'PUBLISHED'
                  ? 'Update Published'
                  : 'Publish Card'}
            </Button>
          )}
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
        >
          {errorMessage}
        </div>
      )}

      {/* Template Switcher Drawer */}
      {showTemplateDrawer && (
        <div className="rounded-2xl border border-gold-300 bg-white p-4 shadow-soft">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-serif text-lg font-semibold text-maroon-900">
                Switch Save the Date Template
              </h3>
              <p className="text-xs text-ink-600">
                Your couple names, wedding date, venue, and message will stay intact.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTemplateDrawer(false)}
              aria-label="Close template switcher"
              className="rounded-lg p-1.5 text-ink-500 hover:bg-ivory-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <SaveTheDateTemplateGallery
            templates={templates}
            selectedSlug={templateSlug}
            onSelect={handleSwitchTemplate}
            formData={form}
            compact
            allowPremiumTemplates={allowPremiumTemplates}
          />
        </div>
      )}

      {/* Independent Designer Workspace */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-[380px_1fr] lg:h-[720px]">
        <div className="min-w-0 min-h-[520px] lg:h-full">
          <SaveTheDatePropertyPanel
            formData={form}
            onChangeForm={handlePatchForm}
            config={history.state}
            onChangeConfig={(updater) => history.set((prev) => updater(prev))}
          />
        </div>

        <div className="min-w-0 min-h-[520px] lg:h-full">
          <SaveTheDateCanvas
            data={renderData}
            config={history.state}
            cardRef={cardRef}
            qrUrl={record?.publishedUrl}
            editable
            onMoveElement={handleMoveElement}
            onMoveCustomText={handleMoveCustomText}
          />
        </div>
      </div>

      {/* Preview & Export Modal */}
      {showPreviewModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Save the Date Preview and Export"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-ivory-50 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold text-maroon-900">
                Preview &amp; Download Card
              </h3>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                aria-label="Close preview"
                className="rounded-full p-2 text-ink-700 hover:bg-ivory-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SaveTheDatePreview
              data={renderData}
              config={history.state}
              shareUrl={record?.publishedUrl}
              isSaved={Boolean(record?.id)}
              isPublished={record?.status === 'PUBLISHED'}
              showShareActions={record?.status === 'PUBLISHED'}
              fileNameBase={`${fileSlug}-save-the-date`}
              canDownload={
                !templates?.find((t) => t.slug === templateSlug)?.isPremium || allowPremiumTemplates
              }
              downloadLockedReason="Upgrade your plan to download cards using Premium templates."
              onEditDesign={() => setShowPreviewModal(false)}
              onSaveDraft={handleSave}
              onPublish={onPublish ? handlePublishClick : undefined}
              saving={saving}
              publishing={publishing}
              guestPreviewCard={
                {
                  id: record?.id || 'draft-preview',
                  slug: record?.slug || null,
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
                  selectedTemplateSlug: templateSlug,
                  selectedTemplateName: activeTemplateName,
                  customizationConfig: history.state,
                  publishedUrl: record?.publishedUrl || null,
                  publishedAt: record?.publishedAt || null,
                } satisfies PublicSaveTheDatePayload
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
