import { expect, test } from '@playwright/test';

test.describe('Hamara Utsav Web Application E2E', () => {
  test('Public marketing pages render cleanly with Hamara Utsav branding', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Hamara Utsav/i);
    await expect(page.getByRole('banner').getByText('Hamara Utsav')).toBeVisible();
    await expect(
      page.getByRole('heading', {
        name: /Your celebrations deserve more than an invitation/i,
      }),
    ).toBeVisible();

    await page.goto('/templates');
    await expect(
      page.getByRole('heading', { name: /Emerald & Ivory/i }).first(),
    ).toBeVisible();

    await page.goto('/pricing');
    await expect(
      page.getByRole('heading', { name: /Plans built for every scale of celebration/i }),
    ).toBeVisible();
    await expect(page.getByTestId('plan-card-FREE')).toContainText('₹0');
    await expect(page.getByTestId('plan-card-FREE')).toContainText('Forever Free');
    await expect(page.getByTestId('plan-card-PREMIUM_ANNUAL')).toContainText('₹3,000/year');
    await expect(page.getByTestId('plan-card-PREMIUM_ANNUAL')).toContainText('₹250/month when billed annually');
    await expect(page.getByTestId('plan-card-PREMIUM_ANNUAL')).toContainText('Recommended');
    await expect(page.getByTestId('plan-card-PROFESSIONAL_ANNUAL')).toContainText('₹5,000/year');
    await expect(page.getByTestId('plan-card-PROFESSIONAL_ANNUAL')).toContainText('₹417/month when billed annually');
    await expect(page.getByTestId('plan-card-SINGLE_EVENT_PASS')).toContainText('Single Event Pass');
    await expect(page.getByTestId('plan-card-SINGLE_EVENT_PASS')).toContainText('₹499');
    await expect(page.getByTestId('plan-card-SINGLE_EVENT_PASS')).toContainText('Valid for 90 days from activation');
  });

  test('New host starts Free on Dashboard and can preview-activate Event Pass and Premium without payment', async ({
    page,
  }) => {
    const uniq = Date.now();
    await page.goto('/register');
    await page.getByLabel(/Full name/i).fill('Pricing Flow Host');
    await page.getByLabel(/Email address/i).fill(`pricing-${uniq}@utsavly.test`);
    await page.getByLabel(/^Password/i).fill('Password123!');
    await page.getByRole('button', { name: /Create Account/i }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
    const subCard = page.getByTestId('subscription-usage-card');
    await expect(subCard).toBeVisible({ timeout: 10000 });
    await expect(subCard).toContainText('Current plan: Free');
    await expect(subCard).toContainText('MVP Preview');

    await subCard.getByRole('button', { name: /Single Event Pass/i }).click();
    await expect(subCard).toContainText('Single Event Pass activated in MVP Preview Mode', {
      timeout: 10000,
    });
    await expect(subCard).toContainText('One-time 90-day pass');

    await subCard.getByRole('button', { name: /Switch to Premium/i }).click();
    await expect(subCard).toContainText('Premium activated in MVP Preview Mode', {
      timeout: 10000,
    });
    await expect(subCard).toContainText('/ 10');
  });

  test('Full host to guest celebration flow (register, create wedding, publish, add household, guest RSVP)', async ({
    page,
  }) => {
    const uniq = Date.now();
    await page.goto('/register');
    await page.getByLabel(/Full name/i).fill('Playwright Host');
    await page.getByLabel(/Email address/i).fill(`pw-${uniq}@utsavly.test`);
    await page.getByLabel(/^Password/i).fill('Password123!');
    await page.getByRole('button', { name: /Create Account/i }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: /Celebration Overview/i })).toBeVisible();

    // Launch Event Creation Wizard
    await page.goto('/dashboard/events/new');
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByLabel(/Event title/i).fill(`PW Wedding ${uniq}`);
    await page.getByLabel(/Host names/i).fill('Kapoor Family');
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Next Step/i }).click();
    await page.getByRole('button', { name: /Save Event Draft/i }).click();

    await expect(page).toHaveURL(/\/dashboard\/designer/, { timeout: 15000 });
    await expect(page.getByRole('textbox', { name: 'Headline', exact: true })).not.toHaveValue('', {
      timeout: 15000,
    });
    await page.getByRole('button', { name: /Publish Invitation/i }).click();
    await expect(page.getByText(/Invitation is now LIVE/i)).toBeVisible({ timeout: 10000 });

    // Add household
    await page.goto('/dashboard/guests');
    await page.getByRole('button', { name: /Add Household/i }).click();
    await page.getByLabel(/Household name/i).fill('Mehta Household');
    await page.getByLabel(/Maximum attendees/i).fill('3');
    await page.getByRole('dialog').getByRole('button', { name: /Add Household/i }).click();
    await expect(page.getByText('Mehta Household')).toBeVisible({ timeout: 10000 });

    // Open sharing & visit guest invitation page
    await page.goto('/dashboard/sharing');
    const inviteInput = page.getByLabel(/Personal invitation link/i);
    await expect(inviteInput).toBeVisible({ timeout: 10000 });
    const inviteUrl = await inviteInput.inputValue();

    await page.goto(new URL(inviteUrl).pathname);
    const skipBtn = page.getByRole('button', { name: /Skip intro/i });
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
    }
    await expect(page.getByRole('heading', { name: /RSVP for Mehta Household/i })).toBeVisible({
      timeout: 10000,
    });
    await page.getByLabel(/Adults attending/i).fill('2');
    await page.getByLabel(/Children attending/i).fill('1');
    await page.getByRole('button', { name: /Confirm RSVP/i }).click();
    await expect(page.getByText(/Your RSVP has been saved/i)).toBeVisible({ timeout: 10000 });
  });
});
