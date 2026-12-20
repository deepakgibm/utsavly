'use client';

import React from 'react';
import { ArrowRight, CalendarHeart, MailOpen, Sparkles } from 'lucide-react';

interface SaveTheDateChoiceScreenProps {
  onChooseInvitation: () => void;
  onChooseSaveTheDate: () => void;
}

export function SaveTheDateChoiceScreen({
  onChooseInvitation,
  onChooseSaveTheDate,
}: SaveTheDateChoiceScreenProps) {
  return (
    <div className="space-y-6" data-testid="wedding-choice-screen">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
          Wedding · Choose What to Create
        </p>
        <h2 className="mt-1 font-serif text-2xl font-semibold text-maroon-900 sm:text-3xl">
          How would you like to announce your wedding?
        </h2>
        <p className="mt-1.5 text-sm text-ink-600">
          Select the experience you want to start. Both options are completely independent and can be created separately anytime.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Option 1 – Existing Wedding Invitation */}
        <button
          type="button"
          onClick={onChooseInvitation}
          data-testid="choose-wedding-invitation"
          className="group flex h-full flex-col justify-between rounded-2xl border-2 border-ivory-300 bg-white p-6 text-left shadow-sm transition-all hover:border-maroon-800 hover:shadow-soft"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-maroon-50 text-maroon-800 ring-1 ring-maroon-800/15 transition group-hover:bg-maroon-800 group-hover:text-white">
                <MailOpen className="h-7 w-7" />
              </div>
              <span className="rounded-full bg-ivory-200 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-700">
                Full Suite
              </span>
            </div>
            <h3 className="mt-5 font-serif text-2xl font-semibold text-maroon-900">
              Full Wedding Invitation
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-700">
              Create a complete wedding invitation with ceremonies, event schedules, family details, venue, guest management and RSVP.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-ink-600">
              <li>• Multi-function ceremonies &amp; envelope studio</li>
              <li>• Personalized household guest links</li>
              <li>• Live RSVP &amp; hospitality tracking</li>
            </ul>
          </div>

          <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-maroon-800 transition-transform group-hover:translate-x-1">
            Create Full Wedding Invitation <ArrowRight className="h-4 w-4" />
          </div>
        </button>

        {/* Option 2 – New Save the Date */}
        <button
          type="button"
          onClick={onChooseSaveTheDate}
          data-testid="choose-save-the-date"
          className="group flex h-full flex-col justify-between rounded-2xl border-2 border-gold-300 bg-gradient-to-br from-[#FFF9F4] via-white to-[#FCF1F0] p-6 text-left shadow-sm transition-all hover:border-maroon-800 hover:shadow-soft"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F8E7E5] to-[#F7E9CE] text-maroon-900 ring-1 ring-gold-500/30 transition group-hover:from-maroon-800 group-hover:to-maroon-900 group-hover:text-gold-100">
                <CalendarHeart className="h-7 w-7" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold-700">
                <Sparkles className="h-3 w-3" /> New Feature
              </span>
            </div>
            <h3 className="mt-5 font-serif text-2xl font-semibold text-maroon-900">
              Save the Date
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-700">
              Create a beautiful, elegant announcement card to inform guests about your upcoming wedding.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-ink-600">
              <li>• 8 handcrafted floral, royal &amp; modern templates</li>
              <li>• Independent visual designer with undo/redo</li>
              <li>• Share link, WhatsApp, PNG &amp; PDF downloads</li>
            </ul>
          </div>

          <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-maroon-800 transition-transform group-hover:translate-x-1">
            Create Save the Date <ArrowRight className="h-4 w-4" />
          </div>
        </button>
      </div>
    </div>
  );
}
