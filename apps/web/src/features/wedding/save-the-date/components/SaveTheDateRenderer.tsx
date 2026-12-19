'use client';

import React, { useRef, useState } from 'react';
import {
  formatSaveTheDateParts,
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
  showSafeGuides?: boolean;
  interactiveAudio?: boolean;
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
  };
}

export function SaveTheDateRenderer({
  data,
  config,
  cardRef,
  scale = 1,
  className = '',
  showSafeGuides = false,
  interactiveAudio = true,
}: SaveTheDateRendererProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  const { background, decorations, typography, couple, visibility, labels, layout } = config;

  const baseWidth = layout.orientation === 'story' ? 396 : 420;
  const baseHeight =
    layout.orientation === 'square' ? 420 : layout.orientation === 'story' ? 704 : 588;

  const dateParts = formatSaveTheDateParts(data.weddingDate);
  const groomDisplay = (data.groomName || '').trim() || 'Groom';
  const brideDisplay = (data.brideName || '').trim() || 'Bride';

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
      ref={cardRef}
      style={{
        width: `${baseWidth}px`,
        height: `${baseHeight}px`,
        ...bgStyle,
      }}
      className={`std-card-shell std-print-area shadow-xl ${textureClass} ${className}`}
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
            style={{
              position: 'absolute',
              left: `${50 + Math.max(-46, Math.min(46, el.x))}%`,
              top: `${50 + Math.max(-46, Math.min(46, el.y))}%`,
              transform: `translate(-50%, -50%) scale(${el.scale}) rotate(${el.rotation}deg)`,
              opacity: el.opacity,
              pointerEvents: 'none',
              zIndex: el.zIndex ?? 6,
            }}
          >
            <DecorativeElementIcon element={el} />
          </div>
        ))}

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
      {(showSafeGuides || layout.showSafeGuides) && <div className="std-safe-guides" />}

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
        {/* TOP: Heading & Intro */}
        <div className="flex w-full flex-col items-center gap-1.5">
          {visibility.showHeading && (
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

          {/* Couple names focal point */}
          <div
            className="relative z-10 flex w-full flex-col px-6"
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
            {couple.layout === 'inline' ? (
              <p style={textCss(typography.coupleNames)} data-testid="std-couple-names">
                <span>{groomDisplay}</span>{' '}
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
              </div>
            )}
          </div>
        </div>

        {/* MIDDLE + BOTTOM: Message, Date & Venue */}
        <div className="flex w-full flex-col items-center gap-3">
          {visibility.showMessage && data.message?.trim() && (
            <p
              className="max-w-[290px]"
              style={textCss(typography.message)}
              data-testid="std-message"
            >
              {data.message}
            </p>
          )}

          {/* Date showcase */}
          {dateParts ? (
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
          )}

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
            {labels.footerNote?.trim() && (
              <p
                style={{
                  ...textCss(typography.footer),
                  fontSize: `${Math.max(9.5, typography.footer.fontSize - 1.5)}px`,
                  opacity: 0.78,
                }}
              >
                {labels.footerNote}
              </p>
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
        width: `${Math.round(baseWidth * scale)}px`,
        height: `${Math.round(baseHeight * scale)}px`,
        position: 'relative',
        flexShrink: 0,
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
