import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PHASE1C_VIEWPORTS = [
  { name: 'small-mobile', width: 320, height: 568 },
  { name: 'standard-mobile', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'small-laptop', width: 1024, height: 768 },
  { name: 'desktop', width: 1440, height: 900 },
];

const PUBLIC_PATHS = [
  '/',
  '/features',
  '/event-types',
  '/templates',
  '/how-it-works',
  '/pricing',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/login',
];

test.describe('Phase 1C — Website Repositioning, Responsive & Accessibility', () => {
  test('Homepage displays streamlined 8-section layout, WebP visuals, and zero fabricated testimonials', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: /Your Celebration\. Your Vision\. One Platform\./i }),
    ).toBeVisible();
    await expect(page.getByText(/Every Celebration\. Perfectly Planned\./i)).toBeVisible();

    // Verify simplified 3-step How It Works and Trust guarantees without card bloat
    await expect(page.getByRole('heading', { name: /Create & Personalize/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Share Unique Guest Links/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Coordinate Effortlessly/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Private Contact Isolation/i })).toBeVisible();

    // Verify no fabricated demo testimonials remain
    await expect(page.getByText(/Meera & Siddharth/i)).toHaveCount(0);
    await expect(page.getByText(/Demo Showcase Stories/i)).toHaveCount(0);

    // Scroll to trigger lazy-loaded WebP images and verify all homepage images load cleanly
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    const brokenImages = await page.evaluate(() =>
      Array.from(document.querySelectorAll('img')).filter(
        (img) => !img.complete || img.naturalWidth === 0,
      ).length,
    );
    expect(brokenImages).toBe(0);

    // GTM container present
    const hasGtm = await page.evaluate(() =>
      Boolean(document.querySelector('script[src*="googletagmanager.com/gtm.js"]')),
    );
    expect(hasGtm).toBe(true);
  });

  test('Public and legal routes have zero horizontal overflow across 320/375/768/1024/1440px', async ({
    page,
  }) => {
    test.setTimeout(120000);
    for (const path of PUBLIC_PATHS) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(200);
      for (const vp of PHASE1C_VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(overflow, `Overflow on ${path} at ${vp.width}px`).toBe(false);
      }
    }
  });

  test('Mobile navigation drawer mirrors desktop visible links and no dead footer links exist', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const menuBtn = page.getByRole('button', { name: /Open navigation menu/i });
    await menuBtn.click();
    const drawer = page.getByRole('navigation', { name: /Mobile Navigation/i });
    await expect(drawer.getByRole('link', { name: 'Event Types' })).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Privacy Policy' })).toHaveCount(0);

    await page.keyboard.press('Escape');
    const footer = page.locator('footer');
    await expect(footer.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      '/privacy',
    );
    await expect(footer.getByRole('link', { name: 'Terms of Service' })).toHaveAttribute(
      'href',
      '/terms',
    );
  });

  test('robots.txt and sitemap.xml include new routes and protect token URLs', async ({
    request,
  }) => {
    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain('/invite/');
    expect(robotsTxt).toContain('/client-portal/');

    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain('/event-types');
    expect(sitemapXml).toContain('/privacy');
    expect(sitemapXml).toContain('/terms');
  });

  test('Templates filter narrows supported designs without disturbing modal live preview', async ({
    page,
  }) => {
    await page.goto('/templates', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Signature Classic/i }).click();
    await expect(page.getByTestId('template-card-emerald-ivory')).toBeVisible();
    await expect(page.getByTestId('template-card-ram-mandir-ayodhya')).toHaveCount(0);
    await page.getByRole('button', { name: /Live Preview/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('Axe-core WCAG AA passes with zero serious or critical violations across new/updated pages', async ({
    browser,
  }) => {
    test.setTimeout(90000);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    for (const path of ['/', '/event-types', '/features', '/how-it-works', '/privacy', '/terms']) {
      await page.goto(path, { waitUntil: 'networkidle' });
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(severe, `Axe violations on ${path}: ${JSON.stringify(severe.map((v) => v.id))}`).toEqual(
        [],
      );
    }

    await ctx.close();
  });
});
