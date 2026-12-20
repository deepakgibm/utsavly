'use client';

import React from 'react';
import { SaveTheDateGuestPresentation } from '@/features/wedding/save-the-date/components/SaveTheDateGuestPresentation';
import type { PublicSaveTheDatePayload } from '@/features/wedding/save-the-date/types';

export function PublicSaveTheDateClient({
  card,
  token,
  guestSlug,
}: {
  card: PublicSaveTheDatePayload;
  token?: string;
  guestSlug?: string;
}) {
  return (
    <main id="main-content">
      <SaveTheDateGuestPresentation
        card={card}
        token={token}
        guestSlug={guestSlug}
        previewMode={false}
      />
    </main>
  );
}
