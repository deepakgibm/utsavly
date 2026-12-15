import { expect, test } from '@playwright/test';

const SUPER_ADMIN_EMAIL = process.env.PW_SUPER_ADMIN_EMAIL || 'superadmin-e2e@hamarautsav.local';
const SUPER_ADMIN_PASSWORD = process.env.PW_SUPER_ADMIN_PASSWORD || 'SuperAdminE2E#2027';

test.describe('Hamara Utsav Super Admin Portal', () => {
  test('blocks unauthorized user login & renders full Super Admin CRUD workflows', async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const openNavAndClick = async (label: string) => {
      const openMenu = page.getByRole('button', { name: 'Open menu' });
      if (await openMenu.isVisible()) {
        await openMenu.click();
      }
      await page.getByRole('link', { name: label }).first().click();
    };

    // 1. Unauthenticated access to /super-admin redirects to /super-admin/login
    await page.goto('/super-admin');
    await expect(page).toHaveURL(/\/super-admin\/login/);

    // 2. Non-super-admin host login attempt is denied with 403
    await page.fill('#sa-email', 'ananya@example.com');
    await page.fill('#sa-password', 'Password123!');
    await page.click('button[type="submit"]');
    await expect(page.getByText(/Access denied/i)).toBeVisible();

    // 3. Provisioned Super Admin login succeeds
    await page.fill('#sa-email', SUPER_ADMIN_EMAIL);
    await page.fill('#sa-password', SUPER_ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/super-admin$/);
    await expect(page.getByRole('heading', { name: 'Platform Dashboard' })).toBeVisible();
    await expect(page.getByText('Registered Users', { exact: true })).toBeVisible();
    await expect(page.getByText('Households & Invitations', { exact: true })).toBeVisible();
    await expect(page.getByText('RSVPs & Expected Attendees', { exact: true })).toBeVisible();

    // 4. Date filter pills work
    await page.getByRole('button', { name: 'Last 7 days' }).click();
    await expect(page.getByText('User Registration Trends')).toBeVisible();

    // 5. Navigate to User Management & create user
    await openNavAndClick('User Management');
    await expect(page).toHaveURL(/\/super-admin\/users/);
    const uniq = `${testInfo.project.name}-${Date.now()}`;
    const testUserEmail = `e2e-host-${uniq}@hamarautsav.local`;
    await page.getByRole('button', { name: 'Create User' }).click();
    await page.locator('form input').first().fill(`E2E Host ${uniq}`);
    await page.locator('form input[type="email"]').fill(testUserEmail);
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText(/User created successfully/i)).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();

    // 6. Open User Details and inspect tabs
    await page.getByRole('link', { name: `E2E Host ${uniq}` }).first().click();
    await expect(page).toHaveURL(/\/super-admin\/users\//);
    await expect(page.getByRole('button', { name: 'Overview' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Events' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'RSVP Responses' })).toBeVisible();
    await page.getByRole('button', { name: 'Activity' }).click();

    // 7. Navigate through remaining modules cleanly
    for (const [label, path] of [
      ['Event Management', '/super-admin/events'],
      ['Invitation Management', '/super-admin/invitations'],
      ['Guest Management', '/super-admin/guests'],
      ['RSVP Management', '/super-admin/rsvps'],
      ['Travel & Hospitality', '/super-admin/travel-hospitality'],
      ['Reports & Analytics', '/super-admin/reports'],
      ['Activity & Audit Logs', '/super-admin/audit-logs'],
      ['Platform Settings', '/super-admin/settings'],
    ] as const) {
      await openNavAndClick(label);
      await expect(page).toHaveURL(new RegExp(path));
    }

    // 8. Check Platform Settings content rendered
    await expect(page.getByText('General Platform Controls')).toBeVisible();
    await expect(page.getByText('Subscription Plan Limits')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
