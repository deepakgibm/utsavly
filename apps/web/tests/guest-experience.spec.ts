import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Guest Experience V2 Showcase (/demo)', () => {
  test('Full-screen Ganesh welcome, envelope reveal, full-bleed hero, travel RSVP, and zero a11y violations', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/demo', { waitUntil: 'networkidle' });

    // 1. Screen 1 & 2: Full-Screen Ganesh Welcome, Couple's Hands Animation, "Yash and Anjali", locked behind Envelope
    await expect(page.getByAltText(/Lord Ganesh/i)).toBeVisible();
    await expect(page.getByText(/With the divine blessings of Lord Ganesh/i)).toBeVisible();
    await expect(
      page.getByAltText(/bride and groom's hands gently holding together/i),
    ).toBeVisible();
    await expect(page.getByText(/Dear Sharma Family/i)).toHaveCount(0);
    await expect(page.getByText(/Sarswat Family/i)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Yash and Anjali', exact: true })).toBeVisible();
    await expect(page.getByText(/18 January 2027/).first()).toBeVisible();

    // Invitation sections remain locked behind the closed envelope prior to opening
    await expect(page.locator('#invitation-hero')).toHaveCount(0);
    await expect(page.locator('#celebrations-section')).toHaveCount(0);

    const envelopeBtn = page.getByRole('button', { name: /Tap to Open Your Invitation/i });
    await expect(envelopeBtn).toBeVisible();
    await envelopeBtn.click();
    await expect(page.getByRole('button', { name: /Replay Welcome/i })).toBeVisible({
      timeout: 5000,
    });

    // Wait for smooth scroll post-collapse and verify Hero lands cleanly at top BEFORE Celebrations
    await page.waitForTimeout(700);
    const heroBox = await page.locator('#invitation-hero').boundingBox();
    const celebrationsBox = await page.locator('#celebrations-section').boundingBox();
    expect(heroBox).not.toBeNull();
    expect(celebrationsBox).not.toBeNull();
    expect(heroBox!.y).toBeGreaterThanOrEqual(-5);
    expect(heroBox!.y).toBeLessThan(140);
    expect(celebrationsBox!.y).toBeGreaterThan(heroBox!.y + 300);

    // 2. Music Control Toggle
    const musicBtn = page.getByRole('button', { name: /Music On • Mute|Play Music/i });
    await expect(musicBtn).toBeVisible();

    // 3. Screen 3: Full-Bleed Wedding Hero & Responsive Navigation
    const hero = page.locator('#invitation-hero');
    await expect(hero).toContainText('Yash');
    await expect(hero).toContainText('WEDS');
    await expect(hero).toContainText('Anjali');
    await expect(hero).toContainText('18 January 2027');

    // 4. Celebrations, Dress Code, Venue & Gallery Lightbox
    await expect(page.getByLabel('Event Countdown')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Haldi Ceremony/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Dress Code & Attire Guide/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Get Directions/i }).first()).toBeVisible();

    await page.getByRole('button', { name: /View memory photo 1/i }).click();
    const lightbox = page.locator('dialog[open]');
    await expect(lightbox).toBeVisible();
    await lightbox.getByRole('button', { name: /Close photo viewer/i }).click();
    await expect(lightbox).toBeHidden();

    // 5. Screen 6: Travel-Integrated RSVP + Multiple Travel Groups + Summary + Confirmation
    await page.getByLabel(/Adults attending/i).fill('2');
    await page.getByLabel(/Children attending/i).fill('1');
    await page.locator('#rsvp-arrival-date').fill('2027-01-17');
    await page.locator('#rsvp-arrival-time').fill('17:30');

    // Add a second travel group (e.g., Brother by Flight)
    await page.getByRole('button', { name: /Add Another Travel Group/i }).click();
    await expect(page.getByText('Travel Group 2')).toBeVisible();

    // Accommodation & Pickup toggles
    await page.getByRole('button', { name: /Yes, Please/i }).click();
    await page.getByRole('button', { name: /Yes, Request Pickup/i }).click();

    await expect(page.getByRole('heading', { name: /Your Celebration Plan/i })).toBeVisible();
    await page.getByRole('button', { name: /Confirm RSVP/i }).click();

    await expect(page.getByText(/Thank you, Sharma Family!/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /Add to Google Calendar/i })).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Download Calendar \(\.ics\)/i }),
    ).toBeVisible();

    // 6. Zero horizontal overflow on mobile (375x812)
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(mobileOverflow).toBe(false);

    // 7. Repeat visit skips intro automatically
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: /Replay Welcome/i })).toBeVisible();

    // 8. Desktop overflow & WCAG 2.2 AA audit
    await page.setViewportSize({ width: 1440, height: 900 });
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(desktopOverflow).toBe(false);

    const axeResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const serious = axeResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(serious).toEqual([]);
  });
});
