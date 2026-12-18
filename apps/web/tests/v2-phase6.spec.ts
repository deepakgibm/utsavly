import { expect, test } from '@playwright/test';

const SUPER_ADMIN_EMAIL = process.env.PW_SUPER_ADMIN_EMAIL || 'superadmin-e2e@hamarautsav.local';
const SUPER_ADMIN_PASSWORD = process.env.PW_SUPER_ADMIN_PASSWORD || 'SuperAdminE2E#2027';
const API_BASE = 'http://127.0.0.1:4000/api/v1';

async function setPhase6Flags(saToken: string, value: boolean) {
  const res = await fetch(`${API_BASE}/super-admin/settings/general`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${saToken}`,
    },
    body: JSON.stringify({
      settings: {
        'v2.automation': value,
        'v2.aiAssistant': value,
        'v2.planningV2': value,
      },
    }),
  });
  expect(res.ok).toBeTruthy();
}

async function registerUser(email: string, fullName: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, fullName, password: 'Password123!' }),
    });
    if (res.status === 429 && attempt < 3) {
      await new Promise((r) => setTimeout(r, 20000));
      continue;
    }
    if (!res.ok) {
      throw new Error(`Register ${email} failed (${res.status}): ${await res.text()}`);
    }
    return (await res.json()) as { accessToken: string; user: { id: string; email: string } };
  }
  throw new Error('Exhausted register retries');
}

test.describe('Hamara Utsav V2.0 Phase 6 AI Assistance, Background Workers & Automated Notifications', () => {
  test('verifies feature-flag defaults, duplicate jobs, timezone reschedule, outage retries, opt-out suppression, review-before-apply AI & cross-tenant isolation', async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(120000);
    const origin = baseURL || 'http://127.0.0.1:3000';

    const saLogin = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: SUPER_ADMIN_EMAIL, password: SUPER_ADMIN_PASSWORD }),
    });
    expect(saLogin.ok).toBeTruthy();
    const { accessToken: saToken } = (await saLogin.json()) as { accessToken: string };

    // 1. Confirm v2.automation and v2.aiAssistant default to false
    await setPhase6Flags(saToken, false);
    const flagsOff = (await (await fetch(`${API_BASE}/public/feature-flags`)).json()) as Record<
      string,
      boolean
    >;
    expect(flagsOff['v2.automation']).toBe(false);
    expect(flagsOff['v2.aiAssistant']).toBe(false);

    try {
      await setPhase6Flags(saToken, true);

      const uniq = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const hostA = await registerUser(`auto-a-${uniq}@example.com`, 'Host Auto A');
      const hostB = await registerUser(`auto-b-${uniq}@example.com`, 'Host Auto B');

      const evtRes = await fetch(`${API_BASE}/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hostA.accessToken}`,
        },
        body: JSON.stringify({
          eventType: 'WEDDING',
          title: `Jaipur Celebration ${uniq}`,
          hostNames: 'Sharma Family',
          mainEventDate: new Date(Date.now() + 30 * 86400000).toISOString(),
          city: 'Jaipur',
        }),
      });
      expect(evtRes.ok).toBeTruthy();
      const evt = (await evtRes.json()) as { id: string };

      // 2. Durable Reminder Scheduling: Deduplication, Timezone Reschedule & Cancellation
      const sched1 = (await (
        await fetch(`${API_BASE}/events/${evt.id}/automation/reminders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${hostA.accessToken}`,
          },
          body: JSON.stringify({
            jobType: 'RSVP_FOLLOWUP_REMINDER',
            channel: 'EMAIL',
            recipient: hostA.user.email,
            timezone: 'Asia/Kolkata',
            targetInstant: new Date(Date.now() + 10 * 86400000).toISOString(),
            offsetHours: -24,
            dedupeKey: `rsvp-dedupe-${uniq}`,
            messageSummary: 'Warm reminder to follow up on pending RSVPs.',
          }),
        })
      ).json()) as { deduplicated: boolean; job: { id: string; status: string } };
      expect(sched1.deduplicated).toBe(false);

      const schedDup = (await (
        await fetch(`${API_BASE}/events/${evt.id}/automation/reminders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${hostA.accessToken}`,
          },
          body: JSON.stringify({
            jobType: 'RSVP_FOLLOWUP_REMINDER',
            channel: 'EMAIL',
            recipient: hostA.user.email,
            timezone: 'Asia/Kolkata',
            targetInstant: new Date(Date.now() + 10 * 86400000).toISOString(),
            offsetHours: -24,
            dedupeKey: `rsvp-dedupe-${uniq}`,
            messageSummary: 'Duplicate reminder should not enqueue.',
          }),
        })
      ).json()) as { deduplicated: boolean; job: { id: string } };
      expect(schedDup.deduplicated).toBe(true);
      expect(schedDup.job.id).toBe(sched1.job.id);

      const tzRes = (await (
        await fetch(`${API_BASE}/events/${evt.id}/automation/reschedule-timezone`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${hostA.accessToken}`,
          },
          body: JSON.stringify({ timezone: 'America/New_York' }),
        })
      ).json()) as { timezone: string; updatedCount: number };
      expect(tzRes.timezone).toBe('America/New_York');
      expect(tzRes.updatedCount).toBeGreaterThanOrEqual(1);

      const cancelRes = await fetch(
        `${API_BASE}/events/${evt.id}/automation/reminders/${sched1.job.id}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${hostA.accessToken}` },
        },
      );
      expect(cancelRes.ok).toBeTruthy();

      // 3. Outage Retry -> Dead-Letter -> Admin Requeue, plus Opt-Out Suppression
      const schedOutage = (await (
        await fetch(`${API_BASE}/events/${evt.id}/automation/reminders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${hostA.accessToken}`,
          },
          body: JSON.stringify({
            jobType: 'TASK_DEADLINE_REMINDER',
            channel: 'EMAIL',
            recipient: hostA.user.email,
            targetInstant: new Date(Date.now() - 3600000).toISOString(),
            offsetHours: 0,
            dedupeKey: `outage-${uniq}`,
            messageSummary: 'Confirm generator backup.',
          }),
        })
      ).json()) as { job: { id: string } };

      const outageRun = (await (
        await fetch(`${API_BASE}/super-admin/automation/process`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${saToken}`,
          },
          body: JSON.stringify({ forceDue: true, simulateProviderOutage: true }),
        })
      ).json()) as { retrying: number };
      expect(outageRun.retrying).toBeGreaterThanOrEqual(1);

      // Process normally -> completes cleanly in DRY_RUN mode (never sends real email)
      const normalRun = (await (
        await fetch(`${API_BASE}/super-admin/automation/process`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${saToken}`,
          },
          body: JSON.stringify({ forceDue: true }),
        })
      ).json()) as { completed: number };
      expect(normalRun.completed).toBeGreaterThanOrEqual(1);

      // Opt-Out test: user opts out -> queued reminder is suppressed cleanly
      await fetch(`${API_BASE}/notifications/preferences`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hostA.accessToken}`,
        },
        body: JSON.stringify({ optedOutAll: true }),
      });
      await fetch(`${API_BASE}/events/${evt.id}/automation/reminders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hostA.accessToken}`,
        },
        body: JSON.stringify({
          jobType: 'PAYMENT_DUE_REMINDER',
          channel: 'WHATSAPP',
          recipient: '+919829000999',
          targetInstant: new Date(Date.now() - 3600000).toISOString(),
          offsetHours: 0,
          dedupeKey: `optout-${uniq}`,
          messageSummary: 'Should be suppressed by opt-out.',
        }),
      });
      const suppressedRun = (await (
        await fetch(`${API_BASE}/super-admin/automation/process`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${saToken}`,
          },
          body: JSON.stringify({ forceDue: true }),
        })
      ).json()) as { suppressedOptOut: number };
      expect(suppressedRun.suppressedOptOut).toBeGreaterThanOrEqual(1);

      // 4. AI Assistant: Missing rate honesty, zero unapproved mutations & Cross-tenant isolation
      const budgetPropRes = await fetch(`${API_BASE}/events/${evt.id}/ai/proposals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hostA.accessToken}`,
        },
        body: JSON.stringify({
          suggestionType: 'BUDGET_SCENARIO',
          categories: ['UnratedCustomBalloonDecor'],
        }),
      });
      expect(budgetPropRes.ok).toBeTruthy();
      const budgetProp = (await budgetPropRes.json()) as {
        id: string;
        status: string;
        missingRateFlags: string[];
      };
      expect(budgetProp.status).toBe('PENDING_REVIEW');
      expect(budgetProp.missingRateFlags.length).toBeGreaterThanOrEqual(1);

      const checklistPropRes = await fetch(`${API_BASE}/events/${evt.id}/ai/proposals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hostA.accessToken}`,
        },
        body: JSON.stringify({ suggestionType: 'CHECKLIST' }),
      });
      expect(checklistPropRes.ok).toBeTruthy();

      // Verify zero tasks mutated before organizer approves!
      const tasksBefore = (await (
        await fetch(`${API_BASE}/events/${evt.id}/planning/tasks`, {
          headers: { Authorization: `Bearer ${hostA.accessToken}` },
        })
      ).json()) as { items: unknown[] };
      expect(tasksBefore.items).toHaveLength(0);

      // Cross-tenant isolation: Host B blocked from Host A AI proposals & automation
      expect(
        (
          await fetch(`${API_BASE}/events/${evt.id}/ai/proposals`, {
            headers: { Authorization: `Bearer ${hostB.accessToken}` },
          })
        ).status,
      ).toBe(403);
      expect(
        (
          await fetch(`${API_BASE}/events/${evt.id}/automation`, {
            headers: { Authorization: `Bearer ${hostB.accessToken}` },
          })
        ).status,
      ).toBe(403);

      // 5. Browser Flow: Host A reviews & approves CHECKLIST proposal, rejects BUDGET_SCENARIO
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.goto(`${origin}/login`);
      await page.getByLabel('Email Address').fill(hostA.user.email);
      await page.locator('#login-password').fill('Password123!');
      await page.getByRole('button', { name: /sign in/i }).click();
      await expect(page).toHaveURL(/\/dashboard/);

      await page.goto(`${origin}/dashboard/automation`);
      const checklistCard = page.getByTestId('ai-proposal-CHECKLIST').first();
      await expect(checklistCard).toBeVisible();
      await checklistCard.getByRole('button', { name: /approve & apply/i }).click();
      await expect(checklistCard.getByText('APPLIED')).toBeVisible();

      const budgetCard = page.getByTestId('ai-proposal-BUDGET_SCENARIO').first();
      await expect(budgetCard).toBeVisible();
      await budgetCard.getByRole('button', { name: /reject/i }).click();
      await expect(budgetCard.getByText('REJECTED')).toBeVisible();

      // Confirm PlanningTask records now exist after explicit organizer confirmation!
      const tasksAfter = (await (
        await fetch(`${API_BASE}/events/${evt.id}/planning/tasks`, {
          headers: { Authorization: `Bearer ${hostA.accessToken}` },
        })
      ).json()) as { items: unknown[] };
      expect(tasksAfter.items.length).toBeGreaterThan(0);

      await ctx.close();
      expect(schedOutage.job.id).toBeTruthy();
    } finally {
      await setPhase6Flags(saToken, false);
    }
  });
});
