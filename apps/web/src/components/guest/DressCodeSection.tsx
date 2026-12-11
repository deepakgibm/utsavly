'use client';

import React from 'react';
import { Calendar, Clock, Palette, Shirt, Sparkles } from 'lucide-react';
import { ScheduleFunctionItem } from './FunctionScheduleSection';

interface Swatch {
  label: string;
  hex: string;
}

function inferSwatches(dressCode: string, fallbackAccent: string, fallbackPrimary: string): Swatch[] {
  const lower = dressCode.toLowerCase();
  const swatches: Swatch[] = [];

  if (lower.includes('yellow') || lower.includes('marigold') || lower.includes('haldi')) {
    swatches.push({ label: 'Marigold', hex: '#F59E0B' }, { label: 'Saffron', hex: '#FBBF24' });
  }
  if (lower.includes('green') || lower.includes('emerald') || lower.includes('sage') || lower.includes('mehendi')) {
    swatches.push({ label: 'Emerald', hex: '#15803D' }, { label: 'Sage', hex: '#84A98C' });
  }
  if (lower.includes('red') || lower.includes('crimson') || lower.includes('maroon') || lower.includes('traditional') || lower.includes('ethnic')) {
    swatches.push({ label: 'Crimson', hex: '#8A1C33' }, { label: 'Antique Gold', hex: '#C69749' });
  }
  if (lower.includes('pastel') || lower.includes('blush') || lower.includes('pink') || lower.includes('rose')) {
    swatches.push({ label: 'Blush Rose', hex: '#E8A5B2' }, { label: 'Champagne', hex: '#E6D3B3' });
  }
  if (lower.includes('indo-western') || lower.includes('cocktail') || lower.includes('glam') || lower.includes('formal') || lower.includes('evening')) {
    swatches.push({ label: 'Midnight', hex: '#1E293B' }, { label: 'Jewel Plum', hex: '#581C87' });
  }
  if (lower.includes('white') || lower.includes('ivory') || lower.includes('cream')) {
    swatches.push({ label: 'Warm Ivory', hex: '#F5EFE6' }, { label: 'Champagne', hex: '#C69749' });
  }

  if (swatches.length === 0) {
    swatches.push({ label: 'Festive Primary', hex: fallbackPrimary }, { label: 'Gold Accent', hex: fallbackAccent });
  }

  return swatches.slice(0, 3);
}

function inferAttireGuidance(dressCode: string): string {
  const lower = dressCode.toLowerCase();
  if (lower.includes('indo-western') || lower.includes('cocktail')) {
    return 'Flowy lehengas, sequined sarees, bandhgalas, or sleek cocktail suits work wonderfully.';
  }
  if (lower.includes('formal') || lower.includes('black tie') || lower.includes('western')) {
    return 'Evening gowns, tailored suits, tuxedos, or refined festive sarees are ideal.';
  }
  if (lower.includes('casual') || lower.includes('smart')) {
    return 'Comfortable daytime silhouettes, linen shirts, sundresses, or light kurtas.';
  }
  return 'Traditional Indian ethnic wear such as kurtas, sarees, anarkalis, or festive lehengas.';
}

export function DressCodeSection({
  functions,
  timezone = 'Asia/Kolkata',
  primaryColor,
  secondaryColor,
  accentColor,
  surfaceColor,
  textColor,
}: {
  functions: ScheduleFunctionItem[];
  timezone?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
}) {
  const styledFunctions = functions.filter((fn) =>
    Boolean(
      fn.dressCode?.trim() ||
        fn.dressCodeTitle?.trim() ||
        fn.dressCodeColors?.trim() ||
        fn.dressCodeDescription?.trim() ||
        (fn.dressCodeImages && fn.dressCodeImages.length > 0),
    ),
  );
  if (styledFunctions.length === 0) return null;

  return (
    <section id="dress-code-section" className="space-y-4 scroll-mt-16">
      <div className="text-center">
        <div
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em]"
          style={{ color: secondaryColor }}
        >
          <Palette className="h-3.5 w-3.5" style={{ color: accentColor }} />
          <span>What to Wear</span>
        </div>
        <h2 className="mt-1 font-serif text-3xl font-semibold" style={{ color: primaryColor }}>
          Dress Code &amp; Attire Guide
        </h2>
        <p className="mt-1 text-sm opacity-75" style={{ color: textColor }}>
          Suggested palettes, attire inspiration, and preparation notes for each celebration
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {styledFunctions.map((fn) => {
          const titleLabel = fn.dressCodeTitle?.trim() || fn.dressCode?.trim() || 'Festive Attire';
          const colorHint = fn.dressCodeColors?.trim();
          const swatchSeed = [colorHint, fn.dressCode, fn.dressCodeTitle].filter(Boolean).join(' ');
          const swatches = inferSwatches(swatchSeed, accentColor, primaryColor);
          const guidance =
            fn.dressCodeDescription?.trim() || inferAttireGuidance(swatchSeed || titleLabel);
          const images = (fn.dressCodeImages || []).filter((u) => Boolean(u && u.trim()));

          let formattedFnDate = '';
          try {
            formattedFnDate = new Intl.DateTimeFormat('en-IN', {
              timeZone: timezone || 'Asia/Kolkata',
              day: 'numeric',
              month: 'short',
            }).format(new Date(fn.functionDate));
          } catch {
            formattedFnDate = '';
          }

          return (
            <article
              key={`dress-${fn.id}`}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border p-5 shadow-card"
              style={{
                backgroundColor: surfaceColor,
                borderColor: `${accentColor}55`,
              }}
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: secondaryColor }}>
                      {fn.title}
                    </p>
                    <h3 className="mt-1 inline-flex items-center gap-1.5 font-serif text-xl font-semibold" style={{ color: primaryColor }}>
                      <Shirt className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
                      {titleLabel}
                    </h3>
                  </div>
                  {(formattedFnDate || fn.startTime) && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium opacity-80"
                      style={{ borderColor: `${accentColor}44`, color: textColor }}
                    >
                      <Calendar className="h-3 w-3" style={{ color: accentColor }} />
                      {formattedFnDate}
                      {fn.startTime ? (
                        <>
                          {' '}• <Clock className="h-3 w-3" style={{ color: accentColor }} /> {fn.startTime}
                        </>
                      ) : null}
                    </span>
                  )}
                </div>

                {colorHint && (
                  <p className="mt-2 text-xs font-semibold" style={{ color: secondaryColor }}>
                    Recommended Colours: <span className="font-medium text-ink-900">{colorHint}</span>
                  </p>
                )}

                <p className="mt-2 text-sm leading-relaxed opacity-85" style={{ color: textColor }}>
                  {guidance}
                </p>

                {images.length > 0 && (
                  <div
                    className={`mt-3 grid gap-2 ${
                      images.length === 1
                        ? 'grid-cols-1'
                        : images.length === 2
                          ? 'grid-cols-2'
                          : 'grid-cols-3'
                    }`}
                  >
                    {images.map((src, idx) => (
                      <div
                        key={`${fn.id}-img-${idx}`}
                        className="overflow-hidden rounded-xl border bg-ivory-50"
                        style={{ borderColor: `${accentColor}44` }}
                      >
                        <img
                          src={src}
                          alt={`${fn.title} attire reference ${idx + 1}`}
                          loading="lazy"
                          className={`w-full object-cover ${
                            images.length === 1 ? 'h-48 sm:h-52' : 'h-32 sm:h-36'
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {fn.publishedNotes && (
                  <p className="mt-2.5 inline-flex items-start gap-1.5 text-xs italic opacity-75" style={{ color: textColor }}>
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
                    <span>{fn.publishedNotes}</span>
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3" style={{ borderColor: `${accentColor}33` }}>
                <span className="text-[11px] font-semibold uppercase tracking-wider opacity-85">
                  Palette:
                </span>
                {swatches.map((sw) => (
                  <span
                    key={sw.label}
                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
                    style={{ borderColor: `${accentColor}44`, color: textColor }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: sw.hex }}
                    />
                    {sw.label}
                  </span>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
