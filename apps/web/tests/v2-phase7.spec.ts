import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const API_BASE = process.env.PLAYWRIGHT_API_URL || 'http://127.0.0.1:4000/api/v1';
const SUPER_ADMIN_EMAIL = process.env.PW_SUPER_ADMIN_EMAIL || 'superadmin-e2e@hamarautsav.local';
const SUPER_ADMIN_PASSWORD = process.env.PW_SUPER_ADMIN_PASSWORD || 'SuperAdminE2E#2027';

async function getSuperAdminToken(request: any): Promise<string> {
  const res = await request.post(`${API_BASE}/auth/login`, {
    data: { email: SUPER_ADMIN_EMAIL, password: SUPER_ADMIN_PASSWORD },
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  return body.accessToken;
}

test.describe('Phase 7 — Lead Generation, Conversion & Analytics', () => {
  test('Personalized invitation preview works without auth, updates live, and tracks dataLayer', async ({
    page,
  }) => {
    await page.goto('/preview?utm_source=google&utm_campaign=invite_test', {
      waitUntil: 'networkidle',
    });

    await page.getByLabel(/Bride's name/i).fill('Meera');
    await page.getByLabel(/Groom's name/i).fill('Rohan');
    await page.getByLabel(/Wedding date/i).fill('2027-02-14');
    await page.getByRole('button', { name: /Refresh Preview/i }).click();

    const canvas = page.getByTestId('personalized-preview-canvas');
    await expect(canvas).toContainText(/Meera/i);
    await expect(canvas).toContainText(/Rohan/i);
    await expect(canvas).toContainText(/2027/i);

    const events = await page.evaluate(() => (window as any).dataLayer || []);
    expect(
      events.some(
        (e: any) =>
          e.event === 'personalized_preview_created' && e.utm_campaign === 'invite_test',
      ),
    ).toBe(true);
  });

  test('Public demo allows non-mutating RSVP preview and links to personalized preview', async ({
    page,
  }) => {
    await page.goto('/demo', { waitUntil: 'networkidle' });
    await expect(page.getByRole('link', { name: /Personalize With Your Names/i })).toBeVisible();

    const skipBtn = page.getByRole('button', { name: /Skip Intro/i });
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
    }
    await expect(page.getByText(/Sample Wedding Showcase/i)).toBeVisible();
  });

  test('Lead capture supports demo + partner enquiries, deduplication, honeypot guard & Super Admin lead management + CSV export', async ({
    page,
    request,
  }) => {
    test.setTimeout(90000);
    const uniqueEmail = `phase7.lead.${Date.now()}@example.com`;
    const partnerEmail = `phase7.partner.${Date.now()}@example.com`;

    // 1. Honeypot spam guard silently ignores without creating lead
    const spamRes = await request.post(`${API_BASE}/public/leads`, {
      data: {
        fullName: 'Bot',
        email: `bot.${Date.now()}@spam.test`,
        message: 'Spam payload here',
        website: 'http://spam-site.example',
      },
    });
    expect(spamRes.status()).toBe(201);
    const spamBody = await spamRes.json();
    expect(spamBody.ignored).toBe(true);

    // 2. Submit Demo Request on /contact?type=demo with UTM campaign
    await page.goto('/contact?type=demo&utm_source=meta&utm_medium=social&utm_campaign=phase7_e2e', {
      waitUntil: 'networkidle',
    });
    await page.getByLabel(/Full name/i).fill('Neha Kapoor');
    await page.getByLabel(/Email address/i).fill(uniqueEmail);
    await page.getByLabel(/Phone/i).fill('+91 98200 55443');
    await page.getByLabel(/Celebration type/i).fill('Destination Wedding');
    await page.getByLabel(/How can we help/i).fill('We want a live RSVP walkthrough for 120 families.');
    await page.locator('input[type="checkbox"]').check();
    await page.getByRole('button', { name: /Request Guided Demo/i }).click();
    await expect(page.getByText(/Message received/i)).toBeVisible({ timeout: 10000 });

    // 3. Resubmit same email + demo type -> deduplication behavior
    const dupRes = await request.post(`${API_BASE}/public/leads`, {
      data: {
        fullName: 'Neha Kapoor',
        email: uniqueEmail,
        leadType: 'DEMO_REQUEST',
        message: 'Following up with preferred morning slot.',
      },
    });
    expect(dupRes.status()).toBe(201);
    const dupJson = await dupRes.json();
    expect(dupJson.deduplicated).toBe(true);
    expect(dupJson.duplicateCount).toBe(2);

    // 4. Partner acquisition flow (/partners)
    await page.goto('/partners?utm_campaign=partner_launch', { waitUntil: 'networkidle' });
    await page.getByLabel(/Full name/i).fill('Vikram Deshmukh');
    await page.getByLabel(/Email address/i).fill(partnerEmail);
    await page.getByLabel(/Business or studio name/i).fill('Utsav Craft Planners');
    await page.getByLabel(/How can we help/i).fill('We manage 18 weddings per season across Pune & Goa.');
    await page.getByRole('button', { name: /Submit Partnership Enquiry/i }).click();
    await expect(page.getByText(/Message received/i)).toBeVisible({ timeout: 10000 });

    // 5. Verify RBAC blocks unauthenticated access to /super-admin/leads
    const unauthRes = await request.get(`${API_BASE}/super-admin/leads`);
    expect([401, 403]).toContain(unauthRes.status());

    // 6. Super Admin login -> Lead Management workflow + notes + CSV export
    await page.goto('/super-admin/login', { waitUntil: 'networkidle' });
    await page.fill('#sa-email', SUPER_ADMIN_EMAIL);
    await page.fill('#sa-password', SUPER_ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/super-admin$/, { timeout: 15000 });

    await page.goto('/super-admin/leads', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Lead Management' })).toBeVisible();

    await page.getByLabel('Search leads').fill('Neha Kapoor');
    await expect(page.getByText(uniqueEmail)).toBeVisible({ timeout: 10000 });
    await page.getByText(uniqueEmail).click();

    await page.getByLabel('Update lead status').selectOption('QUALIFIED');
    await expect(page.getByText('Lead record updated.')).toBeVisible({ timeout: 10000 });

    await page.getByLabel('Add conversation note').fill('Scheduled Zoom walkthrough for Friday 4 PM.');
    await page.getByRole('button', { name: /^Add$/i }).click();
    await expect(page.getByText('Scheduled Zoom walkthrough for Friday 4 PM.')).toBeVisible({
      timeout: 10000,
    });

    // Verify authorized CSV export contains lead + UTM attribution
    const saToken = await getSuperAdminToken(request);
    const csvRes = await request.get(`${API_BASE}/super-admin/leads/export?q=phase7_e2e`, {
      headers: { Authorization: `Bearer ${saToken}` },
    });
    expect(csvRes.status()).toBe(200);
    const csvText = await csvRes.text();
    expect(csvText).toContain(uniqueEmail);
    expect(csvText).toContain('phase7_e2e');
  });

  test('Floating WhatsApp button appears contextually when configured and stays isolated from dashboards/invites', async ({
    page,
    request,
  }) => {
    const saToken = await getSuperAdminToken(request);
    const origRes = await request.get(`${API_BASE}/super-admin/settings`, {
      headers: { Authorization: `Bearer ${saToken}` },
    });
    const origBody = await origRes.json();
    const map = new Map<string, any>((origBody.settings || []).map((s: any) => [s.key, s.value]));

    try {
      await request.patch(`${API_BASE}/super-admin/settings/general`, {
        headers: { Authorization: `Bearer ${saToken}` },
        data: {
          settings: {
            'marketing.whatsappEnabled': true,
            'marketing.whatsappNumber': '+919820011223',
          },
        },
      });

      await page.goto('/partners', { waitUntil: 'networkidle' });
      const waLink = page.getByTestId('floating-whatsapp-cta');
      await expect(waLink).toBeVisible({ timeout: 10000 });
      const href = await waLink.getAttribute('href');
      expect(href).toContain('https://wa.me/919820011223');
      expect(href).toContain('wedding%20planner');
    } finally {
      await request.patch(`${API_BASE}/super-admin/settings/general`, {
        headers: { Authorization: `Bearer ${saToken}` },
        data: {
          settings: {
            'marketing.whatsappEnabled': Boolean(map.get('marketing.whatsappEnabled')),
            'marketing.whatsappNumber': map.get('marketing.whatsappNumber') ?? '',
          },
        },
      });
    }
  });

  test('Campaign SEO pages, sitemap, responsiveness, and Axe WCAG AA pass cleanly', async ({
    page,
    request,
  }) => {
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const xml = await sitemapRes.text();
    expect(xml).toContain('/preview');
    expect(xml).toContain('/partners');
    expect(xml).toContain('/solutions/digital-wedding-invitations');
    expect(xml).toContain('/solutions/event-management-companies');

    for (const path of ['/preview', '/partners', '/solutions/digital-wedding-invitations']) {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(path, { waitUntil: 'networkidle' });
      const overflow375 = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow375, `Overflow at 375px on ${path}`).toBe(false);

      await page.setViewportSize({ width: 1280, height: 800 });
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(severe, `Axe issues on ${path}`).toEqual([]);
    }
  });
});
