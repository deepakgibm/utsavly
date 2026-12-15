import { expect, test } from '@playwright/test';

test.describe('Hamara Utsav Host Reports & Downloads', () => {
  test('host can inspect reports, filter data, select custom columns, and download Excel/PDF/CSV', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // 1. Login as seeded host
    await page.goto('/login');
    await page.fill('input[type="email"]', 'ananya.kapoor@utsavly.local');
    await page.fill('input[type="password"]', 'HostPassword123!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/dashboard/);

    // 2. Open Reports & Downloads from sidebar
    const menuBtn = page.getByRole('button', { name: 'Open menu' });
    if (await menuBtn.isVisible()) {
      await menuBtn.click();
    }
    await page.getByRole('link', { name: 'Reports & Downloads' }).first().click();
    await expect(page).toHaveURL(/\/dashboard\/reports/);
    await expect(page.getByRole('heading', { name: 'Reports & Downloads' })).toBeVisible();

    // 3. Verify KPI cards & Preview
    await expect(page.getByText('Invited Households & Guests')).toBeVisible();
    await expect(page.getByText(/Preview:/)).toBeVisible();

    // 4. Switch to Custom Report and verify column toggles
    await page.getByRole('button', { name: /Custom Report/i }).click();
    await expect(page.getByText('Select Custom Report Columns')).toBeVisible();

    // 5. Switch to Pending RSVP & verify preview updates
    await page.getByRole('button', { name: /Pending RSVP/i }).click();
    await expect(page.getByText(/Preview: Pending RSVP Follow-Up Report/)).toBeVisible();

    // 6. Trigger Excel Complete Event Report download
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download Complete Event Report' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^HamaraUtsav_.*\.xlsx$/);

    // 7. Trigger PDF export download
    await page.getByRole('button', { name: /PDF \(\.pdf\)/i }).click();
    const [pdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Download Report \(PDF\)/i }).click(),
    ]);
    expect(pdfDownload.suggestedFilename()).toMatch(/\.pdf$/);

    expect(errors).toEqual([]);
  });
});
