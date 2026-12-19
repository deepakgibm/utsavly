'use client';

import React, { useEffect, useState } from 'react';
import { LeadTypeValue } from '@utsavly/shared';
import { LeadCaptureForm } from '@/components/marketing/LeadCaptureForm';
import {
  MarketingPageShell,
  PageContainer,
  PageSection,
  SectionHeader,
} from '@/components/marketing/MarketingPrimitives';

const CONTACT_TABS: Array<{ id: LeadTypeValue; label: string }> = [
  { id: 'GENERAL', label: 'General Enquiry' },
  { id: 'DEMO_REQUEST', label: 'Request a Demo' },
  { id: 'CUSTOM_INVITATION', label: 'Personalized Quote' },
  { id: 'PLANNING_RESOURCE', label: 'Free Planning Guide' },
];

export function ContactFormClient() {
  const [selectedType, setSelectedType] = useState<LeadTypeValue>('GENERAL');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const typeParam = new URLSearchParams(window.location.search).get('type')?.toLowerCase();
    if (typeParam === 'demo') setSelectedType('DEMO_REQUEST');
    else if (typeParam === 'quote' || typeParam === 'custom') setSelectedType('CUSTOM_INVITATION');
    else if (typeParam === 'resource' || typeParam === 'guide') setSelectedType('PLANNING_RESOURCE');
    else if (typeParam === 'partner') setSelectedType('PARTNER');
  }, []);

  return (
    <MarketingPageShell>
      <PageSection surface="canvas">
        <PageContainer size="narrow">
          <SectionHeader
            align="left"
            titleAs="h1"
            eyebrow="Contact & Sales Support"
            title="We’d love to hear from you"
            description="Questions about planning a celebration, custom event themes, guided demos, or partnership opportunities? Choose a topic below."
          />

          <div
            role="group"
            aria-label="Choose enquiry type"
            className="mt-6 flex flex-wrap gap-2"
          >
            {CONTACT_TABS.map((tab) => {
              const active = selectedType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedType(tab.id)}
                  className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-plum-800 text-white'
                      : 'border border-canvas-300 bg-white text-charcoal-700 hover:bg-mauve-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl border border-canvas-300 bg-white p-6 shadow-card sm:p-8">
            <LeadCaptureForm leadType={selectedType} leadSource="WEBSITE" />
          </div>
        </PageContainer>
      </PageSection>
    </MarketingPageShell>
  );
}
