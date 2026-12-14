'use client';

import React, { useState } from 'react';
import {
  CelebrationsBgStyle,
  CoupleHandsMediaType,
  CoupleNameFormat,
  EventGuestExperienceConfig,
  EventGuestSectionsConfig,
  EventRsvpConfig,
  getDefaultGuestExperienceConfig,
  HostDisplayType,
  TravelCollectionMode,
  TravelMode,
} from '@utsavly/shared';
import {
  BedDouble,
  ClipboardCheck,
  Eye,
  Image as ImageIcon,
  LayoutList,
  Plane,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';

function ToggleRow({
  id,
  label,
  description,
  checked,
  disabled = false,
  onChange,
}: {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      className={`flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
        disabled
          ? 'cursor-not-allowed border-ivory-200 bg-ivory-100/60 opacity-60'
          : checked
            ? 'border-maroon-800/30 bg-maroon-50/40'
            : 'border-ivory-200 bg-white hover:bg-ivory-50'
      }`}
    >
      <div className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-ink-900">{label}</span>
        {description && (
          <span className="block text-xs text-ink-600">{description}</span>
        )}
      </div>
      <div className="relative inline-flex shrink-0 items-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="h-5 w-5 rounded accent-maroon-800"
        />
      </div>
    </label>
  );
}

const SECTION_ITEMS: Array<{
  key: keyof Pick<
    EventGuestSectionsConfig,
    | 'showPersonalizedWelcome'
    | 'showGaneshBlessing'
    | 'showCoupleHandsAnimation'
    | 'showEnvelopeAnimation'
    | 'showMainCover'
    | 'showCountdown'
    | 'showFamilyDetails'
    | 'showFunctions'
    | 'showVenue'
    | 'showDressCode'
    | 'showTravel'
    | 'showHospitality'
    | 'showAccommodation'
    | 'showPickupDrop'
    | 'showGifts'
    | 'showCoupleStory'
    | 'showGallery'
    | 'showContactInformation'
  >;
  label: string;
  hint?: string;
}> = [
  { key: 'showPersonalizedWelcome', label: 'Personalized Welcome', hint: 'Displays "Dear Household Name" greeting' },
  { key: 'showGaneshBlessing', label: 'Ganesh Blessing', hint: 'Sacred Lord Ganesh artwork & invocation' },
  { key: 'showCoupleHandsAnimation', label: 'Couple Hands Visual', hint: 'Photorealistic wedding hands photo/video between message & envelope' },
  { key: 'showEnvelopeAnimation', label: 'Interactive Envelope', hint: 'Tap-to-open envelope intro before main cover' },
  { key: 'showMainCover', label: 'Main Wedding Cover', hint: 'Full-screen cover image, names, and date' },
  { key: 'showCountdown', label: 'Event Countdown', hint: 'Live countdown timer to celebration start' },
  { key: 'showFamilyDetails', label: 'Family Details', hint: 'Family names & hosts blessing line' },
  { key: 'showFunctions', label: 'Wedding Functions', hint: 'Ceremonies timeline & schedule cards' },
  { key: 'showVenue', label: 'Venue Information', hint: 'Venue addresses, landmarks & Google Maps links' },
  { key: 'showDressCode', label: 'Dress Code', hint: 'Outfit attire guidance per celebration' },
  { key: 'showTravel', label: 'Travel Information', hint: 'Travel overview & arrival notes card' },
  { key: 'showHospitality', label: 'Hospitality Information', hint: 'Guest welcome desk & hospitality notes' },
  { key: 'showAccommodation', label: 'Accommodation Details', hint: 'Stay highlights for outstation guests' },
  { key: 'showPickupDrop', label: 'Pickup & Drop Information', hint: 'Airport & station shuttle guidance' },
  { key: 'showGifts', label: 'Gift Wishlist', hint: 'Curated wishlist & blessing items' },
  { key: 'showCoupleStory', label: 'Couple Story', hint: 'Event / couple narrative story block' },
  { key: 'showGallery', label: 'Photo Gallery', hint: 'Memories & engagement photo showcase' },
  { key: 'showContactInformation', label: 'Contact Information', hint: 'Guest helpline phone & email in footer' },
];

type BooleanRsvpKey = {
  [K in keyof EventRsvpConfig]: EventRsvpConfig[K] extends boolean ? K : never;
}[keyof EventRsvpConfig];

const TRANSPORT_MODE_OPTIONS: Array<{ mode: TravelMode; label: string }> = [
  { mode: 'FLIGHT', label: 'Flight' },
  { mode: 'TRAIN', label: 'Train' },
  { mode: 'BUS', label: 'Bus' },
  { mode: 'CAR', label: 'Personal Car' },
  { mode: 'OTHER', label: 'Other' },
];

const TRAVEL_SUB_ITEMS: Array<{
  key: BooleanRsvpKey;
  label: string;
}> = [
  { key: 'collectArrivalDate', label: '1. Collect Expected Arrival Date' },
  { key: 'collectArrivalTime', label: '2. Collect Approximate Arrival Time' },
  { key: 'collectTransportMode', label: '3. Collect Mode of Transport' },
  { key: 'collectFlightDetails', label: '4. Collect Flight Details' },
  { key: 'collectTrainDetails', label: '5. Collect Train Details' },
  { key: 'collectBusDetails', label: '6. Collect Bus Details' },
  { key: 'collectVehicleDetails', label: '7. Collect Vehicle / Car Details' },
  { key: 'collectAdditionalTravelDetails', label: '8. Collect Additional Travel Details & Other Note' },
  { key: 'allowMultipleTravelGroups', label: '9. Allow Multiple Travel Groups per Household' },
  { key: 'collectGroupName', label: '10. Collect Travel Group Name / Members' },
  { key: 'collectTravellerCount', label: '11. Collect Separate Number of Travellers' },
  { key: 'collectDepartureDate', label: '12. Collect Expected Departure Date' },
  { key: 'collectDepartureTime', label: '13. Collect Expected Departure Time' },
];

const HOSPITALITY_SUB_ITEMS: Array<{
  key: keyof EventRsvpConfig;
  label: string;
}> = [
  { key: 'collectAccommodation', label: '1. Ask if Accommodation is Needed' },
  { key: 'collectCheckInDate', label: '2. Ask Hotel Check-In Date' },
  { key: 'collectCheckOutDate', label: '3. Ask Hotel Check-Out Date' },
  { key: 'collectPickupRequired', label: '4. Ask if Pickup is Required' },
  { key: 'collectDropRequired', label: '5. Ask if Return Drop is Required' },
  { key: 'collectPickupLocation', label: '6. Ask Preferred Pickup Location / Station / Airport' },
  { key: 'collectHospitalityNotes', label: '7. Collect Hospitality & Room Notes' },
  { key: 'collectSpecialRequests', label: '8. Collect Special Arrangements / Accessibility Requests' },
];

export function GuestExperienceConfigPanel({
  eventId,
  eventType,
  config,
  onChange,
  onOpenPreview,
  rsvpEnabled,
  onToggleRsvpEnabled,
  maybeResponseEnabled,
  onToggleMaybeResponse,
}: {
  eventId?: string;
  eventType?: string | null;
  config: EventGuestExperienceConfig;
  onChange: (next: EventGuestExperienceConfig) => void;
  onOpenPreview?: () => void;
  rsvpEnabled?: boolean;
  onToggleRsvpEnabled?: (val: boolean) => void;
  maybeResponseEnabled?: boolean;
  onToggleMaybeResponse?: (val: boolean) => void;
}) {
  const [celebUploading, setCelebUploading] = useState(false);
  const [celebUploadError, setCelebUploadError] = useState<string | null>(null);
  const [handsUploading, setHandsUploading] = useState(false);
  const [handsUploadError, setHandsUploadError] = useState<string | null>(null);

  const handleUploadHandsMedia = async (file: File) => {
    setHandsUploadError(null);
    const isVideo = ['video/mp4', 'video/webm'].includes(file.type);
    const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
    if (!isVideo && !isImage) {
      setHandsUploadError('Please upload JPG, PNG, WebP image or MP4/WebM clip.');
      return;
    }
    const maxBytes = isVideo ? 15 * 1024 * 1024 : 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setHandsUploadError(isVideo ? 'Video clip must be 15 MB or smaller.' : 'Image must be 5 MB or smaller.');
      return;
    }
    setHandsUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (eventId) fd.append('eventId', eventId);
      fd.append('purpose', 'couple-hands');
      const res = await apiFetch<{ publicUrl: string }>('/media/upload', {
        method: 'POST',
        isFormData: true,
        body: fd,
      });
      onChange({
        ...config,
        sections: {
          ...config.sections,
          showCoupleHandsAnimation: true,
          coupleHandsMediaType: isVideo ? 'video' : 'image',
          coupleHandsMediaUrl: res.publicUrl,
        },
      });
    } catch (err) {
      setHandsUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setHandsUploading(false);
    }
  };

  const handleUploadCelebrationBg = async (file: File) => {
    setCelebUploadError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setCelebUploadError('Please upload JPG, PNG, or WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setCelebUploadError('Maximum image size is 5 MB.');
      return;
    }
    setCelebUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (eventId) fd.append('eventId', eventId);
      fd.append('purpose', 'celebrations-bg');
      const res = await apiFetch<{ publicUrl: string }>('/media/upload', {
        method: 'POST',
        isFormData: true,
        body: fd,
      });
      onChange({
        ...config,
        sections: {
          ...config.sections,
          celebrationsBgStyle: 'custom',
          celebrationsBgImageUrl: res.publicUrl,
        },
      });
    } catch (err) {
      setCelebUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setCelebUploading(false);
    }
  };
  const updateSection = <K extends keyof EventGuestSectionsConfig>(
    key: K,
    val: EventGuestSectionsConfig[K],
  ) => {
    const nextSections = { ...config.sections, [key]: val };
    // Keep collection masters synchronized if guest view toggles are turned off or on thoughtfully
    const nextRsvp = { ...config.rsvp };
    if (key === 'showTravel' && val === true) {
      nextRsvp.collectTravelInfo = true;
    }
    if ((key === 'showAccommodation' || key === 'showPickupDrop' || key === 'showHospitality') && val === true) {
      nextRsvp.collectHospitality = true;
    }
    onChange({ sections: nextSections, rsvp: nextRsvp });
  };

  const updateRsvp = <K extends keyof EventRsvpConfig>(
    key: K,
    val: EventRsvpConfig[K],
  ) => {
    const nextRsvp = { ...config.rsvp, [key]: val };
    const nextSections = { ...config.sections };
    if (key === 'collectTravelInfo' && val === false) {
      nextSections.showTravel = false;
    }
    if (key === 'collectHospitality' && val === false) {
      nextSections.showAccommodation = false;
      nextSections.showPickupDrop = false;
    }
    onChange({ sections: nextSections, rsvp: nextRsvp });
  };

  const handleResetDefaults = () => {
    onChange(getDefaultGuestExperienceConfig(eventType));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory-300 bg-ivory-50 p-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-maroon-900">
            Guest Experience Configuration
          </h2>
          <p className="mt-0.5 text-sm text-ink-700">
            Control every section, navigation link, and RSVP question shown to guests. Disabled features are omitted from both the guest invitation and RSVP API.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" onClick={handleResetDefaults}>
            <RotateCcw className="h-4 w-4" /> Reset Defaults
          </Button>
          {onOpenPreview && (
            <Button type="button" onClick={onOpenPreview}>
              <Eye className="h-4 w-4" /> Preview as Guest
            </Button>
          )}
        </div>
      </div>

      {/* Category A: Invitation Sections */}
      <div className="rounded-2xl border border-ivory-300 bg-white p-5">
        <div className="flex items-center gap-2 border-b border-ivory-200 pb-3">
          <LayoutList className="h-5 w-5 text-maroon-800" />
          <div>
            <h3 className="font-serif text-xl font-semibold text-maroon-900">
              A. Invitation Sections
            </h3>
            <p className="text-xs text-ink-600">
              Disabled sections will not render anywhere in the invitation or top navigation menu.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {SECTION_ITEMS.map((item) => (
            <ToggleRow
              key={item.key}
              id={`sec-${item.key}`}
              label={item.label}
              description={item.hint}
              checked={Boolean(config.sections[item.key])}
              onChange={(val) => updateSection(item.key, val)}
            />
          ))}
        </div>

        <div className="mt-5 grid gap-4 border-t border-ivory-200 pt-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sec-coupleNameFormat" className="text-sm font-medium text-ink-900">
              Couple Name Display Format (Envelope)
            </label>
            <select
              id="sec-coupleNameFormat"
              value={config.sections.coupleNameFormat}
              onChange={(e) =>
                updateSection('coupleNameFormat', e.target.value as CoupleNameFormat)
              }
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
            >
              <option value="and">Partner 1 and Partner 2 (Default)</option>
              <option value="ampersand">Partner 1 &amp; Partner 2</option>
              <option value="weds">Partner 1 weds Partner 2</option>
              <option value="custom">Custom text / separator</option>
            </select>
            {config.sections.coupleNameFormat === 'custom' && (
              <div className="mt-2">
                <Input
                  label="Custom connector or couple text"
                  value={config.sections.customCoupleSeparator}
                  onChange={(e) => updateSection('customCoupleSeparator', e.target.value)}
                  placeholder="e.g., marries OR Yash & Anjali Kapoor"
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <ToggleRow
              id="sec-showEnvelopeFamilyName"
              label="Show Family / Household Name on Envelope"
              description="Off by default. Enable to show an explicit custom or invited household name."
              checked={Boolean(config.sections.showEnvelopeFamilyName)}
              onChange={(val) => updateSection('showEnvelopeFamilyName', val)}
            />
            {config.sections.showEnvelopeFamilyName && (
              <Input
                label="Optional custom family display text"
                value={config.sections.envelopeFamilyNameText}
                onChange={(e) => updateSection('envelopeFamilyNameText', e.target.value)}
                placeholder="Leave blank to use invited household name"
              />
            )}
          </div>
        </div>

        {/* Couple Hands Visual Configuration */}
        <div className="mt-5 space-y-3 rounded-xl border border-ivory-200 bg-ivory-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-sm font-semibold text-ink-900">
                Couple Hands Visual (Envelope Screen)
              </span>
              <p className="text-xs text-ink-600">
                Uses editorial wedding hands photography by default, or upload a custom photo or short muted MP4/WebM video clip.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...config,
                  sections: {
                    ...config.sections,
                    coupleHandsMediaType: 'default',
                    coupleHandsMediaUrl: '',
                    coupleHandsPosterUrl: '',
                  },
                })
              }
              className="text-xs font-medium text-maroon-800 hover:underline"
            >
              Use Default Visual
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sec-coupleHandsMediaType" className="text-xs font-semibold text-ink-800">
                Visual Source
              </label>
              <select
                id="sec-coupleHandsMediaType"
                value={config.sections.coupleHandsMediaType}
                onChange={(e) =>
                  updateSection('coupleHandsMediaType', e.target.value as CoupleHandsMediaType)
                }
                className="mt-1 min-h-[40px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
              >
                <option value="default">Default Premium Wedding Visual</option>
                <option value="image">Custom Image (Upload or URL)</option>
                <option value="video">Custom Cinematic Video (MP4 / WebM)</option>
              </select>
            </div>

            <div className="flex items-end gap-2">
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3.5 py-2 text-xs font-semibold text-maroon-900 hover:bg-ivory-100">
                <Upload className="h-3.5 w-3.5" />
                {handsUploading ? 'Uploading...' : 'Upload Photo or Video'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                  className="visually-hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) void handleUploadHandsMedia(f);
                  }}
                />
              </label>
            </div>
          </div>

          {config.sections.coupleHandsMediaType !== 'default' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label={
                  config.sections.coupleHandsMediaType === 'video'
                    ? 'Video URL (MP4 or WebM)'
                    : 'Image URL'
                }
                value={config.sections.coupleHandsMediaUrl}
                onChange={(e) => updateSection('coupleHandsMediaUrl', e.target.value)}
                placeholder="https://... or /uploads/..."
              />
              {config.sections.coupleHandsMediaType === 'video' && (
                <Input
                  label="Poster Image URL (optional fallback)"
                  value={config.sections.coupleHandsPosterUrl}
                  onChange={(e) => updateSection('coupleHandsPosterUrl', e.target.value)}
                  placeholder="Defaults to curated wedding hands photo"
                />
              )}
            </div>
          )}

          {handsUploadError && <p className="text-xs text-red-700">{handsUploadError}</p>}
        </div>

        {/* Invitation Hosted By (Hero Personalization) */}
        <div className="mt-5 grid gap-4 border-t border-ivory-200 pt-4 sm:grid-cols-2">
          <div className="space-y-2.5">
            <ToggleRow
              id="sec-showHostInvitationName"
              label="Invitation Hosted By (Show Host Name on Hero)"
              description="Off by default. Displays configured host or family name before the invite phrase."
              checked={Boolean(config.sections.showHostInvitationName)}
              onChange={(val) => updateSection('showHostInvitationName', val)}
            />
            {config.sections.showHostInvitationName && (
              <div className="space-y-2.5 rounded-xl border border-ivory-200 bg-ivory-50/70 p-3">
                <div>
                  <label htmlFor="sec-hostDisplayType" className="text-xs font-semibold text-ink-800">
                    Host Display Type
                  </label>
                  <select
                    id="sec-hostDisplayType"
                    value={config.sections.hostDisplayType}
                    onChange={(e) =>
                      updateSection('hostDisplayType', e.target.value as HostDisplayType)
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
                  >
                    <option value="family">Family Name (e.g., The Sarswat Family)</option>
                    <option value="individual">Individual Host Name (e.g., Avinash Sarswat)</option>
                    <option value="custom">Custom Host Name</option>
                  </select>
                </div>
                <Input
                  label="Host Display Name"
                  value={config.sections.hostDisplayName}
                  onChange={(e) => updateSection('hostDisplayName', e.target.value)}
                  placeholder="e.g., The Sarswat Family"
                />
                <Input
                  label="Invitation Phrase"
                  value={config.sections.hostInvitePhrase}
                  onChange={(e) => updateSection('hostInvitePhrase', e.target.value)}
                  placeholder="Cordially invites you to"
                />
                {config.sections.hostDisplayName.trim() && (
                  <p className="rounded-lg bg-white px-3 py-2 text-xs text-ink-700">
                    Preview: <strong>{config.sections.hostDisplayName.trim()}</strong>{' '}
                    {config.sections.hostInvitePhrase?.trim() || 'Cordially invites you to'} …
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Celebrations Section Background Graphics */}
          <div className="space-y-2.5 rounded-xl border border-ivory-200 bg-ivory-50/60 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-900">
                <Sparkles className="h-4 w-4 text-maroon-800" />
                Celebrations Background Graphic
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...config,
                    sections: {
                      ...config.sections,
                      celebrationsBgStyle: 'default',
                      celebrationsBgImageUrl: '',
                      celebrationsBgOpacity: 18,
                    },
                  })
                }
                className="text-xs font-medium text-maroon-800 hover:underline"
              >
                Reset to Default
              </button>
            </div>
            <div>
              <label htmlFor="sec-celebrationsBgStyle" className="text-xs font-semibold text-ink-800">
                Background Style
              </label>
              <select
                id="sec-celebrationsBgStyle"
                value={config.sections.celebrationsBgStyle}
                onChange={(e) =>
                  updateSection('celebrationsBgStyle', e.target.value as CelebrationsBgStyle)
                }
                className="mt-1 min-h-[40px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
              >
                <option value="default">Default (Clean Unadorned Cards)</option>
                <option value="mandala">Traditional Mandala Motif</option>
                <option value="floral">Botanical Floral Vines</option>
                <option value="royal-jali">Royal Palace Jali Frame</option>
                <option value="custom">Custom Background Image</option>
              </select>
            </div>

            {config.sections.celebrationsBgStyle === 'custom' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-ivory-300 bg-white px-3 py-1.5 text-xs font-semibold text-maroon-900 hover:bg-ivory-100">
                    <Upload className="h-3.5 w-3.5" />
                    {celebUploading ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="visually-hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) void handleUploadCelebrationBg(f);
                      }}
                    />
                  </label>
                  {config.sections.celebrationsBgImageUrl && (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                      <ImageIcon className="h-3.5 w-3.5" /> Image attached
                    </span>
                  )}
                </div>
                <Input
                  label="Or paste Celebrations Background URL"
                  value={config.sections.celebrationsBgImageUrl}
                  onChange={(e) => updateSection('celebrationsBgImageUrl', e.target.value)}
                  placeholder="https://..."
                />
                {celebUploadError && <p className="text-xs text-red-700">{celebUploadError}</p>}
              </div>
            )}

            {config.sections.celebrationsBgStyle !== 'default' && (
              <div>
                <label
                  htmlFor="sec-celebrationsBgOpacity"
                  className="flex justify-between text-xs font-medium text-ink-800"
                >
                  <span>Background Graphic Opacity</span>
                  <span>{config.sections.celebrationsBgOpacity}%</span>
                </label>
                <input
                  id="sec-celebrationsBgOpacity"
                  type="range"
                  min={5}
                  max={60}
                  step={1}
                  value={config.sections.celebrationsBgOpacity}
                  onChange={(e) => updateSection('celebrationsBgOpacity', Number(e.target.value))}
                  className="mt-1 w-full accent-maroon-800"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category B: Travel Configuration */}
      <div className="rounded-2xl border border-ivory-300 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ivory-200 pb-3">
          <div className="flex items-center gap-2">
            <Plane className="h-5 w-5 text-maroon-800" />
            <div>
              <h3 className="font-serif text-xl font-semibold text-maroon-900">
                B. Travel Configuration
              </h3>
              <p className="text-xs text-ink-600">
                Choose whether guests see no travel fields, quick arrival date modes, or full multi-group logistics.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <ToggleRow
            id="rsvp-collectTravelInfo"
            label="Enable Travel Section in RSVP"
            description="Show travel logistics in the guest RSVP form (off hides the Travel section completely)."
            checked={config.rsvp.collectTravelInfo && config.rsvp.travelCollectionMode !== 'none'}
            onChange={(val) => {
              const nextMode: TravelCollectionMode = val
                ? config.rsvp.travelCollectionMode === 'none'
                  ? 'detailed'
                  : config.rsvp.travelCollectionMode
                : 'none';
              onChange({
                sections: {
                  ...config.sections,
                  showTravel: val ? config.sections.showTravel : false,
                },
                rsvp: {
                  ...config.rsvp,
                  travelCollectionMode: nextMode,
                  collectTravelInfo: val,
                },
              });
            }}
          />

          <div>
            <label htmlFor="rsvp-travelCollectionMode" className="text-sm font-medium text-ink-900">
              Travel Collection Mode
            </label>
            <select
              id="rsvp-travelCollectionMode"
              value={config.rsvp.travelCollectionMode}
              onChange={(e) => {
                const mode = e.target.value as TravelCollectionMode;
                onChange({
                  sections: {
                    ...config.sections,
                    showTravel: mode === 'none' ? false : config.sections.showTravel,
                  },
                  rsvp: {
                    ...config.rsvp,
                    travelCollectionMode: mode,
                    collectTravelInfo: mode !== 'none',
                  },
                });
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ivory-300 bg-white px-3 text-sm"
            >
              <option value="none">1. No Travel Information (Hidden)</option>
              <option value="arrival_date_only">2. Arrival Date Only</option>
              <option value="arrival_date_note">3. Arrival Date + Additional Note</option>
              <option value="detailed">4. Detailed Travel Information (Configurable Fields)</option>
            </select>
          </div>

          {config.rsvp.travelCollectionMode === 'detailed' ? (
            <div className="space-y-4 border-l-2 border-gold-400 pl-4">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {TRAVEL_SUB_ITEMS.map((item) => {
                  const disabledByTransport =
                    !config.rsvp.collectTransportMode &&
                    (item.key === 'collectFlightDetails' ||
                      item.key === 'collectTrainDetails' ||
                      item.key === 'collectBusDetails' ||
                      item.key === 'collectVehicleDetails');
                  return (
                    <ToggleRow
                      key={item.key}
                      id={`rsvp-${item.key}`}
                      label={item.label}
                      checked={Boolean(config.rsvp[item.key])}
                      disabled={disabledByTransport}
                      onChange={(val) => updateRsvp(item.key, val)}
                    />
                  );
                })}
              </div>

              {config.rsvp.collectTransportMode && (
                <div className="rounded-xl border border-ivory-200 bg-ivory-50/70 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-maroon-800">
                    Enabled Transport Modes
                  </p>
                  <p className="mt-0.5 text-xs text-ink-600">
                    Only selected transport modes appear in the guest RSVP form. Carrier numbers &amp; airport/station fields are only shown if enabled above.
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {TRANSPORT_MODE_OPTIONS.map((opt) => {
                      const activeModes = config.rsvp.allowedTransportModes ?? [
                        'FLIGHT',
                        'TRAIN',
                        'BUS',
                        'CAR',
                        'OTHER',
                      ];
                      const checked = activeModes.includes(opt.mode);
                      return (
                        <label
                          key={opt.mode}
                          className={`inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                            checked
                              ? 'border-maroon-800 bg-maroon-50 text-maroon-900'
                              : 'border-ivory-300 bg-white text-ink-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? Array.from(new Set([...activeModes, opt.mode]))
                                : activeModes.filter((m) => m !== opt.mode);
                              updateRsvp('allowedTransportModes', next);
                            }}
                            className="h-3.5 w-3.5 accent-maroon-800"
                          />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="text-xs text-ink-600">
                Pickup assistance is managed under <strong>C. Hospitality Configuration</strong> (&ldquo;Ask if Pickup is Required&rdquo; — currently{' '}
                {config.rsvp.collectHospitality && config.rsvp.collectPickupRequired
                  ? 'enabled'
                  : 'disabled'}
                ).
              </p>
            </div>
          ) : config.rsvp.travelCollectionMode === 'arrival_date_only' ? (
            <p className="rounded-xl bg-ivory-100 px-3.5 py-2.5 text-xs text-ink-700">
              Guests will simply be asked <strong>&ldquo;When are you planning to arrive?&rdquo;</strong> with a date picker — no transport mode or carrier details shown.
            </p>
          ) : config.rsvp.travelCollectionMode === 'arrival_date_note' ? (
            <p className="rounded-xl bg-ivory-100 px-3.5 py-2.5 text-xs text-ink-700">
              Guests will see Expected Arrival Date plus an optional travel note field — transport modes and carrier details stay hidden.
            </p>
          ) : (
            <p className="rounded-xl bg-ivory-100 px-3.5 py-2.5 text-xs text-ink-600">
              Travel collection is OFF — Travel navigation links, arrival questions, transport modes, travel groups, and departure inputs are completely hidden from guests.
            </p>
          )}
        </div>
      </div>

      {/* Category C: Hospitality Configuration */}
      <div className="rounded-2xl border border-ivory-300 bg-white p-5">
        <div className="flex items-center gap-2 border-b border-ivory-200 pb-3">
          <BedDouble className="h-5 w-5 text-maroon-800" />
          <div>
            <h3 className="font-serif text-xl font-semibold text-maroon-900">
              C. Hospitality Configuration
            </h3>
            <p className="text-xs text-ink-600">
              Control accommodation, check-in/check-out dates, and pickup/drop coordination in RSVP.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <ToggleRow
            id="rsvp-collectHospitality"
            label="Collect Hospitality Requirements"
            description="Master switch for accommodation, check-in/out dates, pickup/drop, and stay requests"
            checked={config.rsvp.collectHospitality}
            onChange={(val) => updateRsvp('collectHospitality', val)}
          />

          <Textarea
            label="Optional Hospitality Message (shown when Hospitality/Accommodation/Pickup info is enabled)"
            value={config.sections.hospitalityInfoMessage}
            onChange={(e) => updateSection('hospitalityInfoMessage', e.target.value)}
            placeholder="Complimentary hotel shuttle and welcome hospitality desk at the venue lobby..."
          />

          {config.rsvp.collectHospitality ? (
            <div className="grid gap-2.5 border-l-2 border-gold-400 pl-4 sm:grid-cols-2">
              {HOSPITALITY_SUB_ITEMS.map((item) => (
                <ToggleRow
                  key={item.key}
                  id={`rsvp-${item.key}`}
                  label={item.label}
                  checked={Boolean(config.rsvp[item.key])}
                  onChange={(val) => updateRsvp(item.key, val)}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-ivory-100 px-3.5 py-2.5 text-xs text-ink-600">
              Hospitality collection is OFF — accommodation, pickup, drop, and stay inputs are hidden from guests (existing private admin records remain preserved).
            </p>
          )}
        </div>
      </div>

      {/* Category D: RSVP Configuration */}
      <div className="rounded-2xl border border-ivory-300 bg-white p-5">
        <div className="flex items-center gap-2 border-b border-ivory-200 pb-3">
          <ClipboardCheck className="h-5 w-5 text-maroon-800" />
          <div>
            <h3 className="font-serif text-xl font-semibold text-maroon-900">
              D. RSVP Form Configuration
            </h3>
            <p className="text-xs text-ink-600">
              Guests freely enter attending Adults &amp; Children with no household capacity restrictions.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {typeof rsvpEnabled === 'boolean' && onToggleRsvpEnabled && (
            <ToggleRow
              id="rsvp-master-enabled"
              label="Accept Guest RSVP Submissions"
              description="Displays interactive RSVP form on invitation"
              checked={rsvpEnabled}
              onChange={onToggleRsvpEnabled}
            />
          )}
          {typeof maybeResponseEnabled === 'boolean' && onToggleMaybeResponse && (
            <ToggleRow
              id="rsvp-maybe-enabled"
              label="Allow Tentative / Maybe Option"
              checked={maybeResponseEnabled}
              onChange={onToggleMaybeResponse}
            />
          )}
          <ToggleRow
            id="rsvp-collectAttendance"
            label="Collect Attendance Confirmation (Attending / Not Attending)"
            checked={config.rsvp.collectAttendance}
            disabled
            onChange={() => undefined}
          />
          <ToggleRow
            id="rsvp-showDeclineOption"
            label="Show Regretfully Decline Option"
            description="Turn OFF to show only Happily Accept to guests while keeping prior declined records intact"
            checked={config.rsvp.showDeclineOption}
            onChange={(val) => updateRsvp('showDeclineOption', val)}
          />
          <ToggleRow
            id="rsvp-collectAdultCount"
            label="Collect Number of Adults Attending"
            checked={config.rsvp.collectAdultCount}
            onChange={(val) => updateRsvp('collectAdultCount', val)}
          />
          <ToggleRow
            id="rsvp-collectChildCount"
            label="Collect Number of Children Attending"
            checked={config.rsvp.collectChildCount}
            onChange={(val) => updateRsvp('collectChildCount', val)}
          />
          <ToggleRow
            id="rsvp-collectFunctionAttendance"
            label="Collect Function-Wise Attendance"
            checked={config.rsvp.collectFunctionAttendance}
            onChange={(val) => updateRsvp('collectFunctionAttendance', val)}
          />
          <ToggleRow
            id="rsvp-collectDietaryPreferences"
            label="Collect Dietary Preferences"
            checked={config.rsvp.collectDietaryPreferences}
            onChange={(val) => updateRsvp('collectDietaryPreferences', val)}
          />
          <ToggleRow
            id="rsvp-collectAdditionalNotes"
            label="Collect Blessings / Additional Notes"
            checked={config.rsvp.collectAdditionalNotes}
            onChange={(val) => updateRsvp('collectAdditionalNotes', val)}
          />
        </div>
      </div>
    </div>
  );
}
