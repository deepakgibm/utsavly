'use client';

import React, { useEffect, useMemo, useState } from 'react';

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

const PETAL_COLORS = ['#d8a7a0', '#f3d999', '#0b5d4b', '#e5b8b0', '#c89b42'];

export function PetalBurst({ triggerKey }: { triggerKey: number }) {
  const [activeKey, setActiveKey] = useState(0);

  useEffect(() => {
    if (triggerKey <= 0) return;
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
