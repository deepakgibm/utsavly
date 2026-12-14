import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Ram Mandir – Ayodhya & Emerald Ivory Dual-Template Architecture', () => {
  test('Public /templates page showcases Ram Mandir (Featured) & Emerald Ivory and hides legacy deprecated themes', async ({
    page,
    request,
  }) => {
    const themesRes = await request.get('/api/v1/templates/themes');
    expect(themesRes.ok()).toBe(true);
    const themes = (await themesRes.json()) as Array<{ id: string; slug: string; name: string }>;
    expect(themes).toHaveLength(2);
    expect(themes[0].slug).toBe('ram-mandir-ayodhya');
    expect(themes[1].slug).toBe('emerald-ivory');

    await page.goto('/templates', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Ram Mandir – Ayodhya/i }).first()).toBeVisible();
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
    ]) {
      await expect(page.locator('main').getByText(removed, { exact: false })).toHaveCount(0);
    }

    // Open Live Preview for Ram Mandir
    const ramCard = page.getByTestId('template-card-ram-mandir-ayodhya');
    await ramCard.getByRole('button', { name: /Live Preview/i }).click();
    await expect(page.getByTestId('ram-mandir-ayodhya-template')).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Close/i }).first().click();

    // Open Live Preview for Emerald & Ivory
    const emCard = page.getByTestId('template-card-emerald-ivory');
    await emCard.getByRole('button', { name: /Live Preview/i }).click();
    await expect(page.getByTestId('emerald-ivory-template')).toBeVisible({ timeout: 10000 });
  });

  test('New weddings default to Ram Mandir – Ayodhya, support 4 presets, Sanskrit Shloka/Hindi text, decorations, travel & guest publish without breaking Emerald Ivory', async ({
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

    // 1. Existing demo invitation keeps Emerald & Ivory intact
    await page.goto('/invite/demo-sharma-family-token', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('emerald-ivory-template')).toBeVisible();

    // 2. Create isolated wedding (should default to ram-mandir-ayodhya)
    const uniq = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const createRes = await request.post('/api/v1/events', {
      headers: authHeaders,
      data: {
        title: `Ayodhya Wedding QA ${uniq}`,
        slug: `ayodhya-qa-${uniq.toLowerCase()}`,
        eventType: 'WEDDING',
        hostNames: 'Smt. & Shri Sharma Family',
        honoreePrimaryName: 'Sita',
        honoreeSecondaryName: 'Raghav',
        startDate: new Date(Date.now() + 45 * 86400000).toISOString(),
        mainEventDate: new Date(Date.now() + 46 * 86400000).toISOString(),
        endDate: new Date(Date.now() + 47 * 86400000).toISOString(),
        timezone: 'Asia/Kolkata',
        city: 'Ayodhya',
        primaryVenueName: 'Saryu Heritage Mandapam',
      },
    });
    expect(createRes.ok(), `Create event failed: ${await createRes.text()}`).toBe(true);
    const createdEvent = await createRes.json();
    const eventId: string = createdEvent.id;

    try {
      const initDesignRes = await request.get(`/api/v1/events/${eventId}/invitation`, {
        headers: authHeaders,
      });
      const initDesign = await initDesignRes.json();
      expect(initDesign.theme.slug).toBe('ram-mandir-ayodhya');

      await request.post(`/api/v1/events/${eventId}/functions`, {
        headers: authHeaders,
        data: {
          title: 'Haldi & Tilak Ceremony',
          functionDate: new Date(Date.now() + 45 * 86400000).toISOString(),
          startTime: '10:30',
          venueName: 'Saryu Courtyard',
        },
      });

      const hhRes = await request.post(`/api/v1/events/${eventId}/households`, {
        headers: authHeaders,
        data: {
          householdName: 'Mishra Parivar',
          maxAttendees: 4,
          guestGroup: 'Family',
        },
      });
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

      const preview = page.getByRole('region', { name: 'Invitation live preview' });
      await expect(page.locator('#designer-theme')).toBeVisible();
      await expect(preview.getByTestId('ram-mandir-ayodhya-template')).toBeVisible();

      // Switch to Invitation preview stage to verify inline sections update live
      await page.getByRole('button', { name: 'Invitation', exact: true }).click();

      // Verify all 4 Ram Mandir color variations are present and selectable
      for (const presetName of [
        'Saffron & Gold (Default)',
        'Ivory & Antique Gold',
        'Sandstone & Temple Red',
        'Traditional Sacred Green & Gold',
      ]) {
        await expect(page.getByRole('button', { name: presetName })).toBeVisible();
      }
      await page.getByRole('button', { name: 'Ivory & Antique Gold' }).click();

      // Add Hindi invitation message & Sanskrit shloka check
      await page.getByRole('tab', { name: /9\. Invitation Message/i }).click();
      await page
        .getByLabel(/Optional Hindi Invitation Text/i)
        .fill('सस्नेह निमंत्रण: कृपया शुभ विवाह समारोह में पधारकर आशीर्वाद प्रदान करें।');
      await expect(preview.getByText(/सस्नेह निमंत्रण/i)).toBeVisible();

      // Toggle temple decoration visibility
      await page.getByRole('tab', { name: /6\. Temple Decorations/i }).click();
      await expect(page.getByText(/Temple Bells/i)).toBeVisible();

      // Save draft & verify persistence across reload
      await page.getByRole('button', { name: /Save Draft/i }).click();
      await expect(page.getByText(/Invitation draft saved/i)).toBeVisible({ timeout: 10000 });

      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.getByRole('textbox', { name: 'Headline', exact: true })).not.toHaveValue('', {
        timeout: 15000,
      });
      await page.getByRole('button', { name: 'Invitation', exact: true }).click();
      await expect(preview.getByText(/सस्नेह निमंत्रण/i)).toBeVisible();

      // Export HTML triggers ram-mandir HTML download
      const downloadPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: /Export HTML/i }).click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toContain('ram-mandir.html');

      // Publish & check guest URL on mobile viewport
      await page.getByRole('button', { name: /Publish Invitation/i }).click();
      await expect(page.getByText(/Invitation is now LIVE/i)).toBeVisible({ timeout: 10000 });

      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`/invite/${inviteToken}`, { waitUntil: 'networkidle' });
      await expect(page.getByTestId('ram-mandir-ayodhya-template')).toBeVisible();

      // Opening Temple Stage shows & skips cleanly
      await page.getByTestId('ram-mandir-skip-btn').click();
      await expect(page.locator('#invitation-hero')).toBeVisible({ timeout: 5000 });
      await expect(page.getByText(/सस्नेह निमंत्रण/i)).toBeVisible();
      await expect(page.getByText(/Haldi & Tilak Ceremony/i).first()).toBeVisible();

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
