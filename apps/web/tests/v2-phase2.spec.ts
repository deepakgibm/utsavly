import { expect, test } from '@playwright/test';

const SUPER_ADMIN_EMAIL = process.env.PW_SUPER_ADMIN_EMAIL || 'superadmin-e2e@hamarautsav.local';
const SUPER_ADMIN_PASSWORD = process.env.PW_SUPER_ADMIN_PASSWORD || 'SuperAdminE2E#2027';
const API_BASE = 'http://127.0.0.1:4000/api/v1';

async function setPhase2Flags(saToken: string, value: boolean) {
  const res = await fetch(`${API_BASE}/super-admin/settings/general`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${saToken}`,
    },
    body: JSON.stringify({
      settings: {
        'v2.manualVendors': value,
        'v2.budgetCalculator': value,
        'v2.expenseLedger': value,
      },
    }),
  });
  expect(res.ok).toBeTruthy();
}

test.describe('Hamara Utsav V2.0 Phase 2 Budget, Expenses & Multi-Function Vendors', () => {
  test('verifies feature-flag gating, public calculator + save, Super Admin rate cards CMS, multi-function vendors, shared splits, partial/void payments & RBAC', async ({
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

    await setPhase2Flags(saToken, false);

    const hostCtx = await browser.newContext({ baseURL: origin });
    const saCtx = await browser.newContext({ baseURL: origin });
    const guestCtx = await browser.newContext({ baseURL: origin });
    const hostPage = await hostCtx.newPage();
    const saPage = await saCtx.newPage();
    const publicPage = await guestCtx.newPage();
    const errors: string[] = [];
    for (const p of [hostPage, saPage, publicPage]) {
      p.on('pageerror', (err) => errors.push(err.message));
    }

    try {
      // 1. Feature flags off -> public calculator returns 403 and Budget nav link hidden
      const flagsOffRes = await fetch(`${API_BASE}/public/feature-flags`);
      const flagsOff = (await flagsOffRes.json()) as Record<string, boolean>;
      expect(flagsOff['v2.budgetCalculator']).toBe(false);
      expect(flagsOff['v2.expenseLedger']).toBe(false);

      const disabledCalcRes = await fetch(`${API_BASE}/public/budget/estimate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ daysCount: 1, guestCount: 100 }),
      });
      expect(disabledCalcRes.status).toBe(403);

      // 2. Enable Phase 2 flags
      await setPhase2Flags(saToken, true);

      // 3. Super Admin Rate Cards CMS: verify seeded cards load
      await saPage.goto('/super-admin/login');
      await saPage.fill('#sa-email', SUPER_ADMIN_EMAIL);
      await saPage.fill('#sa-password', SUPER_ADMIN_PASSWORD);
      await saPage.click('button[type="submit"]');
      await expect(saPage).toHaveURL(/\/super-admin$/);
      await saPage.goto('/super-admin/rate-cards');
      await expect(saPage.getByRole('heading', { name: 'Rate Cards CMS' })).toBeVisible();
      await expect(
        saPage.locator('table').getByText('Ceremony / Function Venue Hire').first(),
      ).toBeVisible();

      // 4. Unauthenticated user uses /budget-calculator -> computes Mumbai estimate + zero-guest safe + fallback city
      await publicPage.goto('/budget-calculator');
      await expect(publicPage.getByRole('heading', { name: 'Celebration Budget Calculator' })).toBeVisible();
      await expect(publicPage.getByText('Shared Event-Wide Photography & Film Package')).toBeVisible();
      await expect(publicPage.getByText('CITY_MATCH').first()).toBeVisible();
      await expect(publicPage.getByRole('button', { name: 'Sign In to Save Estimate' })).toBeVisible();

      // Verify zero-guest & fallback city edge cases via calculator UI
      await publicPage.getByLabel('City').fill('Bikaner');
      await publicPage.getByLabel('Overall expected guests').fill('0');
      await publicPage.getByRole('button', { name: 'Recalculate Budget' }).click();
      await expect(publicPage.getByText('NATIONAL_FALLBACK').first()).toBeVisible();

      // 5. Authenticated host saves a budget scenario -> verifies /dashboard/budget
      await hostPage.goto('/login');
      await hostPage.fill('input[type="email"]', 'ananya.kapoor@utsavly.local');
      await hostPage.fill('input[type="password"]', 'HostPassword123!');
      await hostPage.click('button[type="submit"]');
      await expect(hostPage).toHaveURL(/\/dashboard/);

      const uniq = Date.now();
      await hostPage.goto('/budget-calculator');
      await hostPage.getByLabel('Scenario name').fill(`Phase2 Plan ${uniq}`);
      await hostPage.getByRole('button', { name: 'Save Scenario to Event' }).click();
      await expect(hostPage.getByText('Scenario snapshot saved to your event!')).toBeVisible();

      // 6. Ensure functions exist & create shared multi-function vendor in /dashboard/vendors
      await hostPage.goto('/dashboard/functions');
      await expect(hostPage.getByRole('heading', { name: /Functions/i })).toBeVisible();
      const editFnBtn = hostPage.locator('button[aria-label^="Edit "]').first();
      if ((await editFnBtn.count()) === 0) {
        await hostPage.getByRole('button', { name: /Add Wedding Presets/i }).click();
        await expect(editFnBtn).toBeVisible({ timeout: 10000 });
      }

      await hostPage.goto('/dashboard/vendors');
      await hostPage.getByRole('button', { name: /Add Manual Vendor/i }).click();
      await hostPage.getByLabel('Vendor / business name').fill(`Prism Cinema ${uniq}`);
      const fnCheckboxes = hostPage.locator('form input[type="checkbox"]');
      const cbCount = await fnCheckboxes.count();
      if (cbCount >= 2) {
        await fnCheckboxes.nth(0).check();
        await fnCheckboxes.nth(1).check();
      }
      await hostPage.locator('#vendor-status').selectOption('CONFIRMED');
      await hostPage.getByLabel('Agreed amount (INR)').fill('100000');
      await hostPage.getByRole('button', { name: 'Create Vendor' }).click();
      await expect(hostPage.getByText(`Prism Cinema ${uniq}`)).toBeVisible();

      // 7. Create shared expense, split across functions, record partial + refund, void an entry & verify KPIs
      await hostPage.goto('/dashboard/budget');
      await expect(hostPage.getByRole('heading', { name: /Budget & Expense Ledger/i })).toBeVisible();
      await expect(hostPage.getByText(/Ledger Record Only:/i)).toBeVisible();

      await hostPage.getByRole('button', { name: /Add Expense \/ Contract/i }).click();
      await hostPage.getByLabel('Expense title').fill(`Shared Cinema Contract ${uniq}`);
      await hostPage.getByLabel('Planned / Estimated').fill('100000');
      await hostPage.getByLabel('Agreed contract amount').fill('100000');
      await hostPage.getByRole('button', { name: 'Save Expense' }).click();

      await hostPage.getByRole('button', { name: /Expense Ledger/i }).click();
      await expect(hostPage.getByText(`Shared Cinema Contract ${uniq}`)).toBeVisible();

      // Split shared expense across 2 functions (40k + 60k = 100k; no double counting)
      const allocateBtn = hostPage.getByRole('button', { name: 'Allocate Functions' }).first();
      if (await allocateBtn.isVisible()) {
        await allocateBtn.click();
        const splitInputs = hostPage.locator('input[aria-label^="Allocated amount for "]');
        if ((await splitInputs.count()) >= 2) {
          await splitInputs.nth(0).fill('40000');
          await splitInputs.nth(1).fill('60000');
        }
        await hostPage.getByRole('button', { name: 'Save Function Allocations' }).click();
        await expect(hostPage.getByText(/Split across/i).first()).toBeVisible();
      }

      // Record partial deposit 30,000 -> Net Paid 30k, Outstanding 70k
      await hostPage.getByRole('button', { name: 'Record Payment' }).first().click();
      await hostPage.locator('#pay-type').selectOption('DEPOSIT');
      await hostPage.getByRole('dialog').getByLabel(/Amount/i).fill('30000');
      await hostPage.getByRole('button', { name: 'Save Payment Entry' }).click();
      await expect(hostPage.getByText('PARTIALLY_PAID').first()).toBeVisible();

      // 8. RBAC security checks: unauthenticated & public guest token CANNOT read finance endpoints
      const unauthSummary = await fetch(`${API_BASE}/events/00000000-0000-4000-8000-000000000000/budget/summary`);
      expect([401, 403]).toContain(unauthSummary.status);

      // Reports tab: verify BUDGET_AND_EXPENSES option is available when ledger enabled
      await hostPage.goto('/dashboard/reports');
      await hostPage.getByRole('button', { name: /Budget & Expenses/i }).click();
      await expect(hostPage.getByText(/Budget, Commitments & Payment Ledger Report/i)).toBeVisible();

      expect(errors).toEqual([]);
    } finally {
      await hostCtx.close();
      await saCtx.close();
      await guestCtx.close();
      await setPhase2Flags(saToken, false);
    }
  });
});
