import { expect, test } from '@playwright/test';

const SUPER_ADMIN_EMAIL = process.env.PW_SUPER_ADMIN_EMAIL || 'superadmin-e2e@hamarautsav.local';
const SUPER_ADMIN_PASSWORD = process.env.PW_SUPER_ADMIN_PASSWORD || 'SuperAdminE2E#2027';
const API_BASE = 'http://127.0.0.1:4000/api/v1';

async function setV2Flags(saToken: string, value: boolean) {
  const res = await fetch(`${API_BASE}/super-admin/settings/general`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${saToken}`,
    },
    body: JSON.stringify({
      settings: {
        'v2.culturalDecoupling': value,
        'v2.planningV2': value,
        'v2.manualVendors': value,
        'v2.strictEntitlements': false,
        'v2.contactInbox': value,
      },
    }),
  });
  expect(res.ok).toBeTruthy();
}

test.describe('Hamara Utsav V2.0 Phase 1B Event Planning Foundation', () => {
  test('verifies feature-flag gating, contact inbox, manual vendors, function requirements, planning v2 DAG & public DTO isolation', async ({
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

    await setV2Flags(saToken, false);

    const hostCtx = await browser.newContext({ baseURL: origin });
    const saCtx = await browser.newContext({ baseURL: origin });
    const page = await hostCtx.newPage();
    const saPage = await saCtx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (err) => {
      console.error('HOST PAGEERROR:', err);
      errors.push(err.message);
    });
    saPage.on('pageerror', (err) => {
      console.error('SA PAGEERROR:', err);
      errors.push(err.message);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error('HOST CONSOLE ERROR:', msg.text());
    });
    saPage.on('console', (msg) => {
      if (msg.type() === 'error') console.error('SA CONSOLE ERROR:', msg.text());
    });

    try {
      // 1. Verify public feature flags default to false
      const flagsOffRes = await fetch(`${API_BASE}/public/feature-flags`);
      expect(flagsOffRes.ok).toBeTruthy();
      const flagsOff = (await flagsOffRes.json()) as Record<string, boolean>;
      expect(flagsOff['v2.planningV2']).toBe(false);
      expect(flagsOff['v2.manualVendors']).toBe(false);

      // 2. Login as host with flags OFF -> Event Vendors link must stay hidden
      await page.goto('/login');
      await page.fill('input[type="email"]', 'ananya.kapoor@utsavly.local');
      await page.fill('input[type="password"]', 'HostPassword123!');
      await page.click('button[type="submit"]');
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.getByRole('link', { name: 'Event Vendors' })).toHaveCount(0);

      // 3. Enable V2 Phase 1B flags
      await setV2Flags(saToken, true);

      // 4. Submit /contact inquiry & verify it persists in Super Admin Inbox
      const uniq = Date.now();
      await saPage.goto('/contact');
      await saPage.fill('input[name="name"]', `Phase1B Guest ${uniq}`);
      await saPage.fill('input[name="email"]', `phase1b-${uniq}@example.com`);
      await saPage.fill('input[name="eventType"]', 'Destination Wedding');
      await saPage.fill('textarea[name="message"]', 'Testing persistent contact inquiry in Phase 1B.');
      await saPage.getByRole('button', { name: 'Send Message' }).click();
      await expect(saPage.getByText(/Message received/i)).toBeVisible();

      await saPage.goto('/super-admin/login');
      await saPage.fill('#sa-email', SUPER_ADMIN_EMAIL);
      await saPage.fill('#sa-password', SUPER_ADMIN_PASSWORD);
      await saPage.click('button[type="submit"]');
      await expect(saPage).toHaveURL(/\/super-admin$/);
      await saPage.goto('/super-admin/settings');
      await expect(saPage.getByText(`Phase1B Guest ${uniq}`)).toBeVisible();
      await saPage.getByLabel(`Status for Phase1B Guest ${uniq}`).selectOption('REVIEWED');

      // 5. Reload Host Overview with V2 flags enabled -> inspect Operational Lifecycle & Event Vendors nav link
      await page.goto('/dashboard');
      await page.reload();
      await expect(page.getByText('Operational Lifecycle & Readiness')).toBeVisible({ timeout: 15000 });
      const openMenu = page.getByRole('button', { name: 'Open menu' });
      if (await openMenu.isVisible()) {
        await openMenu.click();
      }
      await expect(page.getByRole('link', { name: 'Event Vendors' }).first()).toBeVisible();
      const closeMenu = page.getByRole('button', { name: 'Close menu' });
      if (await closeMenu.isVisible()) {
        await closeMenu.click();
      }
      await page.locator('#op-status-select').selectOption('CONFIRMED');

      // 6. Create account-free manual vendor in /dashboard/vendors
      await page.goto('/dashboard/vendors');
      await expect(page.getByRole('heading', { name: 'Private Event Vendors' })).toBeVisible();
      await page.getByRole('button', { name: /Add Manual Vendor/i }).click();
      await page.getByLabel('Vendor / business name').fill(`Royal Florals ${uniq}`);
      await page.getByLabel('Contact person').fill('Ramesh Sharma');
      await page.getByLabel('Quoted amount (INR)').fill('150000');
      await page.getByLabel('Agreed amount (INR)').fill('135000');
      await page.locator('#vendor-status').selectOption('CONFIRMED');
      await page.getByRole('button', { name: 'Create Vendor' }).click();
      await expect(page.getByText(`Royal Florals ${uniq}`)).toBeVisible();

      // 7. Function Requirements modal: seed suggestions + custom item
      await page.goto('/dashboard/functions');
      await expect(page.getByRole('heading', { name: /Functions/i })).toBeVisible();
      const reqButton = page.locator('button[aria-label^="Requirements for "]').first();
      if ((await reqButton.count()) === 0) {
        await page.getByRole('button', { name: /Add Wedding Presets/i }).click();
      }
      await expect(reqButton).toBeVisible({ timeout: 10000 });
      await reqButton.click();
      await page.getByRole('button', { name: /Seed Function Suggestions/i }).click();
      await page.getByLabel('Requirement item').fill(`Stage Signage ${uniq}`);
      await page.getByRole('button', { name: 'Add Requirement' }).click();
      await expect(page.getByText(`Stage Signage ${uniq}`)).toBeVisible();
      await page.getByLabel(`Status for Stage Signage ${uniq}`).selectOption('ARRANGED');
      await page.keyboard.press('Escape');

      // 8. Planning V2: Apply Template, Kanban/Timeline switch, M2M dependency + Cycle rejection
      await page.goto('/dashboard/planning');
      await page.getByRole('button', { name: /Apply Timeline Template/i }).click();
      await expect(page.getByRole('button', { name: /Apply Selected Template/i })).toBeVisible();
      await page.getByRole('button', { name: /Apply Selected Template/i }).click();
      await expect(page.getByText(/Added \d+ tasks/i)).toBeVisible();
      await page.getByRole('button', { name: 'Close', exact: true }).click();

      await page.getByRole('button', { name: 'Kanban' }).click();
      await expect(page.locator('span', { hasText: 'Waiting Confirmation' }).first()).toBeVisible();
      await page.getByRole('button', { name: 'Timeline', exact: true }).click();
      await page.getByRole('button', { name: 'List', exact: true }).click();

      for (const title of [`DAG Task Alpha ${uniq}`, `DAG Task Beta ${uniq}`]) {
        await page.getByRole('button', { name: 'New Task' }).click();
        await page.getByLabel('Task title').fill(title);
        await page.getByRole('button', { name: 'Create Task' }).click();
        await expect(page.getByText(title)).toBeVisible();
      }

      // Make Beta depend on Alpha
      await page.getByLabel(`Operations and dependencies for DAG Task Beta ${uniq}`).click();
      const depSelect = page.getByLabel('Add prerequisite dependency');
      const alphaOption = await depSelect
        .locator('option', { hasText: `DAG Task Alpha ${uniq}` })
        .first()
        .getAttribute('value');
      expect(alphaOption).toBeTruthy();
      await depSelect.selectOption(alphaOption!);
      await page.getByRole('button', { name: 'Add', exact: true }).click();
      await expect(page.getByText(`DAG Task Alpha ${uniq}`).last()).toBeVisible();
      await page.keyboard.press('Escape');

      // Attempting Alpha -> Beta must reject circular dependency
      await page.getByLabel(`Operations and dependencies for DAG Task Alpha ${uniq}`).click();
      const depSelect2 = page.getByLabel('Add prerequisite dependency');
      const betaOption = await depSelect2
        .locator('option', { hasText: `DAG Task Beta ${uniq}` })
        .first()
        .getAttribute('value');
      expect(betaOption).toBeTruthy();
      await depSelect2.selectOption(betaOption!);
      await page.getByRole('button', { name: 'Add', exact: true }).click();
      await expect(page.getByText(/Circular task dependency detected/i)).toBeVisible();

      // 9. Public guest invitation DTO isolation check: zero private operations leak
      const hostLoginRes = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'ananya.kapoor@utsavly.local',
          password: 'HostPassword123!',
        }),
      });
      const { accessToken: hostToken } = (await hostLoginRes.json()) as { accessToken: string };
      const evRes = await fetch(`${API_BASE}/events`, {
        headers: { Authorization: `Bearer ${hostToken}` },
      });
      const hostEvents = (await evRes.json()) as Array<{ slug?: string; status: string }>;
      const publishedEvent = hostEvents.find((e) => e.slug && e.status === 'PUBLISHED');
      if (publishedEvent?.slug) {
        const pubRes = await fetch(`${API_BASE}/public/event/${publishedEvent.slug}`);
        expect(pubRes.ok).toBeTruthy();
        const pubJson = JSON.stringify(await pubRes.json());
        expect(pubJson).not.toContain(`Royal Florals ${uniq}`);
        expect(pubJson).not.toContain(`Stage Signage ${uniq}`);
        expect(pubJson).not.toContain(`DAG Task Alpha ${uniq}`);
      }

      expect(errors).toEqual([]);
    } finally {
      await hostCtx.close();
      await saCtx.close();
      await setV2Flags(saToken, false);
    }
  });
});
