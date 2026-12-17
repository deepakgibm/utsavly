'use client';

import React from 'react';
import { APP_BRAND } from '@utsavly/shared';

/**
 * Subtle attribution footer shown at the bottom of guest-facing invitations.
 */
export function PoweredByFooter({
  textColor,
  accentColor,
  className = '',
  asFooter = false,
}: {
  textColor?: string;
  accentColor?: string;
  className?: string;
  asFooter?: boolean;
}) {
  const Tag = asFooter ? 'footer' : 'div';
  return (
    <Tag
      data-testid="invitation-powered-by-footer"
      className={`text-center text-xs tracking-wide ${className}`.trim()}
      style={textColor ? { color: textColor } : undefined}
    >
      <span className="opacity-75">Powered by </span>
      <a
        href="https://hamarautsav.com"
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold underline-offset-4 opacity-90 transition-opacity hover:underline hover:opacity-100"
        style={accentColor ? { color: accentColor } : undefined}
      >
        {APP_BRAND.name}
      </a>
    </Tag>
  );
}
