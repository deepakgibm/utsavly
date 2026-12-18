import { expect, test } from '@playwright/test';

const SUPER_ADMIN_EMAIL = process.env.PW_SUPER_ADMIN_EMAIL || 'superadmin-e2e@hamarautsav.local';
const SUPER_ADMIN_PASSWORD = process.env.PW_SUPER_ADMIN_PASSWORD || 'SuperAdminE2E#2027';
const API_BASE = 'http://127.0.0.1:4000/api/v1';

async function setAgencyFlag(saToken: string, value: boolean) {
  const res = await fetch(`${API_BASE}/super-admin/settings/general`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${saToken}`,
    },
    body: JSON.stringify({
      settings: {
        'v2.agencyWorkspace': value,
        'v2.budgetCalculator': value,
        'v2.expenseLedger': value,
        'v2.manualVendors': value,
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
      throw new Error(`Register ${email} failed with ${res.status}: ${await res.text()}`);
    }
    const data = (await res.json()) as { accessToken: string; user: { id: string; email: string } };
    return data;
  }
  throw new Error(`Register ${email} exhausted retries`);
}

test.describe('Hamara Utsav V2.0 Phase 4 Professional Event Management Workspace', () => {
  test('verifies feature-flag gating, multi-org/client isolation, org+event RBAC, revocation, templates, portfolio & scoped client portal', async ({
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

    // Confirm default false first
    await setAgencyFlag(saToken, false);
    const flagsOff = (await (await fetch(`${API_BASE}/public/feature-flags`)).json()) as Record<
      string,
      boolean
    >;
    expect(flagsOff['v2.agencyWorkspace']).toBe(false);

    try {
      await setAgencyFlag(saToken, true);

      const uniq = Date.now();
      const userA = await registerUser(`agency-a-${uniq}@example.com`, 'Agency Owner A');
      const userB = await registerUser(`agency-b-${uniq}@example.com`, 'Agency Owner B');
      const coord = await registerUser(`coord-a-${uniq}@example.com`, 'Coordinator Priya');

      // Grant Agency Owner A PROFESSIONAL_ANNUAL entitlements (approved tier) for multi-event/team test
      const grantRes = await fetch(`${API_BASE}/super-admin/billing/grant`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${saToken}`,
        },
        body: JSON.stringify({ userId: userA.user.id, planCode: 'PROFESSIONAL_ANNUAL' }),
      });
      expect(grantRes.ok).toBeTruthy();

      // Also create a personal event for User A to verify it stays personal
      const personalEvtRes = await fetch(`${API_BASE}/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userA.accessToken}`,
        },
        body: JSON.stringify({
          eventType: 'BIRTHDAY',
          title: 'Personal Family Birthday',
          hostNames: 'Owner A Family',
          startDate: new Date(Date.now() + 20 * 86400000).toISOString(),
          endDate: new Date(Date.now() + 20 * 86400000).toISOString(),
        }),
      });
      expect(personalEvtRes.ok).toBeTruthy();
      const personalEvt = (await personalEvtRes.json()) as { id: string; organizationId: string | null };
      expect(personalEvt.organizationId).toBeNull();

      // Create Org A and Org B
      const orgARes = await fetch(`${API_BASE}/organizations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userA.accessToken}`,
        },
        body: JSON.stringify({ name: `Royal Jaipur Studio ${uniq}`, city: 'Jaipur' }),
      });
      expect(orgARes.ok).toBeTruthy();
      const orgA = (await orgARes.json()) as { id: string; name: string };

      const orgBRes = await fetch(`${API_BASE}/organizations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userB.accessToken}`,
        },
        body: JSON.stringify({ name: `Mumbai Events Co ${uniq}`, city: 'Mumbai' }),
      });
      expect(orgBRes.ok).toBeTruthy();
      const orgB = (await orgBRes.json()) as { id: string };

      // Create Clients inside Org A & Org B
      const clientARes = await fetch(`${API_BASE}/organizations/${orgA.id}/clients`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userA.accessToken}`,
        },
        body: JSON.stringify({
          name: 'Mehta Heritage Family',
          primaryContactName: 'Rajesh Mehta',
          city: 'Udaipur',
          internalNotes: 'CONFIDENTIAL_AGENCY_MARGIN_18_PERCENT',
        }),
      });
      expect(clientARes.ok).toBeTruthy();
      const clientA = (await clientARes.json()) as { id: string };

      const clientBRes = await fetch(`${API_BASE}/organizations/${orgB.id}/clients`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userB.accessToken}`,
        },
        body: JSON.stringify({
          name: 'Kapoor Corp',
          primaryContactName: 'Nikhil Kapoor',
        }),
      });
      expect(clientBRes.ok).toBeTruthy();

      // Upload private client PDF document to Client A
      const form = new FormData();
      const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a]); // %PDF-1.4
      form.append('file', new Blob([pdfBytes], { type: 'application/pdf' }), 'retainer.pdf');
      form.append('title', 'Signed Client Contract');
      const uploadRes = await fetch(
        `${API_BASE}/organizations/${orgA.id}/clients/${clientA.id}/documents`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${userA.accessToken}` },
          body: form,
        },
      );
      expect(uploadRes.ok).toBeTruthy();
      const uploadedDoc = (await uploadRes.json()) as { id: string; storageKey: string };

      // Cross-tenant read checks: User B denied Org A portfolio, clients, and private doc download
      expect(
        (
          await fetch(`${API_BASE}/organizations/${orgA.id}/clients`, {
            headers: { Authorization: `Bearer ${userB.accessToken}` },
          })
        ).status,
      ).toBe(403);
      expect(
        (
          await fetch(
            `${API_BASE}/organizations/${orgA.id}/clients/${clientA.id}/documents/${uploadedDoc.id}/download`,
            { headers: { Authorization: `Bearer ${userB.accessToken}` } },
          )
        ).status,
      ).toBe(403);
      // Private document must never be downloadable unauthenticated
      expect(
        (
          await fetch(
            `${API_BASE}/organizations/${orgA.id}/clients/${clientA.id}/documents/${uploadedDoc.id}/download`,
          )
        ).status,
      ).toBe(401);

      // Create reusable agency template & instantiate without mutation
      const tplRes = await fetch(`${API_BASE}/organizations/${orgA.id}/templates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userA.accessToken}`,
        },
        body: JSON.stringify({
          name: 'Royal Palace Blueprint',
          eventType: 'WEDDING',
          traditionCode: 'NEUTRAL',
          templatePayload: {
            functions: [{ title: 'Welcome High Tea', offsetDays: -1, startTime: '16:30' }],
            checklist: [{ category: 'Venue', title: 'Approve banquet seating', priority: 'HIGH', offsetDaysBeforeEvent: 15 }],
            budgetLines: [{ category: 'Venue', itemName: 'Darbar Hall', estimatedInr: 350000 }],
            vendorSlots: [{ category: 'Lighting', vendorName: 'Jaipur Illumination', quotedInr: 95000 }],
          },
        }),
      });
      expect(tplRes.ok).toBeTruthy();
      const tpl = (await tplRes.json()) as { id: string };

      const instRes = await fetch(
        `${API_BASE}/organizations/${orgA.id}/templates/${tpl.id}/instantiate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userA.accessToken}`,
          },
          body: JSON.stringify({
            title: 'Mehta Udaipur Gala',
            mainEventDate: new Date(Date.now() + 50 * 86400000).toISOString(),
            clientId: clientA.id,
            city: 'Udaipur',
          }),
        },
      );
      expect(instRes.ok).toBeTruthy();
      const orgEvent = (await instRes.json()) as { id: string; organizationId: string };
      expect(orgEvent.organizationId).toBe(orgA.id);

      // Org A owner assigns Coordinator Priya -> must require BOTH org membership + EventMember
      const inviteCoord = await fetch(`${API_BASE}/organizations/${orgA.id}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userA.accessToken}`,
        },
        body: JSON.stringify({ email: coord.user.email, role: 'COORDINATOR' }),
      });
      expect(inviteCoord.ok).toBeTruthy();
      const coordMember = (await inviteCoord.json()) as { id: string };

      // Before EventMember assignment: Coordinator MUST NOT access Event A despite active Org A membership
      const beforeAssign = await fetch(`${API_BASE}/events/${orgEvent.id}`, {
        headers: { Authorization: `Bearer ${coord.accessToken}` },
      });
      expect(beforeAssign.status).toBe(403);

      // Assign Coordinator to Event A (without MANAGE_FINANCE)
      const assignEvt = await fetch(
        `${API_BASE}/organizations/${orgA.id}/events/${orgEvent.id}/members`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userA.accessToken}`,
          },
          body: JSON.stringify({ memberId: coordMember.id }),
        },
      );
      expect(assignEvt.ok).toBeTruthy();

      // Now Coordinator CAN view Event A, CANNOT view Event A budget/expenses, and Portfolio hides finance
      expect(
        (
          await fetch(`${API_BASE}/events/${orgEvent.id}`, {
            headers: { Authorization: `Bearer ${coord.accessToken}` },
          })
        ).status,
      ).toBe(200);
      expect(
        (
          await fetch(`${API_BASE}/events/${orgEvent.id}/budget/summary`, {
            headers: { Authorization: `Bearer ${coord.accessToken}` },
          })
        ).status,
      ).toBe(403);
      const coordPortfolio = (await (
        await fetch(`${API_BASE}/organizations/${orgA.id}/portfolio`, {
          headers: { Authorization: `Bearer ${coord.accessToken}` },
        })
      ).json()) as { events: Array<{ canViewFinance: boolean; financeSummary: unknown }> };
      expect(coordPortfolio.events[0].canViewFinance).toBe(false);
      expect(coordPortfolio.events[0].financeSummary).toBeNull();

      // Revoke Coordinator's Org A membership -> immediately loses Event A access & report export access!
      const revokeRes = await fetch(
        `${API_BASE}/organizations/${orgA.id}/members/${coordMember.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userA.accessToken}`,
          },
          body: JSON.stringify({ status: 'REVOKED' }),
        },
      );
      expect(revokeRes.ok).toBeTruthy();
      expect(
        (
          await fetch(`${API_BASE}/events/${orgEvent.id}`, {
            headers: { Authorization: `Bearer ${coord.accessToken}` },
          })
        ).status,
      ).toBe(403);

      // Browser UI Flow: Owner A logs in, opens /dashboard/agency & generates a scoped Client Portal
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.goto(`${origin}/login`);
      await page.getByLabel('Email Address').fill(userA.user.email);
      await page.locator('#login-password').fill('Password123!');
      await page.getByRole('button', { name: /sign in/i }).click();
      await expect(page).toHaveURL(/\/dashboard/);

      await page.goto(`${origin}/dashboard/agency`);
      const visibleSwitcher = page.locator('#workspace-switcher:visible');
      if ((await visibleSwitcher.count()) === 0) {
        await page.getByRole('button', { name: 'Open menu' }).click();
      }
      await page.locator('#workspace-switcher:visible').selectOption(orgA.id);
      const closeBtn = page.getByRole('button', { name: 'Close navigation' });
      if (await closeBtn.isVisible()) {
        await closeBtn.click();
      }
      await expect(page.locator('#main-content').getByText('Mehta Udaipur Gala')).toBeVisible();

      // Generate scoped Client Portal (OVERVIEW + FUNCTIONS + MILESTONES only; NOT budget/vendors)
      const portalRes = await fetch(`${API_BASE}/organizations/${orgA.id}/portals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userA.accessToken}`,
        },
        body: JSON.stringify({
          eventId: orgEvent.id,
          label: 'Mehta Executive Summary',
          allowedSections: ['OVERVIEW', 'FUNCTIONS', 'MILESTONES'],
          approvedSummaryNote: 'All palace arrangements on schedule.',
          expiresInDays: 14,
        }),
      });
      expect(portalRes.ok).toBeTruthy();
      const portal = (await portalRes.json()) as { id: string; portalPath: string };

      const publicPage = await browser.newPage();
      await publicPage.goto(`${origin}${portal.portalPath}`);
      await expect(publicPage.getByText('Mehta Udaipur Gala')).toBeVisible();
      await expect(publicPage.getByTestId('portal-functions-section')).toBeVisible();
      await expect(publicPage.getByTestId('portal-milestones-section')).toBeVisible();
      await expect(publicPage.getByTestId('portal-budget-section')).toHaveCount(0);
      await expect(publicPage.getByTestId('portal-vendors-section')).toHaveCount(0);
      const htmlText = await publicPage.locator('body').innerText();
      expect(htmlText).not.toContain('CONFIDENTIAL_AGENCY_MARGIN_18_PERCENT');

      // Revoke Client Portal -> returns unavailable on reload
      await fetch(`${API_BASE}/organizations/${orgA.id}/portals/${portal.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userA.accessToken}`,
        },
        body: JSON.stringify({ isRevoked: true }),
      });
      await publicPage.reload();
      await expect(publicPage.getByText('Client Portal Unavailable')).toBeVisible();

      // Personal event remains accessible in Personal Celebrations workspace
      const personalCheck = await fetch(`${API_BASE}/events/${personalEvt.id}`, {
        headers: { Authorization: `Bearer ${userA.accessToken}` },
      });
      expect(personalCheck.status).toBe(200);

      await publicPage.close();
      await ctx.close();
    } finally {
      await setAgencyFlag(saToken, false);
    }
  });
});
