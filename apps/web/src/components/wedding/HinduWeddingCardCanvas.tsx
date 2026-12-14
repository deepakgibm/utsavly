'use client';

import React, { useRef } from 'react';
import {
  CardBlockType,
  CardDecorativeSticker,
  CustomBlockData,
  DateMuhuratBlockData,
  FamilyClosingBlockData,
  FamilyLineageBlockData,
  FestivitiesBlockData,
  formatEventDate,
  getHinduDayOfWeek,
  GodBlessingsBlockData,
  HinduWeddingBlock,
  HinduWeddingCardConfig,
  InvitationMessageBlockData,
  isValidHttpUrl,
  RsvpInfoBlockData,
  VenueLocationBlockData,
  WeddingLanguageMode,
  WelcomingMembersBlockData,
  CouplePersonBlockData,
} from '@utsavly/shared';
import { Calendar, Clock, ExternalLink, MapPin, Move, Phone, Sparkles } from 'lucide-react';
import type { InvitationFunctionView } from '@/components/themes/InvitationRenderer';
import {
  CardBackdropPatternLayer,
  CardFrameOverlay,
  DecorativeStickerGraphic,
  SacredDeityEmblem,
} from './HinduMotifs';
import { FestivitiesCarousel3D } from './FestivitiesCarousel3D';

export interface CardEventLiveContext {
  title: string;
  honoreePrimaryName?: string | null;
  honoreeSecondaryName?: string | null;
  mainEventDate?: string | null;
  startDate?: string | null;
  mainWeddingTime?: string | null;
  timezone?: string;
  primaryVenueName?: string | null;
  venueAddress?: string | null;
  city?: string | null;
  directionsUrl?: string | null;
  directionsLabel?: string | null;
  guestContactPhone?: string | null;
  functions: InvitationFunctionView[];
}

function getLangText(
  lang: WeddingLanguageMode,
  enText?: string,
  hiText?: string,
): { primary: string; secondary: string } {
  const en = (enText || '').trim();
  const hi = (hiText || '').trim();
  if (lang === 'hi') return { primary: hi || en, secondary: '' };
  if (lang === 'en') return { primary: en || hi, secondary: '' };
  return { primary: hi || en, secondary: hi && en && hi !== en ? en : '' };
}

function formatFnDate(iso: string, tz = 'Asia/Kolkata'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: tz,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return d.toDateString();
  }
}

export function HinduWeddingCardCanvas({
  cardConfig,
  eventCtx,
  activePage,
  editable = false,
  selectedBlockId,
  selectedStickerId,
  onSelectBlock,
  onSelectSticker,
  onMoveBlock,
  onResizeBlockWidth,
  onMoveSticker,
  onInlineTextSave,
  onRsvpActionClick,
  hiddenBlockTypes,
}: {
  cardConfig: HinduWeddingCardConfig;
  eventCtx: CardEventLiveContext;
  activePage: number;
  editable?: boolean;
  selectedBlockId?: string | null;
  selectedStickerId?: string | null;
  onSelectBlock?: (id: string) => void;
  onSelectSticker?: (id: string) => void;
  onMoveBlock?: (id: string, xPercent: number, yPercent: number) => void;
  onResizeBlockWidth?: (id: string, widthPercent: number) => void;
  onMoveSticker?: (id: string, xPercent: number, yPercent: number) => void;
  onInlineTextSave?: (id: string, field: string, value: string) => void;
  onRsvpActionClick?: () => void;
  hiddenBlockTypes?: CardBlockType[];
}) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const { palette, language } = cardConfig;
  const hiddenTypeSet = new Set(hiddenBlockTypes || []);
  const smallAccentInk = (() => {
    const clean = (palette.surface || '#FFFDF7').replace('#', '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#7A5316';
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16) / 255);
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return lum < 0.35 ? palette.accent : '#7A5316';
  })();

  const maxWidthClass =
    cardConfig.cardWidthPreset === 'royal-tall'
      ? 'max-w-[540px]'
      : cardConfig.cardWidthPreset === 'square-keepsake'
        ? 'max-w-[600px]'
        : 'max-w-[580px]';

  const pageBlocks = cardConfig.blocks
    .filter(
      (b) => b.page === activePage && (editable || b.visible) && !hiddenTypeSet.has(b.type),
    )
    .sort((a, b) => a.order - b.order);

  const flowBlocks = pageBlocks.filter((b) => !b.layout.freePosition);
  const freeBlocks = pageBlocks.filter((b) => b.layout.freePosition);
  const pageStickers = cardConfig.decorativeStickers.filter((s) => s.page === activePage);

  const startPointerDrag = (
    e: React.PointerEvent,
    startXPercent: number,
    startYPercent: number,
    onUpdate: (x: number, y: number) => void,
  ) => {
    if (!editable || !canvasRef.current) return;
    e.stopPropagation();
    const rect = canvasRef.current.getBoundingClientRect();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const handleMove = (ev: PointerEvent) => {
      const dxPct = ((ev.clientX - startClientX) / Math.max(200, rect.width)) * 100;
      const dyPct = ((ev.clientY - startClientY) / Math.max(300, rect.height)) * 100;
      const nextX = Math.max(0, Math.min(85, Math.round(startXPercent + dxPct)));
      const nextY = Math.max(0, Math.min(90, Math.round(startYPercent + dyPct)));
      onUpdate(nextX, nextY);
    };
    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const renderBlockBody = (block: HinduWeddingBlock) => {
    switch (block.type) {
      case 'god-blessings': {
        const d = block.data as unknown as GodBlessingsBlockData;
        const h = getLangText(language, d.headingEn, d.headingHi);
        const s = getLangText(language, d.shlokaEn, d.shlokaHi);
        return (
          <div className="space-y-2">
            <SacredDeityEmblem
              deity={d.deity}
              customImageUrl={d.customImageUrl}
              color={palette.accent}
              size={58}
            />
            {h.primary && (
              <p
                className="font-semibold tracking-wide"
                style={{
                  fontFamily: "'Noto Serif Devanagari', serif",
                  color: block.style.color,
                  fontSize: `${block.style.fontSizePx}px`,
                }}
              >
                {h.primary}
              </p>
            )}
            {h.secondary && (
              <p className="text-xs font-medium uppercase tracking-[0.2em]" style={{ color: smallAccentInk }}>
                {h.secondary}
              </p>
            )}
            {s.primary && (
              <p
                className="mx-auto max-w-md text-xs italic leading-relaxed opacity-85"
                style={{ fontFamily: "'Noto Serif Devanagari', serif" }}
              >
                {s.primary}
              </p>
            )}
            {s.secondary && (
              <p className="mx-auto max-w-md text-[11px] leading-relaxed opacity-75">
                {s.secondary}
              </p>
            )}
          </div>
        );
      }

      case 'groom-lineage':
      case 'bride-lineage': {
        const d = block.data as unknown as FamilyLineageBlockData;
        const h = getLangText(language, d.headingEn, d.headingHi);
        const hasAnyName = Boolean(
          d.grandfatherName?.trim() ||
            d.grandmotherName?.trim() ||
            d.fatherName?.trim() ||
            d.motherName?.trim() ||
            d.surname?.trim(),
        );
        if (!hasAnyName && !editable) return null;
        return (
          <div className="space-y-1.5">
            <p
              className="text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ color: palette.primary }}
            >
              {h.primary}
              {h.secondary ? ` • ${h.secondary}` : ''}
            </p>
            {hasAnyName ? (
              <div className="space-y-0.5 text-sm leading-relaxed">
                {(d.grandfatherName || d.grandmotherName) && (
                  <p>
                    <span className="opacity-75">Grandparents: </span>
                    {[d.grandfatherName, d.grandmotherName].filter(Boolean).join(' & ')}
                  </p>
                )}
                {(d.fatherName || d.motherName) && (
                  <p>
                    <span className="opacity-75">Parents: </span>
                    {[d.fatherName, d.motherName].filter(Boolean).join(' & ')}
                  </p>
                )}
                {d.surname && (
                  <p className="font-semibold" style={{ color: palette.primary }}>
                    {d.surname} Family
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs italic opacity-60">
                Click to enter {d.side === 'groom' ? 'Groom' : 'Bride'} grandfather, grandmother, father &amp; mother names
              </p>
            )}
          </div>
        );
      }

      case 'groom-details':
      case 'bride-details': {
        const d = block.data as unknown as CouplePersonBlockData;
        const fallbackName =
          block.type === 'groom-details'
            ? eventCtx.honoreePrimaryName
            : eventCtx.honoreeSecondaryName;
        const displayName = d.fullName?.trim() || fallbackName?.trim() || '';
        if (!displayName && !editable) return null;
        const honorific =
          language === 'hi'
            ? d.honorificHi
            : language === 'en'
              ? d.honorificEn
              : `${d.honorificHi || ''} / ${d.honorificEn || ''}`;
        const relation =
          language === 'hi'
            ? d.relationLabelHi
            : language === 'en'
              ? d.relationLabelEn
              : `${d.relationLabelHi || ''} (${d.relationLabelEn || ''})`;
        return (
          <div className="flex flex-col items-center gap-2">
            {d.photoUrl && (
              <img
                src={d.photoUrl}
                alt={displayName || block.label}
                className="h-24 w-24 rounded-full border-2 object-cover shadow-md"
                style={{ borderColor: palette.accent }}
              />
            )}
            {honorific && (
              <span
                className="text-xs font-semibold tracking-widest"
                style={{ color: smallAccentInk }}
              >
                {honorific}
              </span>
            )}
            <h3
              contentEditable={editable}
              suppressContentEditableWarning
              onBlur={(e) => {
                if (editable && onInlineTextSave) {
                  onInlineTextSave(block.id, 'fullName', e.currentTarget.textContent || '');
                }
              }}
              className="leading-tight outline-none"
              style={{
                fontFamily: `'${block.style.fontFamily}', serif`,
                fontSize: `${block.style.fontSizePx}px`,
                fontWeight: block.style.fontWeight,
                color: block.style.color,
              }}
            >
              {displayName || (block.type === 'groom-details' ? 'Groom Name' : 'Bride Name')}
            </h3>
            {d.parentsLine?.trim() && (
              <p className="text-xs sm:text-sm opacity-85">
                {relation} <span className="font-medium">{d.parentsLine}</span>
              </p>
            )}
          </div>
        );
      }

      case 'invitation-message': {
        const d = block.data as unknown as InvitationMessageBlockData;
        const h = getLangText(language, d.headingEn, d.headingHi);
        const msg = getLangText(language, d.messageEn, d.messageHi);
        return (
          <div className="mx-auto max-w-lg space-y-2">
            {h.primary && (
              <p
                className="text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: smallAccentInk }}
              >
                {h.primary}
              </p>
            )}
            <p
              contentEditable={editable}
              suppressContentEditableWarning
              onBlur={(e) => {
                if (editable && onInlineTextSave) {
                  onInlineTextSave(
                    block.id,
                    language === 'hi' ? 'messageHi' : 'messageEn',
                    e.currentTarget.textContent || '',
                  );
                }
              }}
              className="leading-relaxed outline-none"
              style={{
                fontFamily: `'${block.style.fontFamily}', serif`,
                fontSize: `${block.style.fontSizePx}px`,
              }}
            >
              {msg.primary}
            </p>
            {msg.secondary && (
              <p className="text-xs sm:text-sm leading-relaxed opacity-80">{msg.secondary}</p>
            )}
          </div>
        );
      }

      case 'date-muhurat': {
        const d = block.data as unknown as DateMuhuratBlockData;
        const h = getLangText(language, d.headingEn, d.headingHi);
        const iso = eventCtx.mainEventDate || eventCtx.startDate;
        const dateStr = formatEventDate(iso, eventCtx.timezone || 'Asia/Kolkata');
        const weekday = d.showDayOfWeek
          ? getHinduDayOfWeek(iso, eventCtx.timezone || 'Asia/Kolkata')
          : '';
        const pheras = d.pherasTime?.trim() || eventCtx.mainWeddingTime?.trim() || '';

        return (
          <div className="space-y-1.5">
            <p
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: smallAccentInk }}
            >
              {h.primary}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 text-base font-semibold sm:text-xl">
              <Calendar className="h-4 w-4" style={{ color: palette.accent }} />
              <span>
                {weekday ? `${weekday}, ` : ''}
                {dateStr || 'Main Wedding Date synced from Event'}
              </span>
            </div>
            {(pheras || d.muhurat || d.tithi) && (
              <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs sm:text-sm opacity-90">
                {pheras && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" style={{ color: palette.accent }} />
                    <strong>Pheras / Vivah:</strong> {pheras}
                  </span>
                )}
                {d.muhurat && (
                  <span>
                    <strong>Muhurat:</strong> {d.muhurat}
                  </span>
                )}
                {d.tithi && (
                  <span style={{ fontFamily: "'Noto Serif Devanagari', serif" }}>
                    <strong>Tithi:</strong> {d.tithi}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      }

      case 'festivities': {
        const d = block.data as unknown as FestivitiesBlockData;
        const h = getLangText(language, d.headingEn, d.headingHi);
        const hiddenSet = new Set(d.hiddenFunctionIds || []);
        const orderIndex = new Map<string, number>();
        (d.functionOrderIds || []).forEach((fid, idx) => orderIndex.set(fid, idx));

        const orderedFunctions = [...(eventCtx.functions || [])]
          .filter((fn) => !hiddenSet.has(fn.id))
          .sort((a, b) => {
            const ia = orderIndex.has(a.id) ? orderIndex.get(a.id)! : 9999;
            const ib = orderIndex.has(b.id) ? orderIndex.get(b.id)! : 9999;
            return ia - ib;
          });

        return (
          <div className="space-y-3 text-center">
            {orderedFunctions.length === 0 ? (
              <p className="text-center text-xs italic opacity-65">
                {editable
                  ? 'No visible wedding functions selected for the card.'
                  : 'Wedding festivities schedule will appear here.'}
              </p>
            ) : (
              <FestivitiesCarousel3D
                functions={orderedFunctions}
                functionMeta={d.functionMeta}
                palette={palette}
                showDressCode={d.showDressCode}
                heading={h.primary}
                subheading={h.secondary || 'Swipe or drag to explore each ceremony'}
                timezone={eventCtx.timezone || 'Asia/Kolkata'}
              />
            )}
          </div>
        );
      }

      case 'venue-location': {
        const d = block.data as unknown as VenueLocationBlockData;
        const h = getLangText(language, d.headingEn, d.headingHi);
        const mapsOk = isValidHttpUrl(eventCtx.directionsUrl);
        return (
          <div className="space-y-2">
            <p
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: palette.accent }}
            >
              {h.primary}
            </p>
            {d.showMapIllustration && (
              <div
                className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border"
                style={{ borderColor: palette.accent, color: palette.primary }}
              >
                <MapPin className="h-5 w-5" />
              </div>
            )}
            <p className="font-serif text-lg font-semibold" style={{ color: palette.primary }}>
              {eventCtx.primaryVenueName || 'Venue details'}
            </p>
            {(eventCtx.venueAddress || eventCtx.city) && (
              <p className="text-xs sm:text-sm opacity-85">
                {[eventCtx.venueAddress, eventCtx.city].filter(Boolean).join(', ')}
              </p>
            )}
            {d.customVenueNote?.trim() && (
              <p className="text-xs italic opacity-80">{d.customVenueNote}</p>
            )}
            {mapsOk && !editable && (
              <div className="pt-1">
                <a
                  href={eventCtx.directionsUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
                  style={{ backgroundColor: palette.primary }}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {eventCtx.directionsLabel || 'Get Directions'}
                </a>
              </div>
            )}
          </div>
        );
      }

      case 'family-closing': {
        const d = block.data as unknown as FamilyClosingBlockData;
        const msg = getLangText(language, d.closingTextEn, d.closingTextHi);
        const famParts = [d.groomFamilyLabel?.trim(), d.brideFamilyLabel?.trim()].filter(Boolean);
        return (
          <div className="space-y-1.5">
            <p className="leading-relaxed" style={{ fontSize: `${block.style.fontSizePx}px` }}>
              {msg.primary}
            </p>
            {msg.secondary && <p className="text-xs opacity-80">{msg.secondary}</p>}
            {famParts.length > 0 && (
              <p className="pt-1 font-serif text-base font-semibold" style={{ color: palette.primary }}>
                With love &amp; blessings, The {famParts.join(' & ')} {famParts.length > 1 ? 'Families' : 'Family'}
              </p>
            )}
          </div>
        );
      }

      case 'welcoming-members': {
        const d = block.data as unknown as WelcomingMembersBlockData;
        const h = getLangText(language, d.headingEn, d.headingHi);
        const members = (d.members || []).map((m) => m.trim()).filter(Boolean);
        if (members.length === 0 && !editable) return null;
        return (
          <div className="space-y-2">
            <p
              className="text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ color: palette.accent }}
            >
              {h.primary}
            </p>
            {members.length === 0 ? (
              <p className="text-xs italic opacity-60">
                Add family elders or welcoming host names in Properties panel
              </p>
            ) : d.layoutStyle === 'columns' ? (
              <ul className="mx-auto grid max-w-md grid-cols-2 gap-1.5 text-xs sm:text-sm">
                {members.map((m, i) => (
                  <li key={`${m}-${i}`}>{m}</li>
                ))}
              </ul>
            ) : d.layoutStyle === 'inline' ? (
              <p className="text-xs sm:text-sm leading-relaxed">{members.join(' • ')}</p>
            ) : (
              <div className="flex flex-wrap justify-center gap-1.5">
                {members.map((m, i) => (
                  <span
                    key={`${m}-${i}`}
                    className="rounded-full border px-3 py-0.5 text-xs"
                    style={{ borderColor: `${palette.border}99`, backgroundColor: 'rgba(255,255,255,0.6)' }}
                  >
                    {m}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      }

      case 'rsvp-info': {
        const d = block.data as unknown as RsvpInfoBlockData;
        const h = getLangText(language, d.headingEn, d.headingHi);
        const phone = d.contactNumber?.trim() || eventCtx.guestContactPhone?.trim() || '';
        const hasInfo = Boolean(
          d.contactPerson?.trim() ||
            phone ||
            d.accommodationDetails?.trim() ||
            d.travelInfo?.trim() ||
            d.additionalNotes?.trim() ||
            d.rsvpUrl?.trim() ||
            d.showRsvpButton,
        );
        if (!hasInfo && !editable) return null;
        return (
          <div className="space-y-2 text-xs sm:text-sm">
            <p
              className="text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ color: palette.accent }}
            >
              {h.primary}
            </p>
            {(d.contactPerson || phone) && (
              <p className="inline-flex flex-wrap items-center justify-center gap-2 font-medium">
                <Phone className="h-3.5 w-3.5" style={{ color: palette.accent }} />
                <span>{[d.contactPerson, phone].filter(Boolean).join(' — ')}</span>
              </p>
            )}
            {d.accommodationDetails?.trim() && (
              <p className="opacity-85">
                <strong>Accommodation:</strong> {d.accommodationDetails}
              </p>
            )}
            {d.travelInfo?.trim() && (
              <p className="opacity-85">
                <strong>Travel:</strong> {d.travelInfo}
              </p>
            )}
            {d.additionalNotes?.trim() && <p className="italic opacity-80">{d.additionalNotes}</p>}
            {d.showRsvpButton && !editable && (
              <div className="pt-1">
                {onRsvpActionClick ? (
                  <button
                    type="button"
                    onClick={onRsvpActionClick}
                    className="rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white shadow"
                    style={{ backgroundColor: palette.primary }}
                  >
                    Confirm Your Attendance (RSVP)
                  </button>
                ) : isValidHttpUrl(d.rsvpUrl) ? (
                  <a
                    href={d.rsvpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white shadow"
                    style={{ backgroundColor: palette.primary }}
                  >
                    Confirm Your Attendance (RSVP)
                  </a>
                ) : null}
              </div>
            )}
          </div>
        );
      }

      case 'custom-divider': {
        const d = block.data as unknown as CustomBlockData;
        return (
          <div className="flex items-center justify-center gap-3 py-1">
            <span className="h-px w-16 opacity-60" style={{ backgroundColor: palette.accent }} />
            {d.ornamentId && d.ornamentId !== 'none' && (
              <DecorativeStickerGraphic
                elementKey={d.ornamentId}
                color={palette.accent}
                size={26}
              />
            )}
            <span className="h-px w-16 opacity-60" style={{ backgroundColor: palette.accent }} />
          </div>
        );
      }

      case 'custom-image': {
        const d = block.data as unknown as CustomBlockData;
        if (!d.imageUrl && !editable) return null;
        return (
          <div className="space-y-1.5">
            {d.imageUrl ? (
              <img
                src={d.imageUrl}
                alt={d.title || 'Invitation visual'}
                className="mx-auto max-h-56 rounded-xl object-contain"
              />
            ) : (
              <p className="text-xs italic opacity-60">Upload or paste image URL in Properties panel</p>
            )}
            {d.title && <p className="text-xs font-medium opacity-80">{d.title}</p>}
          </div>
        );
      }

      default: {
        // custom-text
        const d = block.data as unknown as CustomBlockData;
        return (
          <div className="space-y-1">
            {d.title && (
              <p className="font-serif text-base font-semibold" style={{ color: palette.primary }}>
                {d.title}
              </p>
            )}
            <p
              contentEditable={editable}
              suppressContentEditableWarning
              onBlur={(e) => {
                if (editable && onInlineTextSave) {
                  onInlineTextSave(block.id, 'body', e.currentTarget.textContent || '');
                }
              }}
              className="whitespace-pre-line outline-none"
            >
              {d.body}
            </p>
          </div>
        );
      }
    }
  };

  const renderBlockShell = (block: HinduWeddingBlock, isFree = false) => {
    const body = renderBlockBody(block);
    if (!body && !editable) return null;
    const isSelected = editable && selectedBlockId === block.id;

    return (
      <div
        key={block.id}
        onClick={(e) => {
          if (!editable || !onSelectBlock) return;
          e.stopPropagation();
          onSelectBlock(block.id);
        }}
        style={{
          fontFamily: `'${block.style.fontFamily}', sans-serif`,
          fontSize: `${block.style.fontSizePx}px`,
          fontWeight: block.style.fontWeight,
          color: block.style.color,
          textAlign: block.style.textAlign,
          backgroundColor: block.style.backgroundColor,
          borderColor: block.style.borderWidth > 0 ? block.style.borderColor : undefined,
          borderWidth: block.style.borderWidth > 0 ? `${block.style.borderWidth}px` : undefined,
          borderStyle: block.style.borderWidth > 0 ? 'solid' : undefined,
          borderRadius: `${block.style.borderRadius}px`,
          padding: `${block.style.paddingPx}px`,
          marginBottom: isFree ? undefined : `${block.style.marginBottomPx}px`,
          width: `${block.layout.widthPercent}%`,
          minHeight: `${block.layout.minHeightPx}px`,
          opacity: block.visible ? 1 : 0.42,
          ...(isFree
            ? {
                position: 'absolute' as const,
                left: `${block.layout.xPercent}%`,
                top: `${block.layout.yPercent}%`,
                zIndex: isSelected ? 35 : 22,
              }
            : {}),
        }}
        className={`relative mx-auto transition-shadow ${
          editable
            ? isSelected
              ? 'cursor-pointer ring-2 ring-amber-500 ring-offset-2'
              : 'cursor-pointer hover:outline hover:outline-1 hover:outline-dashed hover:outline-amber-600/60'
            : ''
        }`}
      >
        {isSelected && (
          <div className="mb-1.5 flex items-center justify-between gap-2 rounded bg-amber-900/90 px-2 py-0.5 text-[10px] font-medium text-amber-50">
            <span className="truncate">{block.label}</span>
            <div className="flex items-center gap-1.5">
              {block.layout.freePosition && onMoveBlock && (
                <button
                  type="button"
                  title="Drag to position"
                  onPointerDown={(e) =>
                    startPointerDrag(e, block.layout.xPercent, block.layout.yPercent, (x, y) =>
                      onMoveBlock(block.id, x, y),
                    )
                  }
                  className="inline-flex cursor-grab items-center gap-0.5 rounded bg-amber-600 px-1.5 py-0.5 text-[10px]"
                >
                  <Move className="h-2.5 w-2.5" /> Drag
                </button>
              )}
              {onResizeBlockWidth && (
                <button
                  type="button"
                  title="Cycle block width"
                  onClick={(e) => {
                    e.stopPropagation();
                    const nextW =
                      block.layout.widthPercent >= 100
                        ? 80
                        : block.layout.widthPercent >= 80
                          ? 60
                          : 100;
                    onResizeBlockWidth(block.id, nextW);
                  }}
                  className="rounded bg-white/20 px-1.5 py-0.5 text-[10px]"
                >
                  W:{block.layout.widthPercent}%
                </button>
              )}
            </div>
          </div>
        )}
        {!block.visible && editable && (
          <span className="mb-1 inline-block rounded bg-stone-700 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-white">
            Hidden on guest card
          </span>
        )}
        {body}
      </div>
    );
  };

  return (
    <div
      ref={canvasRef}
      onClick={() => {
        if (editable) {
          onSelectSticker?.('');
        }
      }}
      className={`relative mx-auto w-full overflow-hidden rounded-2xl border shadow-xl ${maxWidthClass}`}
      style={{
        backgroundColor: palette.background,
        color: palette.text,
        borderColor: palette.border,
        minHeight: cardConfig.cardWidthPreset === 'royal-tall' ? '760px' : '640px',
      }}
    >
      <CardBackdropPatternLayer
        pattern={cardConfig.backdropPattern}
        accentColor={palette.accent}
      />
      <CardFrameOverlay
        frameStyle={cardConfig.borderFrameStyle}
        cornerMotif={cardConfig.cornerMotif}
        borderColor={palette.border}
        accentColor={palette.accent}
      />

      {/* Placed Decorative Stickers */}
      {pageStickers.map((sticker: CardDecorativeSticker) => {
        const isSel = editable && selectedStickerId === sticker.id;
        return (
          <div
            key={sticker.id}
            onClick={(e) => {
              if (!editable) return;
              e.stopPropagation();
              onSelectSticker?.(sticker.id);
            }}
            onPointerDown={(e) => {
              if (!editable || !onMoveSticker) return;
              onSelectSticker?.(sticker.id);
              startPointerDrag(e, sticker.xPercent, sticker.yPercent, (x, y) =>
                onMoveSticker(sticker.id, x, y),
              );
            }}
            style={{
              position: 'absolute',
              left: `${sticker.xPercent}%`,
              top: `${sticker.yPercent}%`,
              opacity: sticker.opacity,
              transform: `rotate(${sticker.rotationDeg}deg)`,
              zIndex: isSel ? 40 : 15,
            }}
            className={`${editable ? 'cursor-grab' : 'pointer-events-none'} ${
              isSel ? 'ring-2 ring-amber-500 rounded-lg' : ''
            }`}
          >
            <DecorativeStickerGraphic
              elementKey={sticker.elementKey}
              imageUrl={sticker.imageUrl}
              color={sticker.color}
              size={sticker.sizePx}
            />
          </div>
        );
      })}

      {/* Main Content Flow */}
      <div className="relative z-10 px-6 py-10 sm:px-10 sm:py-12">
        {flowBlocks.map((block) => renderBlockShell(block, false))}
        {flowBlocks.length === 0 && freeBlocks.length === 0 && editable && (
          <div className="py-24 text-center text-xs opacity-60">
            No blocks on Page {activePage}. Select a block from the left panel or click &ldquo;Add New Block&rdquo;.
          </div>
        )}
      </div>

      {/* Free-Positioned Dragged Blocks */}
      {freeBlocks.map((block) => renderBlockShell(block, true))}
    </div>
  );
}
