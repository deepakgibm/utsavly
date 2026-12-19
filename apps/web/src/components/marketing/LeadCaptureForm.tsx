'use client';

import React, { useState } from 'react';
import {
  LEAD_CUSTOMER_LABELS,
  LEAD_CUSTOMER_TYPE_VALUES,
  LeadCustomerTypeValue,
  LeadTypeValue,
} from '@utsavly/shared';
import { CheckCircle2 } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import { captureUtmParamsFromUrl, trackConversionEvent } from '@/lib/analytics';
import { apiFetch } from '@/lib/api';

const VARIANT_DEFAULTS: Record<
  LeadTypeValue,
  {
    submitLabel: string;
    messagePlaceholder: string;
    defaultMessagePrefix: string;
    defaultCustomerType: LeadCustomerTypeValue;
    showCompany: boolean;
    showEventFields: boolean;
  }
> = {
  GENERAL: {
    submitLabel: 'Send Message',
    messagePlaceholder: 'Tell us a little about your celebration or question...',
    defaultMessagePrefix: '',
    defaultCustomerType: 'FAMILY',
    showCompany: false,
    showEventFields: true,
  },
  DEMO_REQUEST: {
    submitLabel: 'Request Guided Demo',
    messagePlaceholder: 'What would you like to walk through (RSVPs, multi-day invites, planner tools)?',
    defaultMessagePrefix: 'Demo Request: ',
    defaultCustomerType: 'FAMILY',
    showCompany: false,
    showEventFields: true,
  },
  CUSTOM_INVITATION: {
    submitLabel: 'Get Personalized Quote',
    messagePlaceholder: 'Share your theme ideas, number of ceremonies, or bespoke design goals...',
    defaultMessagePrefix: 'Custom Invitation Quote: ',
    defaultCustomerType: 'FAMILY',
    showCompany: false,
    showEventFields: true,
  },
  PARTNER: {
    submitLabel: 'Submit Partnership Enquiry',
    messagePlaceholder: 'Share your typical monthly events, city, and how you would like to collaborate...',
    defaultMessagePrefix: 'Partner Enquiry: ',
    defaultCustomerType: 'WEDDING_PLANNER',
    showCompany: true,
    showEventFields: false,
  },
  PLANNING_RESOURCE: {
    submitLabel: 'Request Free Planning Guide',
    messagePlaceholder: 'Tell us your celebration type so we share the right checklist & template guide...',
    defaultMessagePrefix: 'Planning Resource Request: ',
    defaultCustomerType: 'INDIVIDUAL',
    showCompany: false,
    showEventFields: true,
  },
};

export function LeadCaptureForm({
  leadType = 'GENERAL',
  leadSource = 'WEBSITE',
  defaultEventType = '',
  className = '',
  onSuccess,
}: {
  leadType?: LeadTypeValue;
  leadSource?: string;
  defaultEventType?: string;
  className?: string;
  onSuccess?: () => void;
}) {
  const cfg = VARIANT_DEFAULTS[leadType] ?? VARIANT_DEFAULTS.GENERAL;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [customerType, setCustomerType] = useState<LeadCustomerTypeValue>(cfg.defaultCustomerType);
  const [eventType, setEventType] = useState(defaultEventType);
  const [eventDate, setEventDate] = useState('');
  const [message, setMessage] = useState('');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ deduplicated?: boolean } | null>(null);

  if (result) {
    return (
      <div role="status" className={`flex flex-col items-center py-6 text-center ${className}`}>
        <CheckCircle2 className="h-11 w-11 text-emerald-700" />
        <h3 className="mt-3 font-serif text-2xl font-semibold text-plum-900">
          {result.deduplicated ? 'Message received — enquiry updated' : 'Message received'}
        </h3>
        <p className="mt-2 max-w-md text-sm text-charcoal-700">
          {result.deduplicated
            ? 'We attached your new details to your existing recent enquiry so our team responds cleanly.'
            : 'Our Hamara Utsav team has received your details and will follow up shortly.'}
        </p>
        <Button
          className="mt-5"
          variant="outline"
          onClick={() => {
            setResult(null);
            setMessage('');
          }}
        >
          Send another enquiry
        </Button>
      </div>
    );
  }

  return (
    <form
      className={`space-y-4 ${className}`}
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        setSubmitting(true);
        try {
          const utm = captureUtmParamsFromUrl();
          const res = await apiFetch<{ id: string; deduplicated?: boolean }>('/public/leads', {
            method: 'POST',
            skipAuth: true,
            body: JSON.stringify({
              fullName: fullName.trim(),
              email: email.trim(),
              phone: phone.trim() || undefined,
              companyName: companyName.trim() || undefined,
              eventType: eventType.trim() || undefined,
              eventDate: eventDate || undefined,
              message: `${cfg.defaultMessagePrefix}${message.trim()}`,
              leadType,
              customerType,
              leadSource,
              sourcePath: typeof window !== 'undefined' ? window.location.pathname : undefined,
              utmSource: utm.utmSource,
              utmMedium: utm.utmMedium,
              utmCampaign: utm.utmCampaign,
              utmContent: utm.utmContent,
              utmTerm: utm.utmTerm,
              marketingConsent,
              website: websiteHoneypot || undefined,
            }),
          });
          trackConversionEvent('lead_form_submitted', {
            lead_type: leadType,
            customer_type: customerType,
            lead_source: leadSource,
          });
          setResult({ deduplicated: Boolean(res?.deduplicated) });
          onSuccess?.();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Unable to submit enquiry right now.');
        } finally {
          setSubmitting(false);
        }
      }}
    >
      {/* Anti-spam honeypot field */}
      <div className="visually-hidden" aria-hidden="true">
        <label htmlFor={`hp-${leadType}`}>Website</label>
        <input
          id={`hp-${leadType}`}
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={websiteHoneypot}
          onChange={(e) => setWebsiteHoneypot(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Full name"
          name="name"
          autoComplete="name"
          required
          minLength={2}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
        <Input
          label="Email address"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Phone / WhatsApp (optional)"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="+91 98200 11223"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`customer-type-${leadType}`}
            className="text-sm font-medium text-charcoal-900"
          >
            I am inquiring as
          </label>
          <select
            id={`customer-type-${leadType}`}
            value={customerType}
            onChange={(e) => setCustomerType(e.target.value as LeadCustomerTypeValue)}
            className="min-h-[46px] w-full rounded-xl border border-canvas-300 bg-white px-3.5 py-2.5 text-sm text-charcoal-900 focus:border-plum-800"
          >
            {LEAD_CUSTOMER_TYPE_VALUES.map((val) => (
              <option key={val} value={val}>
                {LEAD_CUSTOMER_LABELS[val]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {cfg.showCompany && (
        <Input
          label="Business or studio name"
          name="companyName"
          placeholder="e.g. Royal Knot Events Studio"
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
        />
      )}

      {cfg.showEventFields && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Celebration type"
            name="eventType"
            placeholder="Wedding, Anniversary, Corporate Gala..."
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
          />
          <Input
            label="Target event date (optional)"
            name="eventDate"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
          />
        </div>
      )}

      <Textarea
        label="How can we help?"
        name="message"
        required
        minLength={5}
        placeholder={cfg.messagePlaceholder}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />

      <label className="flex items-start gap-2.5 text-xs leading-relaxed text-charcoal-700">
        <input
          type="checkbox"
          checked={marketingConsent}
          onChange={(e) => setMarketingConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-canvas-300 accent-plum-800"
        />
        <span>
          Yes, send me relevant Hamara Utsav celebration guides, templates, and product updates. You
          can opt out anytime.
        </span>
      </label>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
          {error}
        </div>
      )}

      <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
        {submitting ? 'Submitting...' : cfg.submitLabel}
      </Button>
    </form>
  );
}
