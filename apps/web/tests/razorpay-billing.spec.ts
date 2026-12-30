import { expect, test } from '@playwright/test';

const SUPER_ADMIN_EMAIL = process.env.PW_SUPER_ADMIN_EMAIL || 'superadmin-e2e@hamarautsav.local';
const SUPER_ADMIN_PASSWORD = process.env.PW_SUPER_ADMIN_PASSWORD || 'SuperAdminE2E#2027';
const API_BASE = 'http://127.0.0.1:4000/api/v1';

async function setLiveBillingFlag(saToken: string, value: boolean) {
  const res = await fetch(`${API_BASE}/super-admin/settings/general`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${saToken}`,
    },
    body: JSON.stringify({
      settings: {
        'v2.liveBilling': value,
      },
    }),
  });
  expect(res.ok).toBeTruthy();
}

test.describe('Hamara Utsav Razorpay Subscriptions & Commercial Ledger', () => {
  test('verifies liveBilling gating, Razorpay sandbox checkout, HMAC rejection, receipts, auto-renew cancel & Super Admin refund', async ({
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

    await setLiveBillingFlag(saToken, false);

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
    const { accessToken: userToken, user: createdUser } = (await regRes.json()) as {
      accessToken: string;
      user: { id: string };
    };

    const hostCtx = await browser.newContext({ baseURL: origin });
    const saCtx = await browser.newContext({ baseURL: origin });
    const hostPage = await hostCtx.newPage();
    const saPage = await saCtx.newPage();
    const errors: string[] = [];
    hostPage.on('pageerror', (err) => errors.push(err.message));
    saPage.on('pageerror', (err) => errors.push(err.message));

    try {
      // 1. Live billing off by default -> checkout returns 403
      const disabledCheckout = await fetch(`${API_BASE}/subscriptions/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ targetPlanCode: 'PREMIUM_ANNUAL' }),
      });
      expect(disabledCheckout.status).toBe(403);

      // 2. Enable Razorpay billing -> preview upgrade must now be blocked (403)
      await setLiveBillingFlag(saToken, true);

      const blockedPreview = await fetch(`${API_BASE}/subscriptions/upgrade`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ targetPlanCode: 'PREMIUM_ANNUAL' }),
      });
      expect(blockedPreview.status).toBe(403);

      // 3. Invalid client signature rejection via API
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

      // 4. Login as host in browser -> upgrade to Premium Annual via Razorpay Checkout modal
      await hostPage.goto('/login');
      await hostPage.fill('input[type="email"]', freshEmail);
      await hostPage.fill('input[type="password"]', freshPassword);
      await hostPage.click('button[type="submit"]');
      await expect(hostPage).toHaveURL(/\/dashboard/);

      await hostPage.goto('/pricing');
      await expect(hostPage.getByText(/Razorpay Billing Active/i)).toBeVisible();
      await hostPage
        .locator('[data-testid="plan-card-PREMIUM_ANNUAL"]')
        .getByRole('button', { name: /Get Premium/i })
        .click();

      await expect(hostPage.getByText(/Razorpay Checkout \(SANDBOX\)/i)).toBeVisible();
      await hostPage.getByRole('button', { name: /Complete Sandbox Payment/i }).click();
      await expect(
        hostPage.getByText(/Payment captured and Premium activated via Razorpay Sandbox!/i),
      ).toBeVisible();

      // 5. Open dashboard -> verify Verified Purchase badge, receipt modal, and Cancel Auto-Renew
      await hostPage.goto('/dashboard');
      await expect(hostPage.getByText('Verified Purchase').first()).toBeVisible();
      await expect(hostPage.getByText(/INV-HU-/).first()).toBeVisible();
      await hostPage.getByRole('button', { name: 'View Receipt' }).first().click();
      await expect(hostPage.getByText(/Tax-Inclusive Receipt — INV-HU-/)).toBeVisible();
      await hostPage.getByRole('button', { name: 'Done', exact: true }).click();
      await hostPage.getByRole('button', { name: 'Cancel Auto-Renew' }).click();

      // 6. Super Admin Billing Ledger: verify net commercial revenue, preview exclusion, & issue refund
      await saPage.goto('/super-admin/login');
      await saPage.fill('#sa-email', SUPER_ADMIN_EMAIL);
      await saPage.fill('#sa-password', SUPER_ADMIN_PASSWORD);
      await saPage.click('button[type="submit"]');
      await expect(saPage).toHaveURL(/\/super-admin$/);
      await saPage.goto('/super-admin/billing');
      await expect(saPage.getByRole('heading', { name: 'Billing & Commercial Ledger' })).toBeVisible();
      await expect(saPage.getByText('MVP Preview (Non-Revenue)')).toBeVisible();
      await expect(saPage.getByText(freshEmail).first()).toBeVisible();

      saPage.once('dialog', (dialog) => dialog.accept('E2E verified sandbox refund test'));
      await saPage.getByRole('button', { name: 'Issue Refund' }).first().click();
      await expect(saPage.getByText(/Refund of INR 3000 processed and recorded cleanly/i)).toBeVisible();

      expect(errors).toEqual([]);
    } finally {
      await hostCtx.close();
      await saCtx.close();
      await setLiveBillingFlag(saToken, false);
      if (createdUser?.id) {
        await fetch(`${API_BASE}/super-admin/users/${createdUser.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${saToken}` },
        }).catch(() => {});
      }
    }
  });

  test('loads checkout.razorpay.com/v1/checkout.js and posts callback signature to /subscriptions/verify in RAZORPAY_CHECKOUT flow', async ({
    page,
  }) => {
    const uniq = Date.now();
    const email = `rzp-hosted-${uniq}@example.com`;
    const regRes = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Hosted Checkout Host',
        email,
        password: 'Password123!',
      }),
    });
    expect(regRes.ok).toBeTruthy();

    await page.addInitScript(() => {
      (window as any).__capturedRzpOptions = null;
    });

    await page.route('https://checkout.razorpay.com/v1/checkout.js', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: `
          window.Razorpay = function(opts) {
            window.__capturedRzpOptions = opts;
            return {
              on: function() {},
              open: function() {
                opts.handler({
                  razorpay_order_id: opts.order_id,
                  razorpay_payment_id: 'pay_rzp_mock_987',
                  razorpay_signature: 'sig_mock_abc'
                });
              }
            };
          };
        `,
      });
    });

    await page.route('**/api/v1/subscriptions/plans', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          mvpPreviewMode: false,
          liveBillingEnabled: true,
          gatewayMode: 'SANDBOX',
          checkoutFlow: 'RAZORPAY_CHECKOUT',
          currency: 'INR',
          notice: 'Razorpay Billing Active',
          annualPlans: [],
          eventPass: null,
          plans: [],
        }),
      });
    });

    await page.route('**/api/v1/subscriptions/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          mvpPreviewMode: false,
          liveBillingEnabled: true,
          gatewayMode: 'SANDBOX',
          checkoutFlow: 'RAZORPAY_CHECKOUT',
          planCode: 'FREE',
          status: 'ACTIVE',
          isExpired: false,
          allowedUpgrades: [
            { planCode: 'SINGLE_EVENT_PASS' },
            { planCode: 'PREMIUM_ANNUAL' },
            { planCode: 'PROFESSIONAL_ANNUAL' },
          ],
        }),
      });
    });

    let verifyBody: any = null;
    await page.route('**/api/v1/subscriptions/checkout', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          transactionId: '11111111-1111-4111-8111-111111111111',
          gateway: 'RAZORPAY',
          gatewayMode: 'SANDBOX',
          checkoutFlow: 'RAZORPAY_CHECKOUT',
          keyId: 'rzp_test_mock_key',
          gatewayOrderId: 'order_rzp_real_987',
          amountPaise: 300000,
          amountInr: 3000,
          currency: 'INR',
          planCode: 'PREMIUM_ANNUAL',
          planName: 'Premium',
          customerName: 'Hosted Checkout Host',
          customerEmail: email,
          taxNote: 'Tax-inclusive INR',
        }),
      });
    });

    await page.route('**/api/v1/subscriptions/verify', async (route) => {
      verifyBody = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          mvpPreviewMode: false,
          liveBillingEnabled: true,
          gatewayMode: 'SANDBOX',
          checkoutFlow: 'RAZORPAY_CHECKOUT',
          planCode: 'PREMIUM_ANNUAL',
          effectivePlanCode: 'PREMIUM_ANNUAL',
          tier: 'PREMIUM',
          status: 'ACTIVE',
          isExpired: false,
          allowedUpgrades: [],
          invoiceNumber: 'INV-HU-202612-11111111',
          transactionId: '11111111-1111-4111-8111-111111111111',
        }),
      });
    });

    await page.goto('/login');
    await page.fill('input[type="email"]', email);
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto('/pricing');
    await expect(page.getByText(/Razorpay Billing Active/i)).toBeVisible();
    await page
      .locator('[data-testid="plan-card-PREMIUM_ANNUAL"]')
      .getByRole('button', { name: /Get Premium/i })
      .click();

    await expect(page.getByText('TEST CHECKOUT')).toBeVisible();
    await page.getByRole('button', { name: /Pay ₹3,000 with Razorpay/i }).click();

    await expect(page.getByText(/Payment verified and Premium activated!/i)).toBeVisible();
    const rzpOpts = await page.evaluate(() => (window as any).__capturedRzpOptions);
    expect(rzpOpts.key).toBe('rzp_test_mock_key');
    expect(rzpOpts.order_id).toBe('order_rzp_real_987');
    expect(rzpOpts.amount).toBe(300000);
    expect(verifyBody).toEqual({
      transactionId: '11111111-1111-4111-8111-111111111111',
      razorpayOrderId: 'order_rzp_real_987',
      razorpayPaymentId: 'pay_rzp_mock_987',
      razorpaySignature: 'sig_mock_abc',
    });
  });
});
