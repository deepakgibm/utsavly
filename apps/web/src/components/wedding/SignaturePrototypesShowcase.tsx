'use client';

import React, { useState } from 'react';
import {
  applyEnvelopePrototypePreset,
  BONUS_FORMAT_PROTOTYPES,
  EnvelopeDesignConfig,
  EnvelopePrototypePreset,
  SIGNATURE_ENVELOPE_PROTOTYPES,
} from '@utsavly/shared';
import { Check, Eye, MailOpen, Sparkles } from 'lucide-react';
import { LuxuryObjectPresentation, SceneBackdropLayer } from './LuxuryPresentationStage';

export function SignaturePrototypesShowcase({
  currentEnvelope,
  coupleNames,
  mainEventDate,
  timezone = 'Asia/Kolkata',
  onApplyPrototype,
}: {
  currentEnvelope: EnvelopeDesignConfig;
  coupleNames: string;
  mainEventDate?: string | null;
  timezone?: string;
  onApplyPrototype: (next: EnvelopeDesignConfig) => void;
}) {
  const [testingProtoId, setTestingProtoId] = useState<string | null>(null);

  const renderPrototypeCard = (proto: EnvelopePrototypePreset) => {
    const protoConfig = applyEnvelopePrototypePreset(currentEnvelope, proto);
    const isActive = currentEnvelope.prototypeId === proto.id;
    const isOpen = testingProtoId === proto.id;

    return (
      <div
        key={proto.id}
        className={`group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-all ${
          isActive
            ? 'border-maroon-800 ring-2 ring-maroon-800/25'
            : 'border-ivory-300 hover:border-gold-400 hover:shadow-md'
        }`}
      >
        {/* Actual Live Rendered Visual Scene + 3D Object Preview */}
        <div className="relative flex h-[300px] items-center justify-center overflow-hidden bg-stone-900 p-4">
          <SceneBackdropLayer scene={protoConfig.scene} fallbackColor={protoConfig.backColor} />
          <div className="relative z-10 w-full origin-center scale-[0.72]">
            <LuxuryObjectPresentation
              envelope={protoConfig}
              coupleNames={coupleNames}
              mainEventDate={mainEventDate}
              timezone={timezone}
              side="front"
              isOpen={isOpen}
              compact
            />
          </div>
          <span className="absolute left-3 top-3 z-20 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-amber-100 backdrop-blur-xs">
            {proto.badge}
          </span>
          <button
            type="button"
            onClick={() => setTestingProtoId(isOpen ? null : proto.id)}
            className="absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-maroon-900 shadow hover:bg-white"
          >
            <MailOpen className="h-3 w-3" />
            {isOpen ? 'Close' : 'Test Open'}
          </button>
        </div>

        {/* Metadata & Apply */}
        <div className="flex flex-1 flex-col justify-between p-4">
          <div>
            <h4 className="font-serif text-base font-semibold text-maroon-900">{proto.title}</h4>
            <p className="mt-1 text-xs leading-relaxed text-ink-600">{proto.tagline}</p>
            <div className="mt-2.5 flex flex-wrap gap-1 text-[10px] font-medium text-ink-700">
              <span className="rounded-md bg-ivory-100 px-2 py-0.5 capitalize">
                Object: {proto.objectCategory}
              </span>
              <span className="rounded-md bg-ivory-100 px-2 py-0.5 capitalize">
                Finish: {proto.material.replace('-', ' ')}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onApplyPrototype(protoConfig)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                isActive
                  ? 'bg-emerald-700 text-white'
                  : 'bg-maroon-800 text-white hover:bg-maroon-900'
              }`}
            >
              {isActive ? <Check className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {isActive ? 'Selected in Studio' : 'Use This Design'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ivory-300 bg-white px-4 py-3 shadow-2xs">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">
            <Sparkles className="h-3.5 w-3.5" /> 6 Signature Visual Prototypes
          </p>
          <p className="mt-0.5 text-xs text-ink-600">
            Actual rendered stationery previews across scenes, objects, finishes, and animations. Click any prototype to load it into the Studio and customize every layer.
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {SIGNATURE_ENVELOPE_PROTOTYPES.map(renderPrototypeCard)}
      </div>

      <div className="pt-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ivory-300 bg-ivory-50/80 px-4 py-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-maroon-900">
            Bonus Luxury Formats — Scroll, Multi-Fold Gate &amp; Keepsake
          </p>
          <span className="text-[11px] text-ink-600">
            Explore heirloom non-envelope unboxing reveals
          </span>
        </div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {BONUS_FORMAT_PROTOTYPES.map(renderPrototypeCard)}
        </div>
      </div>
    </div>
  );
}
