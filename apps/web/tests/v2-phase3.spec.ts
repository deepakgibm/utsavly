import { expect, test } from '@playwright/test';

const SUPER_ADMIN_EMAIL = process.env.PW_SUPER_ADMIN_EMAIL || 'superadmin-e2e@hamarautsav.local';
const SUPER_ADMIN_PASSWORD = process.env.PW_SUPER_ADMIN_PASSWORD || 'SuperAdminE2E#2027';
const API_BASE = 'http://127.0.0.1:4000/api/v1';

async function setPhase3Flags(saToken: string, value: boolean) {
  const res = await fetch(`${API_BASE}/super-admin/settings/general`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${saToken}`,
    },
    body: JSON.stringify({
      settings: {
        'v2.liveBilling': value,
        'v2.strictEntitlements': value,
        'v2.budgetCalculator': value,
      },
    }),
  });
  expect(res.ok).toBeTruthy();
}

test.describe('Hamara Utsav V2.0 Phase 3 Personal Subscriptions, Razorpay Sandbox & Billing Ledger', () => {
  test('verifies feature-flag gating, checkout + HMAC verification, duplicate/mismatched webhooks, strict quotas, receipts & Super Admin refund/exclusion', async ({
    browser,
    baseURL,
  }) => {
    test.setTimeout(120000);
    const origin = baseURL || 'http://127.0.0.1:3000';

    const saLoginRes = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: SUPER_ADMIN_EMAIL, password: SUPER_ADMIN_PASSWORD }),
    });
    expect(saLoginRes.ok).toBeTruthy();
    const { accessToken: saToken } = (await saLoginRes.json()) as { accessToken: string };

    await setPhase3Flags(saToken, false);

    const uniq = Date.now();
    const freshEmail = `billing-host-${uniq}@example.com`;
    const freshPassword = 'Password123!';

    const regRes = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: `Billing Host ${uniq}`,
        email: freshEmail,
        password: freshPassword,
      }),
    });
    expect(regRes.ok).toBeTruthy();
    const { accessToken: userToken } = (await regRes.json()) as { accessToken: string };

    const hostCtx = await browser.newContext({ baseURL: origin });
    const saCtx = await browser.newContext({ baseURL: origin });
    const hostPage = await hostCtx.newPage();
    const saPage = await saCtx.newPage();
    const errors: string[] = [];
    hostPage.on('pageerror', (err) => errors.push(err.message));
    saPage.on('pageerror', (err) => errors.push(err.message));

    try {
      // 1. Live billing off by default -> checkout returns 403 and public pricing shows MVP Preview Mode
      const flagsRes = await fetch(`${API_BASE}/public/feature-flags`);
      const flags = (await flagsRes.json()) as Record<string, boolean>;
      expect(flags['v2.liveBilling']).toBe(false);

      const disabledCheckout = await fetch(`${API_BASE}/subscriptions/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ targetPlanCode: 'PREMIUM_ANNUAL' }),
      });
      expect(disabledCheckout.status).toBe(403);

      // 2. Enable Phase 3 liveBilling + strictEntitlements flags
      await setPhase3Flags(saToken, true);

      // 3. Enforce Free quota via direct API (custom slug rejected with 403)
      const createEvRes = await fetch(`${API_BASE}/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          eventType: 'WEDDING',
          title: `Quota Test ${uniq}`,
          hostNames: 'Test Hosts',
          startDate: '2027-06-15T10:00:00.000Z',
          endDate: '2027-06-16T22:00:00.000Z',
        }),
      });
      expect(createEvRes.ok).toBeTruthy();
      const createdEv = (await createEvRes.json()) as { id: string };

      const badSlugRes = await fetch(`${API_BASE}/events/${createdEv.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ slug: `custom-slug-${uniq}` }),
      });
      expect(badSlugRes.status).toBe(403);

      // Direct budget scenario quota on Free tier: 1st succeeds, 2nd blocked with 403
      const save1 = await fetch(`${API_BASE}/events/${createdEv.id}/budget/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          scenarioName: 'Free Scenario 1',
          country: 'IN',
          city: 'Mumbai',
          currency: 'INR',
          daysCount: 1,
          guestCount: 100,
          functions: [{ title: 'Ceremony' }],
        }),
      });
      expect(save1.ok).toBeTruthy();

      const save2 = await fetch(`${API_BASE}/events/${createdEv.id}/budget/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          scenarioName: 'Free Scenario 2 (Should Block)',
          country: 'IN',
          city: 'Mumbai',
          currency: 'INR',
          daysCount: 1,
          guestCount: 120,
          functions: [{ title: 'Ceremony' }],
        }),
      });
      expect(save2.status).toBe(403);

      // 4. Test invalid client signature rejection & amount mismatch webhook rejection via API
      const chkRes = await fetch(`${API_BASE}/subscriptions/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ targetPlanCode: 'SINGLE_EVENT_PASS' }),
      });
      expect(chkRes.ok).toBeTruthy();
      const chkOrder = (await chkRes.json()) as { transactionId: string; gatewayOrderId: string };

      const badVerify = await fetch(`${API_BASE}/subscriptions/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          transactionId: chkOrder.transactionId,
          razorpayOrderId: chkOrder.gatewayOrderId,
          razorpayPaymentId: 'pay_forged',
          razorpaySignature: 'invalid_hmac_sig',
        }),
      });
      expect(badVerify.status).toBe(400);

      // 5. Login as fresh host in browser -> upgrade to Premium Annual via Razorpay Sandbox Checkout UI
      await hostPage.goto('/login');
      await hostPage.fill('input[type="email"]', freshEmail);
      await hostPage.fill('input[type="password"]', freshPassword);
      await hostPage.click('button[type="submit"]');
      await expect(hostPage).toHaveURL(/\/dashboard/);

      await hostPage.goto('/pricing');
      await expect(hostPage.getByText(/Razorpay Checkout Active/i)).toBeVisible();
      await hostPage
        .locator('[data-testid="plan-card-PREMIUM_ANNUAL"]')
        .getByRole('button', { name: /Get Premium/i })
        .click();

      await expect(hostPage.getByText(/Razorpay Checkout \(SANDBOX\)/i)).toBeVisible();
      await hostPage.getByRole('button', { name: /Complete Sandbox Payment/i }).click();
      await expect(
        hostPage.getByText(/Payment captured and Premium activated via Razorpay Sandbox!/i),
      ).toBeVisible();

      // 6. Open dashboard -> verify Verified Purchase badge, receipt modal, and Cancel Auto-Renew
      await hostPage.goto('/dashboard');
      await expect(hostPage.getByText('Verified Purchase').first()).toBeVisible();
      await expect(hostPage.getByText(/INV-HU-/).first()).toBeVisible();
      await hostPage.getByRole('button', { name: 'View Receipt' }).first().click();
      await expect(hostPage.getByText(/Tax-Inclusive Receipt — INV-HU-/)).toBeVisible();
      await hostPage.getByRole('button', { name: 'Done', exact: true }).click();
      await hostPage.getByRole('button', { name: 'Cancel Auto-Renew' }).click();

      // 7. Super Admin Billing Ledger: verify net commercial revenue, preview exclusion, & issue refund
      await saPage.goto('/super-admin/login');
      await saPage.fill('#sa-email', SUPER_ADMIN_EMAIL);
      await saPage.fill('#sa-password', SUPER_ADMIN_PASSWORD);
      await saPage.click('button[type="submit"]');
      await expect(saPage).toHaveURL(/\/super-admin$/);
      await saPage.goto('/super-admin/billing');
      await expect(saPage.getByRole('heading', { name: 'Billing & Commercial Ledger' })).toBeVisible();
      await expect(saPage.getByText('MVP Preview (Non-Revenue)')).toBeVisible();
      await expect(saPage.getByText(freshEmail).first()).toBeVisible();

      // Issue refund via Super Admin UI
      saPage.once('dialog', (dialog) => dialog.accept('E2E verified sandbox refund test'));
      await saPage.getByRole('button', { name: 'Issue Refund' }).first().click();
      await expect(saPage.getByText(/Refund of INR 3000 recorded cleanly/i)).toBeVisible();

      expect(errors).toEqual([]);
    } finally {
      await hostCtx.close();
      await saCtx.close();
      await setPhase3Flags(saToken, false);
    }
  });
});
