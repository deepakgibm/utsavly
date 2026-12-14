import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'small-mobile', width: 320, height: 568 },
  { name: 'standard-mobile', width: 375, height: 812 },
  { name: 'large-mobile', width: 430, height: 932 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'laptop', width: 1366, height: 768 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'large-desktop', width: 1920, height: 1080 },
];

test.describe('Responsive Matrix, Accessibility (WCAG 2.2 AA), Mobile Journey & PWA', () => {
  test('Public and guest pages have zero horizontal overflow across all 7 viewports', async ({
    page,
  }) => {
    test.setTimeout(120000);
    for (const path of ['/', '/templates', '/pricing', '/login', '/invite/demo-sharma-family-token']) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(250);
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const overflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth;
        });
        expect(overflow, `Horizontal overflow on ${path} at ${vp.name} (${vp.width}x${vp.height})`).toBe(
          false,
        );
      }
    }
  });

  test('Automated axe-core accessibility audit on public, guest, and dashboard pages', async ({
    browser,
  }) => {
    test.setTimeout(90000);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    for (const path of ['/', '/templates', '/login', '/register', '/invite/demo-sharma-family-token']) {
      await page.goto(path, { waitUntil: 'networkidle' });
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const seriousOrCritical = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(
        seriousOrCritical,
        `Accessibility violations on ${path}: ${JSON.stringify(seriousOrCritical.map((v) => v.id))}`,
      ).toEqual([]);
    }

    // Authenticated dashboard axe scan
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.getByLabel(/Email address/i).fill('ananya.kapoor@utsavly.local');
    await page.getByLabel(/^Password/i).fill('HostPassword123!');
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
    await page.waitForTimeout(800);

    for (const dashPath of [
      '/dashboard',
      '/dashboard/designer',
      '/dashboard/guests',
      '/dashboard/planning',
      '/dashboard/wishlist',
    ]) {
      await page.goto(dashPath, { waitUntil: 'networkidle' });
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const seriousOrCritical = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(
        seriousOrCritical,
        `Dashboard a11y violations on ${dashPath}: ${JSON.stringify(seriousOrCritical.map((v) => v.id))}`,
      ).toEqual([]);
    }

    await ctx.close();
  });

  test('Journey 10: Mobile Guest Journey at 375x812 (schedule, directions, RSVP, refresh persistence)', async ({
    browser,
  }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const page = await ctx.newPage();

    await page.goto('/invite/demo-sharma-family-token', { waitUntil: 'networkidle' });
    const skipBtn = page.getByRole('button', { name: /Skip intro/i });
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
    }
    await expect(page.getByText(/Sharma Family/i).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /Haldi Ceremony/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Directions/i }).first()).toBeVisible();

    const updateBtn = page.locator('#rsvp-section').getByRole('button', { name: /Update RSVP/i });
    if (await updateBtn.isVisible().catch(() => false)) {
      await updateBtn.click();
    }

    await page.getByLabel(/Adults attending/i).fill('2');
    await page.getByLabel(/Children attending/i).fill('1');
    await page.getByRole('button', { name: /Confirm RSVP/i }).click();
    await expect(page.getByText(/Your RSVP has been saved/i)).toBeVisible({ timeout: 10000 });

    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByText(/Current response:/i)).toBeVisible();
    await expect(page.getByText(/2 adults, 1 children/i)).toBeVisible();
    await ctx.close();
  });

  test('PWA manifest, service worker, and offline fallback assets are served properly', async ({
    request,
  }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.name).toContain('Hamara Utsav');
    expect(manifest.short_name).toBe('Hamara Utsav');
    expect(manifest.display).toBe('standalone');

    const swRes = await request.get('/sw.js');
    expect(swRes.status()).toBe(200);

    const offlineRes = await request.get('/offline.html');
    expect(offlineRes.status()).toBe(200);
    expect(await offlineRes.text()).toContain('offline');
  });
});
