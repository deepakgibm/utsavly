'use client';

import React, { useState } from 'react';
import { CheckCircle2, Info, Users } from 'lucide-react';
import {
  InvitationRenderData,
  InvitationRenderer,
} from '@/components/themes/InvitationRenderer';
import { Button, Input, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';

export interface PublicGuestInvitePayload extends InvitationRenderData {
  event: InvitationRenderData['event'] & {
    id: string;
    rsvpEnabled: boolean;
    rsvpDeadline?: string | null;
    canSubmitRsvp: boolean;
    allowAdultsChildren: boolean;
    attendeeNamesOptional: boolean;
    maybeResponseEnabled: boolean;
  };
  household: {
    id: string;
    householdName: string;
    maxAttendees: number;
    guestGroup: string;
    members: Array<{ id: string; fullName: string; isChild: boolean }>;
  };
  rsvp: {
    status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'MAYBE';
    adultsCount: number;
    childrenCount: number;
    attendeeNames: string[];
    guestMessage?: string | null;
    respondedAt?: string | null;
    functionRsvps: Array<{ functionId: string; attending: boolean }>;
  } | null;
}

export function GuestInviteClient({
  token,
  initialData,
}: {
  token: string;
  initialData: PublicGuestInvitePayload;
}) {
  const [data, setData] = useState<PublicGuestInvitePayload>(initialData);
  const [status, setStatus] = useState<'ACCEPTED' | 'DECLINED' | 'MAYBE'>(
    initialData.rsvp?.status && initialData.rsvp.status !== 'PENDING'
      ? initialData.rsvp.status
      : 'ACCEPTED',
  );
  const [adultsCount, setAdultsCount] = useState<number>(
    initialData.rsvp?.adultsCount ??
      Math.min(
        initialData.household.maxAttendees,
        initialData.household.members.filter((m) => !m.isChild).length || 1,
      ),
  );
  const [childrenCount, setChildrenCount] = useState<number>(
    initialData.rsvp?.childrenCount ??
      initialData.household.members.filter((m) => m.isChild).length,
  );
  const [attendeeNamesText, setAttendeeNamesText] = useState<string>(
    initialData.rsvp?.attendeeNames?.length
      ? initialData.rsvp.attendeeNames.join(', ')
      : initialData.household.members.map((m) => m.fullName).join(', '),
  );
  const [guestMessage, setGuestMessage] = useState<string>(
    initialData.rsvp?.guestMessage ?? '',
  );
  const [selectedFnIds, setSelectedFnIds] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const fn of initialData.functions) {
      const existing = initialData.rsvp?.functionRsvps?.find((f) => f.functionId === fn.id);
      map[fn.id] = existing ? existing.attending : true;
    }
    return map;
  });

  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [rsvpSuccess, setRsvpSuccess] = useState<string | null>(null);
  const [giftBusyId, setGiftBusyId] = useState<string | null>(null);
  const [giftMessage, setGiftMessage] = useState<string | null>(null);

  const totalRequested = status === 'DECLINED' ? 0 : adultsCount + childrenCount;
  const exceedsCapacity = totalRequested > data.household.maxAttendees;

  const refreshInvitation = async () => {
    const fresh = await apiFetch<PublicGuestInvitePayload>(`/public/invite/${token}`, {
      skipAuth: true,
    });
    setData(fresh);
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRsvpError(null);
    setRsvpSuccess(null);

    if (exceedsCapacity) {
      setRsvpError(
        `Your household allowance is up to ${data.household.maxAttendees} guests. Please adjust your count.`,
      );
      return;
    }

    setRsvpBusy(true);
    try {
      await apiFetch(`/public/invite/${token}/rsvp`, {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({
          status,
          adultsCount: status === 'DECLINED' ? 0 : adultsCount,
          childrenCount: status === 'DECLINED' ? 0 : childrenCount,
          attendeeNames: attendeeNamesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          guestMessage: guestMessage || undefined,
          functionRsvps: data.functions.map((fn) => ({
            functionId: fn.id,
            attending: status === 'DECLINED' ? false : Boolean(selectedFnIds[fn.id]),
          })),
        }),
      });
      await refreshInvitation();
      setRsvpSuccess('Your RSVP has been saved. Thank you!');
    } catch (err) {
      setRsvpError(err instanceof Error ? err.message : 'Unable to submit RSVP');
    } finally {
      setRsvpBusy(false);
    }
  };

  const handleGiftAction = async (
    giftId: string,
    intentType: 'INTERESTED' | 'RESERVED' | 'PLEDGED',
  ) => {
    setGiftBusyId(giftId);
    setGiftMessage(null);
    try {
      await apiFetch(`/public/invite/${token}/gifts/${giftId}/intent`, {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ intentType }),
      });
      await refreshInvitation();
      setGiftMessage('Your gift preference has been recorded.');
    } catch (err) {
      setGiftMessage(err instanceof Error ? err.message : 'Could not update gift selection');
    } finally {
      setGiftBusyId(null);
    }
  };

  const rsvpCard = (
    <div className="rounded-2xl border border-ivory-300 bg-white p-6 shadow-soft sm:p-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-maroon-50 px-3 py-1 text-xs font-semibold text-maroon-800">
          <Users className="h-3.5 w-3.5" />
          Household Allowance: Up to {data.household.maxAttendees} guests
        </span>
        <h2 className="mt-3 font-serif text-3xl font-semibold text-maroon-900">
          RSVP for {data.household.householdName}
        </h2>
        {data.event.rsvpDeadline && (
          <p className="mt-1 text-xs text-ink-500">
            Please respond by{' '}
            {new Date(data.event.rsvpDeadline).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        )}
      </div>

      {data.rsvp && data.rsvp.status !== 'PENDING' && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Current response: <strong>{data.rsvp.status}</strong>
            {data.rsvp.status !== 'DECLINED' &&
              ` (${data.rsvp.adultsCount} adults, ${data.rsvp.childrenCount} children)`}
          </span>
        </div>
      )}

      {!data.event.canSubmitRsvp ? (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Info className="h-4 w-4 shrink-0" />
          <span>RSVP submissions are currently closed. Please contact the host directly.</span>
        </div>
      ) : (
        <form onSubmit={handleRsvpSubmit} className="mt-6 space-y-5">
          <fieldset>
            <legend className="text-sm font-medium text-ink-900">Will your household join us?</legend>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {(
                [
                  { val: 'ACCEPTED', label: 'Joyfully Accept' },
                  { val: 'DECLINED', label: 'Regretfully Decline' },
                  ...(data.event.maybeResponseEnabled
                    ? [{ val: 'MAYBE', label: 'Tentative / Maybe' }]
                    : []),
                ] as Array<{ val: 'ACCEPTED' | 'DECLINED' | 'MAYBE'; label: string }>
              ).map((opt) => (
                <label
                  key={opt.val}
                  className={`flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border px-3 py-2 text-center text-sm font-medium transition-colors ${
                    status === opt.val
                      ? 'border-maroon-800 bg-maroon-800 text-white'
                      : 'border-ivory-300 bg-ivory-50 text-ink-900 hover:bg-ivory-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="rsvpStatus"
                    value={opt.val}
                    checked={status === opt.val}
                    onChange={() => setStatus(opt.val)}
                    className="visually-hidden"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </fieldset>

          {status !== 'DECLINED' && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="rsvp-adults" className="text-sm font-medium text-ink-900">
                    Adults attending
                  </label>
                  <input
                    id="rsvp-adults"
                    type="number"
                    min={0}
                    max={data.household.maxAttendees}
                    value={adultsCount}
                    onChange={(e) => setAdultsCount(Math.max(0, Number(e.target.value)))}
                    className="min-h-[46px] rounded-xl border border-ivory-300 px-3.5 py-2"
                  />
                </div>
                {data.event.allowAdultsChildren && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="rsvp-children" className="text-sm font-medium text-ink-900">
                      Children attending
                    </label>
                    <input
                      id="rsvp-children"
                      type="number"
                      min={0}
                      max={data.household.maxAttendees}
                      value={childrenCount}
                      onChange={(e) => setChildrenCount(Math.max(0, Number(e.target.value)))}
                      className="min-h-[46px] rounded-xl border border-ivory-300 px-3.5 py-2"
                    />
                  </div>
                )}
              </div>

              {exceedsCapacity && (
                <div role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-800">
                  Total guests ({totalRequested}) exceeds your household allowance of{' '}
                  {data.household.maxAttendees}.
                </div>
              )}

              <Input
                label={
                  data.event.attendeeNamesOptional
                    ? 'Attendee names (optional, comma separated)'
                    : 'Attendee names (comma separated)'
                }
                required={!data.event.attendeeNamesOptional}
                value={attendeeNamesText}
                onChange={(e) => setAttendeeNamesText(e.target.value)}
                placeholder="Raj Sharma, Neha Sharma, Aarav Sharma"
              />

              {data.functions.length > 0 && (
                <fieldset>
                  <legend className="text-sm font-medium text-ink-900">
                    Functions your household plans to attend
                  </legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {data.functions.map((fn) => (
                      <label
                        key={fn.id}
                        className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-ivory-300 bg-ivory-50 px-3.5 py-2 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(selectedFnIds[fn.id])}
                          onChange={(e) =>
                            setSelectedFnIds((prev) => ({
                              ...prev,
                              [fn.id]: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 accent-maroon-800"
                        />
                        <span>{fn.title}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </>
          )}

          <Textarea
            label="Blessings or dietary message for the host (optional)"
            value={guestMessage}
            onChange={(e) => setGuestMessage(e.target.value)}
            placeholder="Excited to celebrate with you!"
          />

          {rsvpError && (
            <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
              {rsvpError}
            </div>
          )}

          {rsvpSuccess && (
            <div role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              {rsvpSuccess}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={rsvpBusy}>
            {rsvpBusy ? 'Saving RSVP...' : 'Confirm RSVP'}
          </Button>
        </form>
      )}
    </div>
  );

  return (
    <main id="main-content">
      {giftMessage && (
        <div
          role="status"
          className="bg-maroon-800 px-4 py-2.5 text-center text-sm font-medium text-ivory-50"
        >
          {giftMessage}
        </div>
      )}
      <InvitationRenderer
        data={data}
        rsvpSlot={rsvpCard}
        onGiftAction={handleGiftAction}
        giftBusyId={giftBusyId}
      />
    </main>
  );
}
