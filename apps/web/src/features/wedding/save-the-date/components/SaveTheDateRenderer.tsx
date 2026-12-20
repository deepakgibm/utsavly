'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatSaveTheDateParts,
  resolveOrderedCoupleNames,
  resolveSaveTheDateDimensions,
  type CoupleNameOrder,
  type InvitationHostSide,
  type SaveTheDateCustomizationConfig,
  type SaveTheDateTextStyle,
} from '@utsavly/shared';
import { Volume2, VolumeX } from 'lucide-react';
import {
  CornerOrnaments,
  DecorativeElementIcon,
  WreathArtwork,
} from '../assets/ArtworkLibrary';
import {
  SPECIAL_COMPOSITIONS,
  SpecialCompositionBody,
} from './SaveTheDateCompositions';
import '../styles/save-the-date.css';

export interface SaveTheDateRenderData {
  groomName?: string | null;
  brideName?: string | null;
  hostSide?: InvitationHostSide | null;
  coupleNameOrder?: CoupleNameOrder | null;
  introMessage?: string | null;
  weddingDate?: string | null;
  weddingTime?: string | null;
  showTime?: boolean;
  venueName?: string | null;
  venueAddress?: string | null;
  city?: string | null;
  state?: string | null;
  pinCode?: string | null;
  message?: string | null;
  familyNames?: string | null;
  contactDetails?: string | null;
  backgroundMusicUrl?: string | null;
}

export interface SaveTheDateRendererProps {
  data: SaveTheDateRenderData;
  config: SaveTheDateCustomizationConfig;
  cardRef?: React.RefObject<HTMLDivElement | null>;
  scale?: number;
  className?: string;
  frameless?: boolean;
  showSafeGuides?: boolean;
  interactiveAudio?: boolean;
  qrUrl?: string | null;
  editable?: boolean;
  onMoveElement?: (id: string, x: number, y: number) => void;
  onMoveCustomText?: (id: string, x: number, y: number) => void;
}

function textCss(style: SaveTheDateTextStyle): React.CSSProperties {
  return {
    fontFamily: `'${style.fontFamily}', Georgia, serif`,
    fontSize: `${style.fontSize}px`,
    color: style.color,
    fontWeight: style.fontWeight,
    textAlign: style.textAlign,
    lineHeight: style.lineHeight,
    letterSpacing: `${style.letterSpacing}em`,
    fontStyle: style.italic ? 'italic' : 'normal',
    textTransform: style.uppercase ? 'uppercase' : 'none',
    ...(style.offsetX || style.offsetY
      ? { transform: `translate(${style.offsetX ?? 0}px, ${style.offsetY ?? 0}px)` }
      : {}),
  };
}

function photoShapeCss(
  shape: NonNullable<SaveTheDateCustomizationConfig['photo']>['frameShape'],
): React.CSSProperties {
  switch (shape) {
    case 'circle':
      return { borderRadius: '9999px', width: '92px', height: '92px' };
    case 'oval':
      return { borderRadius: '9999px', width: '84px', height: '108px' };
    case 'arch':
      return { borderRadius: '999px 999px 8px 8px', width: '88px', height: '112px' };
    case 'polaroid':
      return { borderRadius: '4px', width: '92px', height: '92px', padding: '4px 4px 14px', backgroundColor: '#FFFFFF' };
    case 'rect':
    default:
      return { borderRadius: '10px', width: '102px', height: '84px' };
  }
}

export function SaveTheDateRenderer({
  data,
  config,
  cardRef,
  scale = 1,
  className = '',
  frameless = false,
  showSafeGuides = false,
  interactiveAudio = true,
  qrUrl = null,
  editable = false,
  onMoveElement,
  onMoveCustomText,
}: SaveTheDateRendererProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const localCanvasRef = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const { background, decorations, typography, couple, visibility, labels, layout, photo, customTexts = [] } = config;

  const dims = resolveSaveTheDateDimensions(layout);
  const baseWidth = dims.canvasWidth;
  const baseHeight = dims.canvasHeight;

  const dateParts = formatSaveTheDateParts(data.weddingDate);
  const orderedCouple = resolveOrderedCoupleNames({
    brideName: data.brideName,
    groomName: data.groomName,
    hostSide: data.hostSide,
    coupleNameOrder: data.coupleNameOrder,
  });
  const hasAnyName = Boolean(data.groomName?.trim() || data.brideName?.trim());
  const firstDisplay = hasAnyName ? orderedCouple.firstName : 'Bride';
  const secondDisplay = hasAnyName ? orderedCouple.secondName : 'Groom';
  const groomDisplay = firstDisplay;
  const brideDisplay = secondDisplay;

  const daysRemaining = useMemo(() => {
    if (!dateParts) return null;
    const targetMs = new Date(`${dateParts.isoDate}T12:00:00Z`).getTime();
    const nowMs = Date.now();
    const diffDays = Math.ceil((targetMs - nowMs) / (24 * 60 * 60 * 1000));
    return diffDays > 0 ? diffDays : 0;
  }, [dateParts]);

  useEffect(() => {
    let cancelled = false;
    if (!qrUrl || !layout.showQrOnExport) {
      setQrDataUrl(null);
      return;
    }
    import('qrcode')
      .then((QRCode) =>
        QRCode.toDataURL(qrUrl, {
          width: 120,
          margin: 1,
          color: { dark: '#231820', light: '#FFFFFF' },
        }),
      )
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [qrUrl, layout.showQrOnExport]);

  const startPointerDrag = (
    e: React.PointerEvent,
    locked: boolean | undefined,
    onMove?: (x: number, y: number) => void,
  ) => {
    if (!editable || locked || !onMove) return;
    const canvas = (cardRef?.current || localCanvasRef.current);
    if (!canvas) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = canvas.getBoundingClientRect();
    const onPointerMove = (moveEv: PointerEvent) => {
      const pctX = ((moveEv.clientX - rect.left) / Math.max(rect.width, 1)) * 100 - 50;
      const pctY = ((moveEv.clientY - rect.top) / Math.max(rect.height, 1)) * 100 - 50;
      onMove(
        Math.round(Math.max(-46, Math.min(46, pctX))),
        Math.round(Math.max(-46, Math.min(46, pctY))),
      );
    };
    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const bgStyle: React.CSSProperties =
    background.mode === 'solid'
      ? { backgroundColor: background.color }
      : {
          backgroundImage: `linear-gradient(${background.gradientAngle}deg, ${background.color}, ${background.gradientTo})`,
          backgroundColor: background.color,
        };

  const textureClass =
    background.texture && background.texture !== 'none'
      ? `std-texture-${background.texture}`
      : '';

  const borderStyleCss: React.CSSProperties =
    decorations.borderStyle === 'none'
      ? {}
      : decorations.borderStyle === 'double'
        ? {
            border: `3px double ${decorations.borderColor}`,
          }
        : decorations.borderStyle === 'dashed'
          ? {
              border: `1.5px dashed ${decorations.borderColor}`,
            }
          : decorations.borderStyle === 'ornate'
            ? {
                border: `2px solid ${decorations.borderColor}`,
                boxShadow: `inset 0 0 0 5px transparent, inset 0 0 0 6px ${decorations.borderColor}88`,
              }
            : {
                border: `1px solid ${decorations.borderColor}`,
              };

  const locationParts = [data.city, data.state].filter((v) => v && v.trim()).join(', ');
  const fullAddress = [
    data.venueAddress?.trim(),
    locationParts,
    data.pinCode?.trim(),
  ]
    .filter(Boolean)
    .join(' • ');

  const shouldShowTime = Boolean(visibility.showTime && data.showTime !== false && data.weddingTime?.trim());
  const shouldShowVenue = Boolean(visibility.showVenue && data.venueName?.trim());
  const shouldShowAddress = Boolean(visibility.showAddress && fullAddress);

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  };

  const renderInnerCard = (
    <div
      ref={(el) => {
        localCanvasRef.current = el;
        if (cardRef && 'current' in cardRef) {
          (cardRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
        }
      }}
      style={{
        width: `${baseWidth}px`,
        height: `${baseHeight}px`,
        ...bgStyle,
      }}
      className={`std-card-shell std-print-area ${frameless ? 'shadow-none' : 'shadow-xl'} ${textureClass} ${className}`}
      data-testid="std-card-canvas"
    >
      {/* Background image layer */}
      {background.imageUrl && (
        <>
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `url(${background.imageUrl})`,
              backgroundSize: `${background.imageScale}%`,
              backgroundPosition: `${background.imagePosX}% ${background.imagePosY}%`,
              backgroundRepeat: 'no-repeat',
              zIndex: 0,
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: background.color,
              opacity: background.imageOverlayOpacity,
              zIndex: 1,
            }}
          />
        </>
      )}

      {/* Ornamental border frame */}
      {decorations.borderStyle !== 'none' && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: `${decorations.borderInset}px`,
            pointerEvents: 'none',
            zIndex: 2,
            borderRadius: '4px',
            ...borderStyleCss,
          }}
        />
      )}

      {/* Floral / ornamental corners */}
      <CornerOrnaments
        styleKind={decorations.cornerStyle}
        color={decorations.cornerColor}
        accentColor={decorations.cornerAccentColor}
        scale={decorations.cornerScale}
        opacity={decorations.cornerOpacity}
      />

      {/* User-added decorative elements */}
      {decorations.elements
        .filter((el) => el.visible !== false)
        .map((el) => (
          <div
            key={el.id}
            onPointerDown={(ev) =>
              startPointerDrag(ev, el.locked, (nx, ny) => onMoveElement?.(el.id, nx, ny))
            }
            title={editable ? (el.locked ? 'Locked element' : 'Drag to move element') : undefined}
            style={{
              position: 'absolute',
              left: `${50 + Math.max(-46, Math.min(46, el.x))}%`,
              top: `${50 + Math.max(-46, Math.min(46, el.y))}%`,
              transform: `translate(-50%, -50%) scale(${el.scale}) rotate(${el.rotation}deg)`,
              opacity: el.opacity,
              pointerEvents: editable && !el.locked ? 'auto' : 'none',
              cursor: editable && !el.locked ? 'grab' : 'default',
              zIndex: el.zIndex ?? 6,
            }}
          >
            <DecorativeElementIcon element={el} />
          </div>
        ))}

      {/* Custom added text layers */}
      {customTexts
        .filter((blk) => blk.visible !== false && blk.text.trim())
        .map((blk) => (
          <div
            key={blk.id}
            onPointerDown={(ev) =>
              startPointerDrag(ev, blk.locked, (nx, ny) => onMoveCustomText?.(blk.id, nx, ny))
            }
            style={{
              position: 'absolute',
              left: `${50 + Math.max(-46, Math.min(46, blk.x))}%`,
              top: `${50 + Math.max(-46, Math.min(46, blk.y))}%`,
              transform: `translate(-50%, -50%) rotate(${blk.rotation}deg)`,
              opacity: blk.opacity,
              fontFamily: `'${blk.fontFamily}', Georgia, serif`,
              fontSize: `${blk.fontSize}px`,
              color: blk.color,
              fontWeight: blk.fontWeight,
              textAlign: blk.textAlign,
              maxWidth: `${Math.round(baseWidth * 0.78)}px`,
              whiteSpace: 'pre-wrap',
              pointerEvents: editable && !blk.locked ? 'auto' : 'none',
              cursor: editable && !blk.locked ? 'grab' : 'default',
              zIndex: blk.zIndex ?? 14,
            }}
          >
            {blk.text}
          </div>
        ))}

      {/* Optional RSVP QR Code for Downloadable Cards */}
      {qrDataUrl && layout.showQrOnExport && (
        <div
          className="absolute bottom-3 right-3 z-20 flex flex-col items-center rounded-md border bg-white/95 p-1 shadow-sm"
          style={{ borderColor: decorations.borderColor }}
        >
          <img src={qrDataUrl} alt="Scan to RSVP" className="h-11 w-11" />
          <span className="mt-0.5 text-[7px] font-bold uppercase tracking-wider text-ink-800">
            Scan RSVP
          </span>
        </div>
      )}

      {/* Optional background music button */}
      {interactiveAudio && visibility.showMusicToggle && data.backgroundMusicUrl && (
        <>
          <audio ref={audioRef} src={data.backgroundMusicUrl} loop preload="none" />
          <button
            type="button"
            onClick={toggleMusic}
            aria-label={playing ? 'Mute background music' : 'Play background music'}
            className="absolute right-4 top-4 z-30 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-ink-900 shadow-sm backdrop-blur transition hover:bg-white"
          >
            {playing ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
        </>
      )}

      {/* Safe area guide overlay (editor only) */}
      {(showSafeGuides || (editable && layout.showSafeGuides)) && (
        <div className="std-safe-guides" />
      )}

      {/* Specialized layout composition OR classic framed vertical layout */}
      {layout.composition && SPECIAL_COMPOSITIONS.has(layout.composition) ? (
        <SpecialCompositionBody
          ctx={{
            groomDisplay,
            brideDisplay,
            initials: `${(groomDisplay[0] || 'G').toUpperCase()} & ${(brideDisplay[0] || 'B').toUpperCase()}`,
            groomCode: (groomDisplay.replace(/[^a-zA-Z]/g, '').slice(0, 3) || 'LVU').toUpperCase(),
            cityCode: ((data.city || data.venueName || 'WED').replace(/[^a-zA-Z]/g, '').slice(0, 3) || 'WED').toUpperCase(),
            dateParts,
            fullAddress,
            venueName: data.venueName || '',
            weddingTime: data.weddingTime || '',
            introMessage: data.introMessage || '',
            message: data.message || '',
            familyNames: data.familyNames || '',
            contactDetails: data.contactDetails || '',
            shouldShowTime,
            shouldShowVenue,
            shouldShowAddress,
            config,
            textCss,
          }}
        />
      ) : (
      <div
        className="relative z-10 flex h-full w-full flex-col items-center justify-between"
        style={{
          paddingLeft: `${layout.paddingX}px`,
          paddingRight: `${layout.paddingX}px`,
          paddingTop: `${layout.paddingY}px`,
          paddingBottom: `${layout.paddingY}px`,
          transform: `translateY(${layout.contentOffsetY}px)`,
        }}
      >
        {/* TOP: Heading, Monogram & Intro */}
        <div className="flex w-full flex-col items-center gap-1.5">
          {labels.monogramText?.trim() && (
            <span
              className="inline-flex h-8 min-w-[32px] items-center justify-center rounded-full border px-2 font-serif text-xs font-semibold"
              style={{
                borderColor: decorations.borderColor,
                color: typography.heading.color,
              }}
            >
              {labels.monogramText.trim()}
            </span>
          )}
          {visibility.showHeading && typography.heading.visible !== false && (
            <p style={textCss(typography.heading)} data-testid="std-heading">
              {labels.headingText || 'Save the Date'}
            </p>
          )}
          {decorations.showDivider && (
            <div
              aria-hidden="true"
              className="my-0.5 flex items-center justify-center gap-2"
              style={{ opacity: 0.7 }}
            >
              <span
                className="h-px w-8"
                style={{ backgroundColor: decorations.borderColor }}
              />
              <span
                className="h-1.5 w-1.5 rotate-45"
                style={{ backgroundColor: couple.separatorColor }}
              />
              <span
                className="h-px w-8"
                style={{ backgroundColor: decorations.borderColor }}
              />
            </div>
          )}
          {visibility.showIntro && data.introMessage?.trim() && (
            <p
              style={{
                ...textCss(typography.message),
                fontSize: `${Math.max(11, typography.message.fontSize - 3)}px`,
                opacity: 0.9,
              }}
            >
              {data.introMessage}
            </p>
          )}
        </div>

        {/* CENTER: Wreath / Arch surrounding Couple Names */}
        <div className="relative flex w-full flex-1 items-center justify-center py-2">
          {/* Wreath or custom floral image */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            style={{
              transform: `scale(${decorations.wreathScale}) rotate(${decorations.wreathRotation}deg)`,
              opacity: decorations.wreathOpacity,
            }}
          >
            {decorations.customFloralImageUrl ? (
              <img
                src={decorations.customFloralImageUrl}
                alt=""
                className="h-[260px] w-[260px] object-contain"
                draggable={false}
              />
            ) : (
              <div className={layout.orientation === 'square' ? 'h-[235px] w-[265px]' : 'h-[275px] w-[310px]'}>
                <WreathArtwork
                  styleKind={decorations.wreathStyle}
                  color={decorations.wreathColor}
                  accentColor={decorations.wreathAccentColor}
                />
              </div>
            )}
          </div>

          {/* Couple photograph(s) + couple names focal point */}
          <div
            className="relative z-10 flex w-full flex-col gap-2 px-6"
            style={{
              alignItems:
                couple.alignment === 'left'
                  ? 'flex-start'
                  : couple.alignment === 'right'
                    ? 'flex-end'
                    : 'center',
              textAlign: couple.alignment,
            }}
          >
            {photo?.visible && photo.imageUrl && (
              <div className="flex items-center justify-center gap-2">
                <div
                  className="overflow-hidden border shadow-sm"
                  style={{
                    ...photoShapeCss(photo.frameShape),
                    borderColor: decorations.borderColor,
                  }}
                >
                  <img
                    src={photo.imageUrl}
                    alt={`${firstDisplay} & ${secondDisplay}`}
                    className="h-full w-full object-cover"
                    style={{
                      objectPosition: `${photo.posX}% ${photo.posY}%`,
                      transform: `scale(${photo.scale <= 5 ? photo.scale : photo.scale / 100})`,
                      filter: photo.grayscale ? 'grayscale(100%)' : 'none',
                    }}
                  />
                </div>
                {(photo.layoutMode === 'duo-side' || photo.layoutMode === 'duo-arch') &&
                  photo.secondaryImageUrl && (
                    <div
                      className="overflow-hidden border shadow-sm"
                      style={{
                        ...photoShapeCss(photo.layoutMode === 'duo-arch' ? 'arch' : photo.frameShape),
                        borderColor: decorations.borderColor,
                      }}
                    >
                      <img
                        src={photo.secondaryImageUrl}
                        alt=""
                        className="h-full w-full object-cover"
                        style={{
                          objectPosition: `${photo.posX}% ${photo.posY}%`,
                          transform: `scale(${photo.scale <= 5 ? photo.scale : photo.scale / 100})`,
                          filter: photo.grayscale ? 'grayscale(100%)' : 'none',
                        }}
                      />
                    </div>
                  )}
              </div>
            )}

            {visibility.showCoupleNames !== false && typography.coupleNames.visible !== false && (couple.layout === 'inline' ? (
              <p style={textCss(typography.coupleNames)} data-testid="std-couple-names">
                <span>{groomDisplay}</span>
                {brideDisplay ? (
                  <>
                    {' '}
                    <span
                      style={{
                        color: couple.separatorColor,
                        fontSize: `${couple.separatorSize}px`,
                        fontFamily: `'Cormorant Garamond', Georgia, serif`,
                        fontStyle: 'italic',
                      }}
                    >
                      {couple.separator || '&'}
                    </span>{' '}
                    <span>{brideDisplay}</span>
                  </>
                ) : null}
              </p>
            ) : (
              <div
                className="flex flex-col"
                style={{
                  alignItems:
                    couple.alignment === 'left'
                      ? 'flex-start'
                      : couple.alignment === 'right'
                        ? 'flex-end'
                        : 'center',
                }}
                data-testid="std-couple-names"
              >
                <span
                  style={{
                    ...textCss(typography.coupleNames),
                    transform: `translateY(${couple.groomOffsetY}px)`,
                    display: 'block',
                  }}
                >
                  {groomDisplay}
                </span>
                {brideDisplay && (
                  <>
                    <span
                      style={{
                        fontFamily: `'Cormorant Garamond', Georgia, serif`,
                        fontStyle: 'italic',
                        fontSize: `${couple.separatorSize}px`,
                        color: couple.separatorColor,
                        lineHeight: 0.95,
                        margin: '2px 0',
                      }}
                    >
                      {couple.separator || '&'}
                    </span>
                    <span
                      style={{
                        ...textCss(typography.coupleNames),
                        transform: `translateY(${couple.brideOffsetY}px)`,
                        display: 'block',
                      }}
                    >
                      {brideDisplay}
                    </span>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* MIDDLE + BOTTOM: Message, Date & Venue */}
        <div className="flex w-full flex-col items-center gap-3">
          {visibility.showMessage && typography.message.visible !== false && data.message?.trim() && (
            <p
              className="max-w-[290px]"
              style={textCss(typography.message)}
              data-testid="std-message"
            >
              {data.message}
            </p>
          )}

          {/* Optional Countdown chip */}
          {visibility.showCountdown && daysRemaining !== null && (
            <span
              className="rounded-full border px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em]"
              style={{
                borderColor: decorations.borderColor,
                color: typography.heading.color,
              }}
              data-testid="std-countdown"
            >
              {daysRemaining === 0 ? 'Celebrating Today' : `${daysRemaining} Days to Go`}
            </span>
          )}

          {/* Date showcase */}
          {visibility.showDate !== false && typography.date.visible !== false && (dateParts ? (
            layout.dateLayout === 'editorial-bar' ? (
              <div className="flex items-center justify-center gap-3.5 py-1" data-testid="std-date">
                {visibility.showDayOfWeek && (
                  <span
                    className="border-y px-2 py-1 text-[10px] font-medium uppercase tracking-[0.2em]"
                    style={{
                      borderColor: decorations.borderColor,
                      color: typography.venue.color,
                      fontFamily: `'${typography.venue.fontFamily}', sans-serif`,
                    }}
                  >
                    {dateParts.dayOfWeekShort}
                  </span>
                )}
                <div className="flex flex-col items-center">
                  <span
                    className="text-[10px] font-semibold uppercase tracking-[0.24em]"
                    style={{
                      color: typography.heading.color,
                      fontFamily: `'${typography.venue.fontFamily}', sans-serif`,
                    }}
                  >
                    {dateParts.monthLong}
                  </span>
                  <span style={textCss(typography.date)}>{dateParts.dayNumber}</span>
                </div>
                <span
                  className="border-y px-2 py-1 text-[10px] font-medium uppercase tracking-[0.2em]"
                  style={{
                    borderColor: decorations.borderColor,
                    color: typography.venue.color,
                    fontFamily: `'${typography.venue.fontFamily}', sans-serif`,
                  }}
                >
                  {dateParts.year}
                </span>
              </div>
            ) : layout.dateLayout === 'split-columns' ? (
              <div
                className="flex items-center justify-center gap-4 border-y px-4 py-2"
                style={{ borderColor: decorations.borderColor }}
                data-testid="std-date"
              >
                <div className="text-right">
                  {visibility.showDayOfWeek && (
                    <p
                      className="text-[9.5px] uppercase tracking-[0.2em]"
                      style={{
                        color: typography.venue.color,
                        fontFamily: `'${typography.venue.fontFamily}', sans-serif`,
                      }}
                    >
                      {dateParts.dayOfWeek}
                    </p>
                  )}
                  <p
                    className="text-[11px] font-semibold uppercase tracking-[0.22em]"
                    style={{
                      color: typography.heading.color,
                      fontFamily: `'${typography.venue.fontFamily}', sans-serif`,
                    }}
                  >
                    {dateParts.monthLong}
                  </p>
                </div>
                <span style={{ ...textCss(typography.date), lineHeight: 0.9 }}>
                  {dateParts.dayNumber}
                </span>
                <div className="text-left">
                  <p
                    className="text-[12px] font-semibold tracking-[0.18em]"
                    style={{
                      color: typography.date.color,
                      fontFamily: `'${typography.venue.fontFamily}', sans-serif`,
                    }}
                  >
                    {dateParts.year}
                  </p>
                </div>
              </div>
            ) : layout.dateLayout === 'pill-badge' ? (
              <div
                className="rounded-full border px-5 py-2 text-center"
                style={{
                  borderColor: decorations.borderColor,
                  backgroundColor: `${decorations.borderColor}14`,
                }}
                data-testid="std-date"
              >
                <p style={{ ...textCss(typography.date), fontSize: `${Math.max(18, typography.date.fontSize * 0.56)}px` }}>
                  {dateParts.dayNumber} · {dateParts.monthShort.toUpperCase()} · {dateParts.year}
                </p>
                {visibility.showDayOfWeek && (
                  <p
                    className="mt-0.5 text-[9.5px] uppercase tracking-[0.24em]"
                    style={{
                      color: typography.heading.color,
                      fontFamily: `'${typography.venue.fontFamily}', sans-serif`,
                    }}
                  >
                    {dateParts.dayOfWeek}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center" data-testid="std-date">
                {visibility.showDayOfWeek && (
                  <span
                    className="text-[10px] uppercase tracking-[0.26em]"
                    style={{
                      color: typography.heading.color,
                      fontFamily: `'${typography.venue.fontFamily}', sans-serif`,
                    }}
                  >
                    {dateParts.dayOfWeek}
                  </span>
                )}
                <span style={textCss(typography.date)}>
                  {dateParts.dayNumber} {dateParts.monthShort} {dateParts.year}
                </span>
              </div>
            )
          ) : (
            <p
              className="text-xs italic opacity-60"
              style={{ color: typography.venue.color }}
            >
              Select wedding date
            </p>
          ))}

          {/* Time & Venue */}
          {(shouldShowTime || shouldShowVenue || shouldShowAddress) && (
            <div className="flex flex-col items-center gap-0.5" data-testid="std-venue">
              {shouldShowTime && (
                <p style={textCss(typography.venue)}>
                  {labels.timePrefix ? `${labels.timePrefix} ` : ''}
                  {data.weddingTime}
                </p>
              )}
              {shouldShowVenue && (
                <p
                  style={{
                    ...textCss(typography.venue),
                    fontWeight: 700,
                  }}
                >
                  {labels.venuePrefix ? `${labels.venuePrefix} ` : ''}
                  {data.venueName}
                </p>
              )}
              {shouldShowAddress && (
                <p
                  style={{
                    ...textCss(typography.venue),
                    fontSize: `${Math.max(9.5, typography.venue.fontSize - 1)}px`,
                    opacity: 0.85,
                  }}
                >
                  {fullAddress}
                </p>
              )}
            </div>
          )}

          {/* FOOTER */}
          <div className="flex flex-col items-center gap-0.5 pt-1">
            {visibility.showFamilyNames && data.familyNames?.trim() && (
              <p style={textCss(typography.footer)}>{data.familyNames}</p>
            )}
            {visibility.showContactDetails && data.contactDetails?.trim() && (
              <p
                style={{
                  ...textCss(typography.footer),
                  fontSize: `${Math.max(9.5, typography.footer.fontSize - 1.5)}px`,
                  opacity: 0.85,
                }}
              >
                {data.contactDetails}
              </p>
            )}
            {visibility.showFormalToFollow && (labels.formalToFollowText?.trim() || labels.footerNote?.trim()) ? (
              <p
                style={{
                  ...textCss(typography.footer),
                  fontSize: `${Math.max(9.5, typography.footer.fontSize - 1.5)}px`,
                  opacity: 0.78,
                }}
              >
                {labels.formalToFollowText?.trim() || labels.footerNote}
              </p>
            ) : (
              labels.footerNote?.trim() && (
                <p
                  style={{
                    ...textCss(typography.footer),
                    fontSize: `${Math.max(9.5, typography.footer.fontSize - 1.5)}px`,
                    opacity: 0.78,
                  }}
                >
                  {labels.footerNote}
                </p>
              )
            )}
          </div>
        </div>
      </div>
      )}
    </div>
  );

  if (scale === 1) {
    return renderInnerCard;
  }

  return (
    <div
      style={{
        width: `${Math.floor(baseWidth * scale)}px`,
        height: `${Math.floor(baseHeight * scale)}px`,
        position: 'relative',
        flexShrink: 0,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          width: `${baseWidth}px`,
          height: `${baseHeight}px`,
        }}
      >
        {renderInnerCard}
      </div>
    </div>
  );
}
