'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { SacredCrestType } from '@utsavly/shared';

export function SacredCrest({
  crest = 'om',
  monogram = 'A & A',
  className = 'h-16 w-16',
}: {
  crest?: SacredCrestType;
  monogram?: string;
  className?: string;
}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={className} fill="none">
      {crest === 'ganesha' ? (
        <>
          <circle cx="50" cy="50" r="44" fill="#f4da93" fillOpacity="0.35" stroke="#b8892f" strokeWidth="2" />
          <path d="M50 16 C32 32, 32 52, 50 66 C68 52, 68 32, 50 16Z" fill="#b8892f" />
          <path d="M50 28 C20 38, 16 62, 46 72 C34 56, 36 40, 50 28Z" fill="#b8892f" fillOpacity="0.82" />
          <path d="M50 28 C80 38, 84 62, 54 72 C66 56, 64 40, 50 28Z" fill="#b8892f" fillOpacity="0.82" />
          <path d="M26 74 Q50 86 74 74" stroke="#084c3e" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : crest === 'mandala' ? (
        <>
          <circle cx="50" cy="50" r="42" stroke="#b8892f" strokeWidth="2" />
          <rect x="21" y="21" width="58" height="58" fill="#f4da93" fillOpacity="0.35" stroke="#b8892f" strokeWidth="2" />
          <rect
            x="21"
            y="21"
            width="58"
            height="58"
            transform="rotate(45 50 50)"
            fill="#f4da93"
            fillOpacity="0.35"
            stroke="#b8892f"
            strokeWidth="2"
          />
          <circle cx="50" cy="50" r="14" fill="#084c3e" />
          <circle cx="50" cy="50" r="6" fill="#fffdf8" />
        </>
      ) : crest === 'rings' ? (
        <>
          <circle cx="50" cy="50" r="44" fill="#fbf7ee" stroke="#b8892f" strokeWidth="1.8" />
          <circle cx="40" cy="54" r="17" stroke="#084c3e" strokeWidth="3.2" />
          <circle cx="60" cy="54" r="17" stroke="#b8892f" strokeWidth="3.2" />
          <path d="M50 20l4 7-4 7-4-7z" fill="#b8892f" />
        </>
      ) : crest === 'mono' ? (
        <>
          <circle cx="50" cy="50" r="44" fill="#f4da93" fillOpacity="0.3" stroke="#b8892f" strokeWidth="2" />
          <circle cx="50" cy="50" r="37" stroke="#b8892f" strokeWidth="1" strokeDasharray="3 3" />
          <text
            x="50"
            y="57"
            textAnchor="middle"
            fontSize="24"
            fontWeight="700"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fill="#084c3e"
          >
            {monogram}
          </text>
        </>
      ) : (
        <>
          <path
            d="M50 4l12 26 28-12-12 28 26 12-26 12 12 28-28-12-12 26-12-26-28 12 12-28L4 50l26-12-12-28 28 12z"
            fill="#f4da93"
            fillOpacity="0.45"
            stroke="#b8892f"
            strokeWidth="2"
          />
          <circle cx="50" cy="50" r="22" fill="#b8892f" />
          <text x="50" y="61" textAnchor="middle" fontSize="28" fontFamily="serif" fill="#fff7dc">
            ॐ
          </text>
        </>
      )}
    </svg>
  );
}

export function ScallopedCrest({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 72"
      className={className}
      fill="none"
    >
      <path
        d="M14 50 C34 48 44 40 60 22 C76 40 86 48 106 50"
        stroke="#b8892f"
        strokeWidth="1.2"
        strokeOpacity="0.65"
      />
      <path
        d="M60 8 L66 23 L82 23 L70 33 L74 48 L60 39 L46 48 L50 33 L38 23 L54 23 Z"
        fill="#0b5d4b"
        fillOpacity="0.1"
        stroke="#b8892f"
        strokeWidth="1.2"
      />
      <circle cx="60" cy="29" r="6" fill="#0b5d4b" stroke="#b8892f" strokeWidth="1.2" />
      <circle cx="60" cy="29" r="2.2" fill="#f3d999" />
      <circle cx="24" cy="48" r="2" fill="#b8892f" />
      <circle cx="96" cy="48" r="2" fill="#b8892f" />
    </svg>
  );
}

export function GoldDivider() {
  return (
    <div aria-hidden="true" className="my-4 flex items-center justify-center gap-3">
      <span className="h-px w-12 sm:w-20" style={{ backgroundColor: 'rgba(184, 137, 47, 0.5)' }} />
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none">
        <path
          d="M12 2 L15 9 L22 12 L15 15 L12 22 L9 15 L2 12 L9 9 Z"
          fill="#b8892f"
          fillOpacity="0.85"
        />
      </svg>
      <span className="h-px w-12 sm:w-20" style={{ backgroundColor: 'rgba(184, 137, 47, 0.5)' }} />
    </div>
  );
}

export function HangingLanterns({ compact = false }: { compact?: boolean }) {
  if (compact) return null;
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 56 140"
        className="rme-lantern-left h-24 w-10 sm:h-32 sm:w-12"
        fill="none"
      >
        <line x1="28" y1="0" x2="28" y2="54" stroke="#b8892f" strokeWidth="1.4" />
        <path d="M18 54 H38 L44 76 L28 96 L12 76 Z" fill="#0b5d4b" stroke="#b8892f" strokeWidth="1.5" />
        <path d="M22 60 H34 L38 75 L28 88 L18 75 Z" fill="#147a63" fillOpacity="0.65" />
        <circle cx="28" cy="74" r="4.5" fill="#f3d999" />
        <line x1="28" y1="96" x2="28" y2="112" stroke="#b8892f" strokeWidth="1.2" />
        <circle cx="28" cy="115" r="3" fill="#d8a7a0" />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 56 160"
        className="rme-lantern-right h-28 w-10 sm:h-36 sm:w-12"
        fill="none"
      >
        <line x1="28" y1="0" x2="28" y2="70" stroke="#b8892f" strokeWidth="1.4" />
        <path d="M18 70 H38 L44 92 L28 112 L12 92 Z" fill="#0b5d4b" stroke="#b8892f" strokeWidth="1.5" />
        <path d="M22 76 H34 L38 91 L28 104 L18 91 Z" fill="#147a63" fillOpacity="0.65" />
        <circle cx="28" cy="90" r="4.5" fill="#f3d999" />
        <line x1="28" y1="112" x2="28" y2="128" stroke="#b8892f" strokeWidth="1.2" />
        <circle cx="28" cy="131" r="3" fill="#f3d999" />
      </svg>
    </>
  );
}

export function CornerFlorals() {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 180 180"
        className="rme-corner-floral left-0 top-0 h-28 w-28 sm:h-40 sm:w-40"
        fill="none"
      >
        <path d="M8 8 C54 14 78 38 112 72" stroke="#0b5d4b" strokeOpacity="0.24" strokeWidth="1.5" />
        <ellipse cx="44" cy="30" rx="22" ry="10" transform="rotate(-18 44 30)" fill="#d8a7a0" fillOpacity="0.34" />
        <ellipse cx="78" cy="48" rx="18" ry="8.5" transform="rotate(22 78 48)" fill="#0b5d4b" fillOpacity="0.16" />
        <ellipse cx="32" cy="64" rx="19" ry="9" transform="rotate(52 32 64)" fill="#b8892f" fillOpacity="0.2" />
        <circle cx="34" cy="34" r="6" fill="#d8a7a0" fillOpacity="0.55" />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 180 180"
        className="rme-corner-floral right-0 top-0 h-28 w-28 sm:h-40 sm:w-40"
        fill="none"
      >
        <path d="M172 8 C126 14 102 38 68 72" stroke="#0b5d4b" strokeOpacity="0.24" strokeWidth="1.5" />
        <ellipse cx="136" cy="30" rx="22" ry="10" transform="rotate(18 136 30)" fill="#d8a7a0" fillOpacity="0.34" />
        <ellipse cx="102" cy="48" rx="18" ry="8.5" transform="rotate(-22 102 48)" fill="#0b5d4b" fillOpacity="0.16" />
        <ellipse cx="148" cy="64" rx="19" ry="9" transform="rotate(-52 148 64)" fill="#b8892f" fillOpacity="0.2" />
        <circle cx="146" cy="34" r="6" fill="#d8a7a0" fillOpacity="0.55" />
      </svg>
    </>
  );
}

interface PetalSpec {
  id: number;
  leftPct: number;
  width: number;
  height: number;
  delayMs: number;
  driftPx: number;
  color: string;
}

const PETAL_COLORS = ['#d8a7a0', '#f4da93', '#084c3e', '#e5b8b0', '#b8892f'];

export function PetalBurst({
  triggerKey,
  enabled = true,
}: {
  triggerKey: number;
  enabled?: boolean;
}) {
  const [activeKey, setActiveKey] = useState(0);

  useEffect(() => {
    if (!enabled || triggerKey <= 0) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    setActiveKey(triggerKey);
    const timer = window.setTimeout(() => {
      setActiveKey(0);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [triggerKey]);

  const petals = useMemo<PetalSpec[]>(() => {
    return Array.from({ length: 18 }, (_, i) => ({
      id: i,
      leftPct: 6 + ((i * 19) % 88),
      width: 9 + (i % 4) * 3,
      height: 12 + (i % 3) * 4,
      delayMs: (i % 6) * 110,
      driftPx: (i % 2 === 0 ? 1 : -1) * (20 + (i % 5) * 14),
      color: PETAL_COLORS[i % PETAL_COLORS.length],
    }));
  }, []);

  if (activeKey === 0) return null;

  return (
    <div aria-hidden="true" className="rme-petal-layer" key={activeKey}>
      {petals.map((p) => (
        <span
          key={p.id}
          className="rme-petal-chip"
          style={
            {
              left: `${p.leftPct}%`,
              width: `${p.width}px`,
              height: `${p.height}px`,
              backgroundColor: p.color,
              animationDelay: `${p.delayMs}ms`,
              '--rme-drift-x': `${p.driftPx}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
