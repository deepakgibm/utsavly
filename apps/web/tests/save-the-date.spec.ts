import { expect, test } from '@playwright/test';

const API_URL = process.env.E2E_API_URL || 'http://127.0.0.1:4000/api/v1';

async function registerHost(request: import('@playwright/test').APIRequestContext, suffix: string) {
  const email = `std-test-${suffix}@utsavly.test`;
  const password = 'Password123!';
  const res = await request.post(`${API_URL}/auth/register`, {
    data: {
      fullName: `SaveTheDate Host ${suffix}`,
      email,
      password,
    },
  });
  expect(res.ok(), `Register failed: ${res.status()}`).toBeTruthy();
  return res.json();
}

test.describe('Save the Date (Independent Wedding Feature)', () => {
  test('Wedding choice screen, 8 templates, designer, publish, public view & isolation', async ({
    page,
    request,
    context,
  }) => {
    const statusRes = await request.get(`${API_URL}/save-the-date/status`);
    expect(statusRes.ok()).toBeTruthy();
    const statusBody = await statusRes.json();
    test.skip(
      !statusBody.enabled,
      'SAVE_THE_DATE_ENABLED flag is disabled; enable it in staging/test to run E2E suite.',
    );

    const uniq = Date.now().toString(36);
    const { accessToken, refreshToken, user } = await registerHost(request, uniq);

    await page.addInitScript(
      ({ at, rt, u }) => {
        window.localStorage.setItem('utsavly_access_token', at);
        window.localStorage.setItem('utsavly_refresh_token', rt);
        window.localStorage.setItem('utsavly_user', JSON.stringify(u));
      },
      { at: accessToken, rt: refreshToken, u: user },
    );

    // 1. Wedding selection screen shows two distinct options
    await page.goto('/dashboard/events/new');
    await page.getByRole('button', { name: /Wedding/i }).first().click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await expect(page.getByTestId('wedding-choice-screen')).toBeVisible();
    await expect(page.getByTestId('choose-wedding-invitation')).toBeVisible();
    await expect(page.getByTestId('choose-save-the-date')).toBeVisible();

    // 2. Selecting "Wedding Invitation" still opens the untouched existing flow
    await page.getByTestId('choose-wedding-invitation').click();
    await expect(page.getByLabel('Main Wedding Date', { exact: false })).toBeVisible();

    // 3. Go back and select "Save the Date" -> independent 5-step creation flow
    await page.goto('/dashboard/events/new');
    await page.getByRole('button', { name: /Wedding/i }).first().click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByTestId('choose-save-the-date').click();
    await expect(page).toHaveURL(/\/dashboard\/save-the-date\/new/);

    // Step 1: Basic Details
    await page.getByLabel("Groom's Full Name").fill('Aarav');
    await page.getByLabel("Bride's Full Name").fill('Meera');
    await page.getByLabel('Wedding Date').fill('2027-02-14');
    await expect(page.getByText(/Sunday, 14 February 2027/i)).toBeVisible();
    await page.getByRole('textbox', { name: /Event Time/i }).fill('6:30 PM onwards');
    await page.getByLabel('Venue Name').fill('Rambagh Palace Lawns');
    await page.getByLabel('City').fill('Jaipur');
    await page.getByRole('button', { name: /Next Step/i }).click();

    // Step 2: Select Template — verify all 8 templates render
    const slugs = [
      'floral-romance',
      'royal-indian-wedding',
      'minimalist-elegance',
      'pastel-garden',
      'royal-mughal',
      'modern-luxury',
      'traditional-indian',
      'destination-wedding',
    ];
    for (const slug of slugs) {
      await expect(page.getByTestId(`std-template-${slug}`)).toBeVisible();
    }
    await page.getByTestId('std-template-royal-mughal').click();
    await page.getByRole('button', { name: /Next Step/i }).click();

    // Step 3: Independent Designer
    await expect(page.getByTestId('std-card-canvas')).toBeVisible();
    await expect(page.getByTestId('std-couple-names')).toContainText('Aarav');
    await expect(page.getByTestId('std-couple-names')).toContainText('Meera');

    // Customize separator & test undo/redo
    await page.getByRole('button', { name: 'Couple' }).click();
    await page.getByRole('button', { name: 'weds', exact: true }).click();
    await expect(page.getByTestId('std-couple-names')).toContainText('weds');
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByTestId('std-couple-names')).toContainText('&');
    await page.getByRole('button', { name: 'Redo' }).click();
    await expect(page.getByTestId('std-couple-names')).toContainText('weds');

    // Switch template preserving details
    await page.getByRole('button', { name: /Template:/i }).click();
    await page.getByTestId('std-template-floral-romance').click();
    await expect(page.getByTestId('std-couple-names')).toContainText('Aarav');
    await expect(page.getByTestId('std-couple-names')).toContainText('Meera');

    // Save Draft
    await page.getByRole('button', { name: /Save Draft/i }).click();
    await expect(page.getByText(/Draft saved successfully/i)).toBeVisible({ timeout: 10000 });

    // Publish Card
    await page.getByRole('button', { name: /Publish Card/i }).click();
    await expect(page.getByText(/Your Save the Date is Live/i)).toBeVisible({ timeout: 10000 });

    // Verify public card link renders without authentication and has NO RSVP form
    const publicLinkEl = page.locator('a[href*="wa.me"]');
    await expect(publicLinkEl).toBeVisible();

    const listRes = await request.get(`${API_URL}/save-the-date`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const cards = await listRes.json();
    expect(cards.length).toBeGreaterThan(0);
    const createdCard = cards[0];
    expect(createdCard.status).toBe('PUBLISHED');
    expect(createdCard.slug).toBeTruthy();

    // Open in fresh anonymous browser context (no login)
    const anonContext = await context.browser()!.newContext();
    const anonPage = await anonContext.newPage();
    await anonPage.goto(`/save-the-date/${createdCard.slug}`);
    const visibleCouple = anonPage.getByTestId('std-couple-names').filter({ visible: true }).first();
    await expect(visibleCouple).toContainText('Aarav');
    await expect(visibleCouple).toContainText('Meera');
    await expect(anonPage.getByRole('link', { name: /Share on WhatsApp/i })).toBeVisible();
    await expect(anonPage.getByRole('button', { name: /Download PNG/i })).toBeVisible();
    await expect(anonPage.getByRole('button', { name: /Download PDF/i })).toBeVisible();
    // Strictly NO RSVP button/form on Save the Date
    await expect(anonPage.getByRole('button', { name: /Submit RSVP/i })).toHaveCount(0);
    await anonContext.close();

    // Isolation check: deleting Save the Date leaves existing Events untouched
    const eventsBefore = await request.get(`${API_URL}/events`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const eventsBeforeJson = await eventsBefore.json();
    const delRes = await request.delete(`${API_URL}/save-the-date/${createdCard.id}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(delRes.ok()).toBeTruthy();
    const eventsAfter = await request.get(`${API_URL}/events`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const eventsAfterJson = await eventsAfter.json();
    expect(eventsAfterJson.length).toBe(eventsBeforeJson.length);
  });
});
