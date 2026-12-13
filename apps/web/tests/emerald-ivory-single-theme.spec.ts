import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Emerald & Ivory Single-Theme Standardization', () => {
  test('Public /templates page shows only Emerald & Ivory and hides alternative themes & pickers', async ({
    page,
    request,
  }) => {
    const themesRes = await request.get('/api/v1/templates/themes');
    expect(themesRes.ok()).toBe(true);
    const themes = (await themesRes.json()) as Array<{ id: string; slug: string; name: string }>;
    expect(themes).toHaveLength(1);
    expect(themes[0].slug).toBe('emerald-ivory');

    await page.goto('/templates', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Emerald & Ivory/i }).first()).toBeVisible();

    for (const removed of [
      'Royal Crimson',
      'Midnight Sapphire',
      'Sage & Rose Gold',
      'Royal Indian Wedding',
      'Minimal Luxury',
      'Floral Garden',
      'Modern Indian',
      'Traditional Sanskriti',
      'Ram Mandir',
    ]) {
      await expect(page.locator('main').getByText(removed, { exact: false })).toHaveCount(0);
    }

    await page.getByRole('button', { name: /Live Preview/i }).click();
    const preview = page.getByTestId('emerald-ivory-template');
    await expect(preview).toBeVisible({ timeout: 10000 });
    await expect(preview.getByRole('heading', { level: 1 })).toContainText('Rahul');
  });

  test('Designer removes theme pickers/palettes, retains crests/ornaments/CardBackground/Export HTML, and old theme IDs cannot override standard palette', async ({
    page,
    request,
  }) => {
    test.setTimeout(120000);

    const loginRes = await request.post('/api/v1/auth/login', {
      data: { email: 'ananya.kapoor@utsavly.local', password: 'HostPassword123!' },
    });
    expect(loginRes.ok()).toBe(true);
    const { accessToken, refreshToken, user } = await loginRes.json();
    const authHeaders = { Authorization: `Bearer ${accessToken}` };

    // 1. Existing demo invitation uses Emerald & Ivory after migration
    await page.goto('/invite/demo-sharma-family-token', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('emerald-ivory-template')).toBeVisible();

    // 2. Create isolated event passing an arbitrary/legacy themeId and verify server enforces emerald-ivory
    const uniq = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const createRes = await request.post('/api/v1/events', {
      headers: authHeaders,
      data: {
        title: `Emerald Standard QA ${uniq}`,
        slug: `emerald-std-${uniq.toLowerCase()}`,
        eventType: 'WEDDING',
        hostNames: 'Kapoor & Mehta Families',
        honoreePrimaryName: 'Arjun',
        honoreeSecondaryName: 'Meera',
        themeId: '550e8400-e29b-41d4-a716-446655440999',
        startDate: new Date(Date.now() + 45 * 86400000).toISOString(),
        mainEventDate: new Date(Date.now() + 46 * 86400000).toISOString(),
        endDate: new Date(Date.now() + 47 * 86400000).toISOString(),
        timezone: 'Asia/Kolkata',
        city: 'Jaipur',
        primaryVenueName: 'Amer Palace Courtyard',
      },
    });
    expect(createRes.ok(), `Create event failed: ${await createRes.text()}`).toBe(true);
    const createdEvent = await createRes.json();
    const eventId: string = createdEvent.id;

    try {
      // Attempt to override customPalette & themeId via PATCH and verify standard palette remains enforced
      const patchRes = await request.patch(`/api/v1/events/${eventId}/invitation`, {
        headers: authHeaders,
        data: {
          themeId: '550e8400-e29b-41d4-a716-446655440999',
          customPalette: { primary: '#ff0000', background: '#000000', accent: '#123456' },
        },
      });
      expect(patchRes.ok()).toBe(true);

      const getDesignRes = await request.get(`/api/v1/events/${eventId}/invitation`, {
        headers: authHeaders,
      });
      expect(getDesignRes.ok()).toBe(true);
      const savedDesign = await getDesignRes.json();
      expect(savedDesign.theme.slug).toBe('emerald-ivory');
      expect(savedDesign.customPalette.primary).toBe('#084c3e');
      expect(savedDesign.customPalette.background).toBe('#fbf7ee');
      expect(savedDesign.customPalette.accent).toBe('#b8892f');

      await request.post(`/api/v1/events/${eventId}/functions`, {
        headers: authHeaders,
        data: {
          title: 'Shubh Vivah',
          functionDate: new Date(Date.now() + 46 * 86400000).toISOString(),
          startTime: '19:30',
          venueName: 'Amer Palace Courtyard',
        },
      });

      const hhRes = await request.post(`/api/v1/events/${eventId}/households`, {
        headers: authHeaders,
        data: {
          householdName: 'Sinha Family',
          maxAttendees: 3,
          guestGroup: 'Friends',
        },
      });
      expect(hhRes.ok()).toBe(true);
      const hh = await hhRes.json();
      const shareRes = await request.get(
        `/api/v1/events/${eventId}/households/${hh.id}/share`,
        { headers: authHeaders },
      );
      const { inviteToken } = await shareRes.json();
      expect(inviteToken).toBeTruthy();

      // Open Designer
      await page.goto('/login', { waitUntil: 'domcontentloaded' });
      await page.evaluate(
        ({ at, rt, u, eid }) => {
          window.localStorage.setItem('utsavly_access_token', at);
          window.localStorage.setItem('utsavly_refresh_token', rt);
          window.localStorage.setItem('utsavly_user', JSON.stringify(u));
          window.localStorage.setItem('utsavly_active_event_id', eid);
        },
        { at: accessToken, rt: refreshToken, u: user, eid: eventId },
      );

      await page.goto('/dashboard/designer', { waitUntil: 'networkidle' });
      await expect(page.getByRole('textbox', { name: 'Headline', exact: true })).not.toHaveValue('', {
        timeout: 15000,
      });

      // Verify theme dropdown & theme color pickers are removed
      await expect(page.locator('#designer-theme')).toHaveCount(0);
      await expect(page.getByText('Color Palette', { exact: true })).toHaveCount(0);

      // Verify retained controls work: Sacred Crest, Ornament toggles, Card Background, Export HTML
      await page.getByRole('button', { name: 'Monogram', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Monogram', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(page.getByTestId('card-background-editor')).toBeVisible();
      await expect(page.getByRole('button', { name: /Export HTML/i })).toBeVisible();

      const preview = page.getByRole('region', { name: 'Invitation live preview' });
      await expect(preview.getByTestId('emerald-ivory-template')).toBeVisible();

      // Test download trigger for Export HTML
      const downloadPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: /Export HTML/i }).click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toContain('emerald-ivory.html');

      // Publish & verify guest-facing route across mobile and desktop
      await page.getByRole('button', { name: /Publish Invitation/i }).click();
      await expect(page.getByText(/Invitation is now LIVE/i)).toBeVisible({ timeout: 10000 });

      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`/invite/${inviteToken}`, { waitUntil: 'networkidle' });
      const guestTpl = page.getByTestId('emerald-ivory-template');
      await expect(guestTpl).toBeVisible();

      // Open 3D box and check accessibility
      await page.getByTestId('royal-emerald-box-open-btn').click();
      await expect(page.locator('#invitation-hero')).toBeVisible({ timeout: 5000 });

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);

      const axeResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const serious = axeResults.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(serious).toEqual([]);
    } finally {
      await request.delete(`/api/v1/events/${eventId}`, { headers: authHeaders }).catch(() => {});
    }
  });
});
